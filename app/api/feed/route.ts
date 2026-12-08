import { parsePlaces, PLACES, TOPICS } from "@/lib/news/catalog";
import { getNews } from "@/lib/news/service";
import { escapeXml } from "@/lib/news/core";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const places = parsePlaces(url.searchParams.get("places"));
  const topic = url.searchParams.get("topic");
  const data = await getNews(places);
  if (data.sources.every((s) => s.status === "unavailable"))
    return new Response(
      "Feeds are temporarily unavailable. Please retry later.",
      { status: 503, headers: { "Retry-After": "600" } },
    );
  const selected = PLACES.filter((p) => places.includes(p.id))
    .map((p) => p.name)
    .join(", ");
  const stories = data.stories
    .filter(
      (s) =>
        !topic ||
        topic === "All stories" ||
        !TOPICS.includes(topic as any) ||
        s.topic === topic,
    )
    .slice(0, 80);
  const self = new URL("/api/feed", url.origin);
  self.searchParams.set("places", places.join(","));
  if (topic && TOPICS.includes(topic as any))
    self.searchParams.set("topic", topic);
  const home = new URL("/", url.origin);
  home.searchParams.set("places", places.join(","));
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escapeXml("Localbrief · " + selected)}</title><link>${escapeXml(home.href)}</link><description>Local headlines from original publishers. Your places, less noise.</description><language>en-us</language><ttl>10</ttl><atom:link href="${escapeXml(self.href)}" rel="self" type="application/rss+xml"/>${stories.map((s) => `<item><title>${escapeXml(s.title)}</title><link>${escapeXml(s.url)}</link><guid isPermaLink="true">${escapeXml(s.url)}</guid>${s.publishedAt ? `<pubDate>${new Date(s.publishedAt).toUTCString()}</pubDate>` : ""}<description>${escapeXml(s.sourceName + " — " + s.excerpt)}</description><category>${escapeXml(s.topic)}</category><source url="${escapeXml(s.url)}">${escapeXml(s.sourceName)}</source></item>`).join("")}</channel></rss>`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
