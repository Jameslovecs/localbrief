# Verification

Checks performed during the December 8, 2026 launch:

## Automated

- 17 tests pass: RSS/Atom parsing, original dates, unknown/future dates, markup stripping, excerpt limits, unsafe URLs, malformed/oversized XML and entity declarations, promotional headline filtering, URL/headline deduplication, differing numeric details, allowlisted places, XML escaping, topic rules, concurrent requests, caching, partial outages, stale fallback, and all-source failure.
- TypeScript checking passes.
- Production Worker build is required before publishing.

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

Production endpoint and public access checks are completed during publication. The source directory remains the best place to inspect current publisher availability.

## Known boundaries

Tests do not claim comprehensive event clustering, emergency-alert reliability, accessibility certification, publisher availability, or cross-browser certification. Email delivery, background push, translation, and cross-device accounts are outside this release. Saved data stays on the current browser/device.
