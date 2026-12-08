import { XMLParser, XMLValidator } from "fast-xml-parser";
import { SOURCES, type Source, type PlaceId, type Topic } from "./catalog";

export type Coverage = {
  sourceId: string;
  sourceName: string;
  url: string;
  kind: Source["kind"];
};
export type Story = {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  publishedAt: string | null;
  places: PlaceId[];
  topic: Topic;
  sourceId: string;
  sourceName: string;
  kind: Source["kind"];
  coverage: Coverage[];
};
export type SourceStatus = {
  id: string;
  status: "live" | "cached" | "stale" | "unavailable";
  count: number;
  fetchedAt: string | null;
  latestAt: string | null;
  message?: string;
};
export type NewsResponse = {
  stories: Story[];
  sources: SourceStatus[];
  checkedAt: string;
  duplicatesRemoved: number;
  places: PlaceId[];
};

export function plainText(value: unknown): string {
  const input =
    typeof value === "string" || typeof value === "number"
      ? String(value)
      : value && typeof value === "object" && "#text" in value
        ? String((value as Record<string, unknown>)["#text"])
        : "";
  return input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, v) => {
      const n =
        v[0].toLowerCase() === "x" ? parseInt(v.slice(1), 16) : Number(v);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
    })
    .replace(
      /&(amp|lt|gt|quot|apos|nbsp|hellip|rsquo|lsquo|rdquo|ldquo|ndash|mdash);/g,
      (_, v) =>
        (
          ({
            amp: "&",
            lt: "<",
            gt: ">",
            quot: '"',
            apos: "'",
            nbsp: " ",
            hellip: "…",
            rsquo: "’",
            lsquo: "‘",
            rdquo: "”",
            ldquo: "“",
            ndash: "–",
            mdash: "—",
          }) as Record<string, string>
        )[v] || "",
    )
    .replace(/\s+/g, " ")
    .trim();
}
export function safeUrl(value: unknown, base?: string): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const u = new URL(value, base);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
      return null;
    return u.href;
  } catch {
    return null;
  }
}
export function canonicalUrl(value: string): string {
  const u = new URL(value);
  u.hash = "";
  for (const k of [...u.searchParams.keys()])
    if (/^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$)/i.test(k))
      u.searchParams.delete(k);
  u.searchParams.sort();
  return u.href.replace(/\/$/, "");
}
function hash(value: string): string {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++)
    h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
export function classify(title: string, fallback?: Topic): Topic {
  if (
    /\b(transit|traffic|bus|buses|light rail|link|bike|biking|cycling|road|bridge|ferry|transportation|street closure|sidewalk)\b/i.test(
      title,
    )
  )
    return "Getting around";
  if (
    /\b(council|mayor|election|budget|ordinance|ballot|tax|government)\b/i.test(
      title,
    )
  )
    return "City hall";
  if (
    /\b(park|parks|trail|wildlife|salmon|hiking|outdoor|recreation)\b/i.test(
      title,
    )
  )
    return "Outdoors";
  if (
    /\b(business|startup|company|restaurant|cafe|store|retail|layoff|microsoft|amazon|funding|shop)\b/i.test(
      title,
    )
  )
    return "Business";
  return fallback || "Community";
}
const array = (v: unknown): any[] =>
  v == null ? [] : Array.isArray(v) ? v : [v];
export function parseFeed(
  xml: string,
  source: Source,
  now = Date.now(),
): Story[] {
  if (xml.length > 2_500_000 || /<!DOCTYPE|<!ENTITY/i.test(xml))
    throw new Error("Unsupported feed format");
  if (XMLValidator.validate(xml) !== true) throw new Error("Invalid XML feed");
  const parsed = new XMLParser({
    ignoreAttributes: false,
    processEntities: true,
    htmlEntities: true,
    trimValues: true,
  }).parse(xml);
  if (!parsed.rss && !parsed.feed && !parsed["rdf:RDF"])
    throw new Error("Not an RSS or Atom feed");
  const entries = array(
    parsed.rss?.channel?.item ?? parsed.feed?.entry ?? parsed["rdf:RDF"]?.item,
  );
  return entries.slice(0, 40).flatMap((e: any) => {
    const title = plainText(e.title).slice(0, 350);
    const link =
      typeof e.link === "string"
        ? e.link
        : array(e.link).find(
            (l) => l["@_rel"] === "alternate" || !l["@_rel"],
          )?.["@_href"];
    const url = safeUrl(link, source.url);
    if (!title || !url) return [];
    const categories = array(e.category).map(plainText);
    if (
      /sponsored (content|post|article)|paid (post|content)|partner content|new WSB sponsor|welcoming.{0,40}sponsor/i.test(
        title,
      ) ||
      categories.some((category) =>
        /^(sponsored|sponsors|WSB sponsors|paid content)$/i.test(
          category.trim(),
        ),
      )
    )
      return [];
    const rawDate = e.pubDate ?? e.published ?? e.updated ?? e["dc:date"];
    const timestamp = Date.parse(plainText(rawDate));
    // Do not invent publication dates; reject accidentally future-dated entries.
    if (Number.isFinite(timestamp) && timestamp > now + 86400000) return [];
    const publishedAt = Number.isFinite(timestamp)
      ? new Date(timestamp).toISOString()
      : null;
    let text = plainText(e.description ?? e.summary ?? "");
    if (text.startsWith(title)) text = text.slice(title.length).trim();
    // Drupal feeds sometimes prefix descriptions with author and submission metadata.
    text = text.replace(
      /^\S+\s+(Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s+\d{2}\/\d{2}\/\d{4}\s+-\s+\d{2}:\d{2}\s*/,
      "",
    );
    text = text.replace(/\s*Read More\s*$/i, "");
    if (source.localTerms) {
      const context = `${title} ${text} ${categories.join(" ")}`.toLowerCase();
      if (
        !source.localTerms.some((term) =>
          new RegExp("\\b" + term.toLowerCase() + "\\b").test(context),
        )
      )
        return [];
    }
    const words = text.split(/\s+/);
    const excerpt =
      words.slice(0, 24).join(" ").slice(0, 190) +
      (words.length > 24 || text.length > 190 ? "…" : "");
    return [
      {
        id: hash(canonicalUrl(url)),
        title,
        excerpt,
        url,
        publishedAt,
        places: source.places,
        topic: classify(title, source.topic),
        sourceId: source.id,
        sourceName: source.name,
        kind: source.kind,
        coverage: [
          {
            sourceId: source.id,
            sourceName: source.name,
            url,
            kind: source.kind,
          },
        ],
      },
    ];
  });
}
function tokens(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter(
        (t) =>
          t.length > 2 &&
          ![
            "the",
            "and",
            "for",
            "with",
            "from",
            "that",
            "this",
            "after",
            "into",
          ].includes(t),
      ),
  );
}
function isMatch(a: Story, b: Story): boolean {
  if (canonicalUrl(a.url) === canonicalUrl(b.url)) return true;
  if (
    !a.publishedAt ||
    !b.publishedAt ||
    Math.abs(Date.parse(a.publishedAt) - Date.parse(b.publishedAt)) >
      72 * 3600000
  )
    return false;
  const x = tokens(a.title),
    y = tokens(b.title);
  if (x.size < 6 || y.size < 6)
    return a.title.toLowerCase() === b.title.toLowerCase();
  // A changed number often means a follow-up, not a duplicate.
  if (
    (a.title.match(/\d+/g) || []).join(",") !==
    (b.title.match(/\d+/g) || []).join(",")
  )
    return false;
  const common = [...x].filter((t) => y.has(t)).length;
  return common / (x.size + y.size - common) >= 0.82;
}
export function deduplicate(stories: Story[]): {
  stories: Story[];
  duplicatesRemoved: number;
} {
  const sorted = [...stories].sort(
    (a, b) =>
      (Date.parse(b.publishedAt || "") || 0) -
      (Date.parse(a.publishedAt || "") || 0),
  );
  const result: Story[] = [];
  let duplicatesRemoved = 0;
  for (const story of sorted) {
    const existing = result.find((x) => isMatch(x, story));
    if (existing) {
      duplicatesRemoved++;
      for (const c of story.coverage)
        if (!existing.coverage.some((x) => x.url === c.url))
          existing.coverage.push(c);
      existing.places = [...new Set([...existing.places, ...story.places])];
    } else
      result.push({
        ...story,
        coverage: [...story.coverage],
        places: [...story.places],
      });
  }
  return { stories: result, duplicatesRemoved };
}
export function sourcesFor(places: PlaceId[]): Source[] {
  return SOURCES.filter((s) => s.places.some((p) => places.includes(p)));
}
export function escapeXml(s: string): string {
  return s.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
}
