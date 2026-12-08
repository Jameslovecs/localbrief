import { parsePlaces } from "@/lib/news/catalog";
import { getNews } from "@/lib/news/service";
export async function GET(request: Request) {
  const places = parsePlaces(new URL(request.url).searchParams.get("places"));
  try {
    const data = await getNews(places);
    return Response.json(data, {
      status: data.sources.every((s) => s.status === "unavailable") ? 503 : 200,
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=120",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json(
      { error: "News is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
