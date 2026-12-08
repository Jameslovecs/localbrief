# Verification

Checks performed during the December 8, 2026 launch:

## Automated

- 20 tests pass: RSS/Atom parsing, original dates, unknown/future dates, markup stripping, excerpt limits, unsafe URLs, malformed/oversized XML and entity declarations, promotional headline filtering, URL/headline deduplication, differing numeric details, allowlisted places, XML escaping, topic rules, concurrent requests, caching, partial outages, stale fallback, and all-source failure.
- TypeScript checking passes.
- Production Worker build passes. GitHub Actions also passed installation, tests, typecheck, and build on a fresh Linux runner.

## Real source checks

All 17 catalog feeds returned parseable articles during the initial server check, spanning all six cities. This is a point-in-time check, not an uptime promise. Publication freshness differs by publisher, and municipal feeds can legitimately have older entries.

## Browser checks

Desktop and a 390 × 844 mobile viewport were inspected in the browser:

- Seattle articles loaded from the backend.
- Saved a real article and confirmed it in Saved stories.
- Reloaded the page and confirmed the bookmark persisted.
- Followed Bellevue alongside Seattle; the place choice appeared in navigation and the share URL.
- Selected Bellevue and searched “cottage”; the City of Bellevue article about pre-approved cottage plans was returned.
- Opened the RSS dialog and confirmed both selected places in the feed URL.
- Copied the RSS URL and verified clipboard contents.
- Used mobile navigation to open the source directory.
- Verified the mobile document width matched its 390px viewport, with no horizontal overflow.
- No browser errors were recorded during these flows.

## Public deployment

- The deployed HTTPS homepage and `/api/health` return successfully without authentication.
- The production news endpoint returned articles from all 17 sources across all six cities during the initial check.
- The production RSS endpoint returned valid RSS with the selected places and topic. A transport-only feed returned 27 matching entries in the first check.
- Requests with Feedly and NetNewsWire reader headers both received HTTP 200 with RSS content. This checks HTTP compatibility; it does not claim a subscription was created in those apps.
- A browser loaded live headlines and successfully followed Seattle, Bellevue, and Portland together, then filtered Portland stories.
- The production Worker error log was empty during launch verification.
- A generic Python HTTP client was rejected by hosting bot protection; standard browser and Node HTTP requests succeeded. Individual reader access remains subject to host traffic protections.
- The public GitHub repository includes code, setup/deployment docs, a license, and CI. Source credential scans found no credential patterns in tracked source.

The source directory remains the best place to inspect current publisher availability. Later regional-filter changes are covered by fixture tests and a fresh real-feed check before the final deployment.

## Known boundaries

Tests do not claim comprehensive event clustering, emergency-alert reliability, accessibility certification, publisher availability, or cross-browser certification. Email delivery, background push, translation, and cross-device accounts are outside this release. Saved data stays on the current browser/device.
