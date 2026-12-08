# Architecture and maintenance

## Request flow

The browser loads the React interface, reads its local preferences (or the shared `places` query parameter), and requests `/api/news`. The API validates places against a fixed allowlist, fetches relevant publisher feeds in parallel, and returns normalized stories plus one health record per source.

`lib/news/catalog.ts` owns places and sources. `core.ts` contains pure parsing, URL normalization, topic, and grouping logic. `service.ts` owns network requests, cache, timeouts, and outage behavior. API route files format JSON or RSS. `app/page.tsx` owns local preferences, filtering, saved stories, and dialogs. `app/globals.css` supplies responsive styling.

The server is a Cloudflare Worker using the supplied Sites build integration. No database, service credentials, or proprietary content API is necessary. Request-time refresh also means the product does not depend on a developer's laptop or a scheduled Codex chat.

## Cache behavior

Each feed has an in-memory copy and, in Workers, a Cache API copy. The cache key includes a schema version; increase it when parsing changes would make previous normalized data incompatible. Fresh feed data is reused for 10 minutes. The edge copy lasts up to 24 hours for best-effort outage fallback. Edge caches are regional, can evict data, and are not durable storage. If there is no valid copy, that source is reported unavailable.

The API itself permits a short shared cache. A refresh can therefore return a recently checked response. The `checkedAt` timestamp, feed `fetchedAt` timestamps, and original `publishedAt` timestamps intentionally have different meanings.

## Adding a place

1. Add its stable ID to `PlaceId` and its name, state, scope note, and color to `PLACES`.
2. Add at least one verified public RSS or Atom endpoint to `SOURCES`.
3. Prefer original local reporting and official announcements. Describe regional or national coverage explicitly. Do not label general regional stories as precise geolocation.
4. Verify the feed has valid dates, canonical article links, and useful current coverage.
5. Run tests, typecheck, production build, and a real API request for the new place.
6. Deploy the new build. Existing browser preferences remain intact.

## Failure investigation

Visit **Our sources**. `Unavailable` means the publisher could not be fetched or parsed. `Last good copy` means live refresh failed but a recent cached feed is available. An old `Latest published` date can be valid for an infrequently updated municipal feed. Open the publisher's RSS link to inspect whether its URL changed.

Server fetches have a nine-second timeout and a 2.5 MB size limit. Only fixed trusted feed URLs are fetched. Private user credentials are never sent upstream. Browser errors present a retry action and retain an available previously loaded edition.

## Security boundaries

- No arbitrary upstream URL or proxy endpoint.
- XML DTD/entity declarations are rejected before parsing.
- Feed text is rendered through React text nodes; no `dangerouslySetInnerHTML`.
- Links accept only HTTP(S), with embedded credentials rejected.
- External tabs use `noopener noreferrer`.
- RSS values are XML escaped, including titles and source-controlled URLs.
- No secrets in browser code, source files, or example environment files.
- CI has read-only repository contents permissions.
- Never add email or push credentials without a server-side secret store and explicit cost approval if applicable.
