# Localbrief

**Your places. Less noise.** An English-language, ad-free local news reader that starts with Seattle and lets you follow several Pacific Northwest cities.

**Live:** https://localbrief-seattle.jamesbonds520.chatgpt.site  
**Code:** https://github.com/Jameslovecs/localbrief

## Use it now

1. Open the website. Seattle is selected by default; no account is required.
2. Choose **Make it your own** to follow Seattle, Bellevue, Redmond, Tacoma, Everett, or Portland.
3. Filter by place or topic, search headlines and excerpts, or change the date order.
4. Open a story at its original publisher. Save stories with the bookmark button.
5. Choose **Get your feed** and paste your personal RSS URL into a feed reader. It includes your followed places and current topic. Your reader controls polling and notifications.

The site has 17 curated public RSS sources, including neighborhood publishers, regional reporting, and city departments. Coverage varies: Redmond and Tacoma currently have official city feeds, while Seattle has eight sources. Publisher publication dates and feed availability are shown. No fabricated news, paid APIs, ads, analytics scripts, or login are used.

## Local setup

Requires **Node.js 22.13+** and npm. No API keys or environment variables are needed.

```sh
git clone https://github.com/Jameslovecs/localbrief.git
cd localbrief
npm ci
npm run dev
```

Open http://127.0.0.1:5173. Port 5173 must be free. To use another port, run `npm run dev -- --port 5174`.

```sh
npm test             # Parser, safety, deduplication, caching, outage behavior
npm run typecheck    # TypeScript checks
npm run build        # Production Cloudflare Worker + browser assets
npm start            # Run the built Worker locally
```

The public repository includes GitHub Actions checks. Tests use deterministic fixtures and mocked publishers; they do not depend on external news availability.

## How it works

- **UI:** React + TypeScript with Vinext/Vite. Responsive editorial layout, keyboard-friendly controls, native modal dialogs, and self-hosted fonts.
- **News:** The server fetches only the feed URLs in `lib/news/catalog.ts`. It does not accept arbitrary upstream URLs.
- **Parsing:** RSS 2.0, Atom, and RDF/RSS. Short, plain-text excerpts; HTML is never injected. Invalid XML, external entity declarations, oversized feeds, unsafe links, and far-future dates are rejected.
- **Promotion filtering:** Explicitly labeled sponsored posts are excluded using title/category rules. This is best effort, not a guarantee that every publisher labels promotions consistently.
- **Local relevance:** Broader OPB, Northwest Asian Weekly, and GeekWire feeds are filtered using local place/employer keywords. This reduces national noise, but can miss local articles whose metadata does not name a place.
- **Deduplication:** Canonical URLs and conservative headline similarity within 72 hours. Alternate source links are preserved. Different numeric details remain separate. This is headline grouping, not AI event understanding or fact checking.
- **Freshness:** 10-minute per-publisher cache, in-flight request sharing, nine-second upstream timeout. The site checks on visit and every 10 minutes while visible. RSS readers request the same live backend. No scheduled job is required.
- **Failure handling:** One failed publisher does not break others. An available last-good feed can be served for up to 24 hours and is marked stale. A browser may show its previously loaded edition for up to seven days with a visible warning. Dates are never rewritten to look new.
- **Preferences:** Followed places and saved stories are stored in localStorage on the current browser/device. A share URL can carry places. There is no server-side user database.

See [architecture and maintenance](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), and [verification](docs/VERIFICATION.md).

## API

| Endpoint                                          | Behavior                                                      |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `/api/news?places=seattle,bellevue`               | JSON stories, source health, check time, and duplicate count  |
| `/api/feed?places=seattle,bellevue`               | RSS 2.0, up to 80 recent stories                              |
| `/api/feed?places=seattle&topic=Getting%20around` | RSS filtered by topic                                         |
| `/api/health`                                     | Application liveness and catalog counts, not publisher uptime |

Invalid/empty place selections default to Seattle. The news and RSS endpoints return 503 if every requested source is unavailable. A partial outage returns available news and source health. Source feed URLs can change; use the directory and maintenance instructions to investigate.

## Cost and privacy

The launch uses the existing Sites hosting service and free public feeds. No paid plan, custom domain, email provider, LLM API, or other paid add-on was enabled. Visitors can read without signing in. Hosting providers may apply traffic limits and process normal request logs; this project does not guarantee unlimited free hosting.

Preferences remain on the device. Fonts are self-hosted. Clicking publisher links or using an RSS reader brings that service's privacy policy into scope. Some source sites have advertising or paywalls; Localbrief does not bypass them.

## Current limits

- Six curated cities, not worldwide or arbitrary user-entered places.
- English only. No AI translation, dialect voices, video generation, or YouTube publishing.
- RSS delivery is working. Email digests and background browser push are not implemented.
- No account, cross-device sync, or offline application shell. Saved stories contain the headline and excerpt, not the full article.
- Automatic topic classification and headline grouping are heuristic and can miss related stories.
- Feed coverage is not comprehensive; this is not an emergency-alert service.

## Contributing

Add places/sources in `lib/news/catalog.ts`, verify the real RSS URL, document its regional scope, add appropriate tests, and open a pull request. Keep credentials out of source control. `.env*`, `.dev.vars*`, runtime state, and build output are ignored.

Code is MIT licensed. Publisher content retains its original copyright. Fonts and build integration retain their included licenses.
