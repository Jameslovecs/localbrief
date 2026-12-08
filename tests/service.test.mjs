import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { getNews } from "../lib/news/service.ts";
const xml =
  '<rss version="2.0"><channel><item><title>City announces public meeting</title><link>https://example.org/news</link><pubDate>Tue, 08 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>';
test("simultaneous requests share upstream fetches and later requests use cache", async () => {
  let calls = 0;
  const f = mock.method(globalThis, "fetch", async () => {
    calls++;
    return new Response(xml);
  });
  try {
    const [a, b] = await Promise.all([
      getNews(["redmond"]),
      getNews(["redmond"]),
    ]);
    assert.equal(calls, 1);
    assert.equal(a.stories.length, 1);
    assert.equal(b.sources[0].status, "live");
    const cached = await getNews(["redmond"]);
    assert.equal(calls, 1);
    assert.equal(cached.sources[0].status, "cached");
  } finally {
    f.mock.restore();
  }
});
test("individual publisher outages preserve working sources and disclose failure", async () => {
  const f = mock.method(globalThis, "fetch", async (url) =>
    String(url).includes("myeverettnews")
      ? new Response("Unavailable", { status: 503 })
      : new Response(xml),
  );
  try {
    const data = await getNews(["everett"]);
    assert.equal(data.stories.length, 1);
    assert.equal(
      data.sources.find((x) => x.id === "myeverett").status,
      "unavailable",
    );
    assert.equal(data.sources.find((x) => x.id === "everett").status, "live");
  } finally {
    f.mock.restore();
  }
});
test("last known good data is labeled stale when refresh fails", async () => {
  let failure = false;
  const f = mock.method(globalThis, "fetch", async () => {
    if (failure) throw Error("offline");
    return new Response(xml);
  });
  let clock;
  try {
    const first = await getNews(["tacoma"]);
    failure = true;
    const later = Date.parse(first.sources[0].fetchedAt) + 11 * 60 * 1000;
    clock = mock.method(Date, "now", () => later);
    const next = await getNews(["tacoma"]);
    assert.equal(next.stories.length, 1);
    assert.equal(next.sources[0].status, "stale");
    assert.equal(next.sources[0].fetchedAt, first.sources[0].fetchedAt);
  } finally {
    f.mock.restore();
    clock?.mock.restore();
  }
});
test("all unavailable publishers produce honest empty results", async () => {
  const f = mock.method(
    globalThis,
    "fetch",
    async () => new Response("<html>Error</html>"),
  );
  try {
    const data = await getNews(["portland"]);
    assert.equal(data.stories.length, 0);
    assert.ok(data.sources.every((x) => x.status === "unavailable"));
  } finally {
    f.mock.restore();
  }
});

test("a healthy feed with no matching local articles is not reported as an outage", async () => {
  const f = mock.method(
    globalThis,
    "fetch",
    async () => new Response('<rss version="2.0"><channel></channel></rss>'),
  );
  try {
    const data = await getNews(["bellevue"]);
    assert.equal(data.stories.length, 0);
    assert.ok(data.sources.every((x) => x.status === "live"));
  } finally {
    f.mock.restore();
  }
});
