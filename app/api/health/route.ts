import { SOURCES, PLACES } from "@/lib/news/catalog";
export function GET() {
  return Response.json({
    status: "ok",
    service: "localbrief",
    sources: SOURCES.length,
    places: PLACES.length,
    version: "1.0.0",
  });
}
