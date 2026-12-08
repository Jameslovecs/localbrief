import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseFeed,
  deduplicate,
  plainText,
  safeUrl,
  canonicalUrl,
  escapeXml,
  classify,
} from "../lib/news/core.ts";
import { parsePlaces, SOURCES, PLACES } from "../lib/news/catalog.ts";
const source = SOURCES[0];
const now = Date.parse("2026-12-08T22:00:00Z");
const rss = (items) => `<rss version="2.0"><channel>${items}</channel></rss>`;
const item = (title, url = "https://example.org/story", extra = "") =>
  `<item><title>${title}</title><link>${url}</link><pubDate>Tue, 08 Dec 2026 12:00:00 GMT</pubDate>${extra}</item>`;
test("RSS parser preserves the source, strips markup, and limits excerpts", () => {
  const [s] = parseFeed(
    rss(
      item(
        "Local &amp; useful",
        undefined,
        "<description><![CDATA[<p>Hello <strong>Seattle</strong>.</p><script>alert(1)</script>]]></description>",
      ),
    ),
    source,
    now,
  );
  assert.equal(s.title, "Local & useful");
  assert.equal(s.excerpt, "Hello Seattle .");
  assert.equal(s.sourceName, source.name);
  assert.equal(s.publishedAt, "2026-12-08T12:00:00.000Z");
  assert.deepEqual(s.places, ["seattle"]);
});
test("Atom feeds support alternate links and summary", () => {
  const xml =
    '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>City update</title><link rel="self" href="https://example.org/api"/><link rel="alternate" href="https://example.org/story"/><updated>2026-12-08T12:00:00Z</updated><summary>Public meeting</summary></entry></feed>';
  const [s] = parseFeed(xml, source, now);
  assert.equal(s.url, "https://example.org/story");
  assert.equal(s.excerpt, "Public meeting");
});
test("missing dates remain unknown; far future dates are excluded", () => {
  assert.equal(
    parseFeed(
      rss(
        "<item><title>Undated</title><link>https://example.org</link></item>",
      ),
      source,
      now,
    )[0].publishedAt,
    null,
  );
  assert.equal(
    parseFeed(
      rss(item("Future").replace("2026 12:00", "2028 12:00")),
      source,
      now,
    ).length,
    0,
  );
});
test("invalid XML, HTML errors, external entities and oversized feeds are rejected", () => {
  for (const xml of [
    "<rss><channel>",
    "<html><body>Error</body></html>",
    '<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><rss/>',
    "x".repeat(2_500_001),
  ])
    assert.throws(() => parseFeed(xml, source, now));
});
test("unsafe story links cannot reach the rendered feed", () => {
  assert.equal(
    parseFeed(rss(item("Danger", "javascript:alert(1)")), source, now).length,
    0,
  );
  assert.equal(safeUrl("data:text/html,test"), null);
  assert.equal(safeUrl("https://user:pass@example.org"), null);
  assert.equal(safeUrl("/local", source.url), source.url + "local");
});
test("explicit publisher promotions are excluded without suppressing normal event sponsorship reporting", () => {
  assert.equal(
    parseFeed(
      rss(item("Lévy Dermatology: Welcoming a new WSB sponsor")),
      source,
      now,
    ).length,
    0,
  );
  assert.equal(
    parseFeed(rss(item("Sponsored content: A great product")), source, now)
      .length,
    0,
  );
  assert.equal(
    parseFeed(
      rss(item("City event sponsors support free park concert")),
      source,
      now,
    ).length,
    1,
  );
});
test("duplicate links with tracking parameters become one story", () => {
  const a = parseFeed(
    rss(item("A new park opens", "https://example.org/story?utm_source=news")),
    source,
    now,
  )[0];
  const b = {
    ...a,
    id: "b",
    url: "https://example.org/story",
    sourceId: "second",
    coverage: [
      {
        sourceId: "second",
        sourceName: "Second publisher",
        url: "https://example.org/story",
        kind: "Independent",
      },
    ],
  };
  const d = deduplicate([a, b]);
  assert.equal(d.stories.length, 1);
  assert.equal(d.duplicatesRemoved, 1);
  assert.equal(d.stories[0].coverage.length, 2);
  assert.equal(a.coverage.length, 1, "does not mutate input");
});
test("similar headlines group coverage; different numbers and follow-up dates stay separate", () => {
  const a = parseFeed(
    rss(item("Seattle council approves new downtown park design proposal")),
    source,
    now,
  )[0];
  const b = {
    ...a,
    id: "b",
    url: "https://other.org/news",
    title: "Seattle council approves new downtown park design proposal!",
    coverage: [
      {
        sourceId: "b",
        sourceName: "B",
        url: "https://other.org/news",
        kind: "Independent",
      },
    ],
  };
  assert.equal(deduplicate([a, b]).stories.length, 1);
  assert.equal(
    deduplicate([
      { ...a, title: a.title + " 2" },
      { ...b, title: b.title + " 3" },
    ]).stories.length,
    2,
  );
  assert.equal(
    deduplicate([a, { ...b, publishedAt: "2026-11-01T12:00:00Z" }]).stories
      .length,
    2,
  );
});
test("unrelated short headlines do not collapse", () => {
  const a = parseFeed(rss(item("Seattle park opens")), source, now)[0];
  const b = {
    ...a,
    url: "https://example.org/other",
    title: "Seattle park closes",
  };
  assert.equal(deduplicate([a, b]).stories.length, 2);
});
test("place inputs only select the fixed allowlist", () => {
  assert.deepEqual(parsePlaces("seattle,seattle,invalid,bellevue"), [
    "seattle",
    "bellevue",
  ]);
  assert.deepEqual(parsePlaces("https://localhost:8000"), ["seattle"]);
  assert.deepEqual(parsePlaces(null), ["seattle"]);
  assert.equal(new Set(SOURCES.map((s) => s.id)).size, SOURCES.length);
  for (const p of PLACES)
    assert.ok(SOURCES.some((s) => s.places.includes(p.id)));
});
test("XML output escapes untrusted publisher text", () => {
  assert.equal(escapeXml('<b> & "x"'), "&lt;b&gt; &amp; &quot;x&quot;");
  assert.equal(plainText("&#x1F332; &nbsp; Pine"), "🌲 Pine");
  assert.equal(
    canonicalUrl("https://a.org/path?utm_medium=x&z=1#hi"),
    "https://a.org/path?z=1",
  );
});
test("topic matching remains deterministic", () => {
  assert.equal(classify("New light rail opening"), "Getting around");
  assert.equal(classify("Council approves budget"), "City hall");
  assert.equal(classify("Community picnic"), "Community");
  assert.equal(classify("A story", "Outdoors"), "Outdoors");
});
test("feed excerpts never exceed 24 words plus ellipsis", () => {
  const [s] = parseFeed(
    rss(
      item(
        "Test",
        undefined,
        "<description>" + Array(40).fill("word").join(" ") + "</description>",
      ),
    ),
    source,
    now,
  );
  assert.equal(s.excerpt.split(" ").length, 24);
  assert.ok(s.excerpt.endsWith("…"));
});

test("regional feed filters retain local stories and exclude unrelated national stories", () => {
  const regional = { ...source, localTerms: ["Portland", "Multnomah"] };
  const xml = rss(
    item("Portland music venue opens", "https://example.org/local") +
      item("National entertainment awards", "https://example.org/national") +
      item(
        "County budget update",
        "https://example.org/county",
        "<description>Multnomah leaders will meet.</description>",
      ),
  );
  const stories = parseFeed(xml, regional, now);
  assert.deepEqual(
    stories.map((s) => s.url),
    ["https://example.org/local", "https://example.org/county"],
  );
});
test("multiple feed categories still exclude explicit paid content", () => {
  const xml = rss(
    item(
      "Our partner update",
      undefined,
      "<category>Community</category><category>WSB sponsors</category>",
    ),
  );
  assert.equal(parseFeed(xml, source, now).length, 0);
});
