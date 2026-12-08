import {
  parseFeed,
  deduplicate,
  sourcesFor,
  type Story,
  type NewsResponse,
  type SourceStatus,
} from "./core";
import { type Source, type PlaceId } from "./catalog";

type CachedFeed = { stories: Story[]; fetchedAt: string };
const TTL = 10 * 60 * 1000;
const STALE_LIMIT = 24 * 60 * 60 * 1000;
const memory = new Map<string, CachedFeed>();
const pending = new Map<
  string,
  Promise<{ stories: Story[]; health: SourceStatus }>
>();
function edgeCache(): Cache | undefined {
  return typeof caches !== "undefined"
    ? (caches as unknown as { default?: Cache }).default
    : undefined;
}
function status(
  source: Source,
  data: CachedFeed,
  state: SourceStatus["status"],
): SourceStatus {
  return {
    id: source.id,
    status: state,
    count: data.stories.length,
    fetchedAt: data.fetchedAt,
    latestAt:
      data.stories
        .map((x) => x.publishedAt)
        .filter(Boolean)
        .sort()
        .at(-1) || null,
  };
}
async function readLimited(response: Response): Promise<string> {
  if (Number(response.headers.get("content-length")) > 2_500_000)
    throw new Error("Feed too large");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Empty response");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2_500_000) {
      await reader.cancel();
      throw new Error("Feed too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  return new TextDecoder().decode(bytes);
}
async function loadSource(
  source: Source,
): Promise<{ stories: Story[]; health: SourceStatus }> {
  const cache = edgeCache();
  const key = new Request("https://localbrief-cache.invalid/v2/" + source.id);
  let cached = memory.get(source.id);
  if (!cached && cache) {
    try {
      const hit = await cache.match(key);
      if (hit) cached = (await hit.json()) as CachedFeed;
    } catch {
      /* cache is best effort */
    }
  }
  if (cached && Date.now() - Date.parse(cached.fetchedAt) < TTL)
    return {
      stories: cached.stories,
      health: status(source, cached, "cached"),
    };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(source.feed, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Localbrief/1.0 (+https://github.com/Jameslovecs/localbrief)",
        Accept:
          "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9",
      },
    });
    if (!response.ok) throw new Error("Publisher returned " + response.status);
    const stories = parseFeed(await readLimited(response), source);
    if (!stories.length) throw new Error("No readable entries");
    const data = { stories, fetchedAt: new Date().toISOString() };
    memory.set(source.id, data);
    if (cache) {
      try {
        await cache.put(
          key,
          new Response(JSON.stringify(data), {
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "public, max-age=86400",
            },
          }),
        );
      } catch {
        /* continue with live results */
      }
    }
    return { stories, health: status(source, data, "live") };
  } catch {
    if (cached && Date.now() - Date.parse(cached.fetchedAt) < STALE_LIMIT)
      return {
        stories: cached.stories,
        health: {
          ...status(source, cached, "stale"),
          message: "Publisher unavailable; showing the last successful fetch.",
        },
      };
    return {
      stories: [],
      health: {
        id: source.id,
        status: "unavailable",
        count: 0,
        fetchedAt: null,
        latestAt: null,
        message: "Publisher feed is temporarily unavailable.",
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}
async function getSource(source: Source) {
  let task = pending.get(source.id);
  if (!task) {
    task = loadSource(source);
    pending.set(source.id, task);
    void task.finally(() => pending.delete(source.id));
  }
  return task;
}
export async function getNews(places: PlaceId[]): Promise<NewsResponse> {
  const results = await Promise.all(sourcesFor(places).map(getSource));
  return {
    ...deduplicate(results.flatMap((r) => r.stories)),
    sources: results.map((r) => r.health),
    checkedAt: new Date().toISOString(),
    places,
  };
}
