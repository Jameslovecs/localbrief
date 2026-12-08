# Deployment

The launch is a public HTTPS Site at:

https://localbrief-seattle.jamesbonds520.chatgpt.site

It is server-backed: news is fetched in the hosted Worker, not in a local process. GitHub holds the public source and setup docs; the Sites source remote holds the deployment commit. A GitHub push alone runs CI but does not publish the production Site.

## Existing Site owner workflow

1. Pull the source and install with `npm ci`.
2. Run `npm test`, `npm run typecheck`, and `npm run build`.
3. Use the Sites publishing tools to obtain short-lived source access for the project identified in `.openai/hosting.json`.
4. Synchronize the exact source commit to the Site source repository and package the corresponding `dist` output using the Sites source workflow helper.
5. Save that verified commit and archive as a Site version, then deploy it to the existing public audience.
6. Confirm terminal successful deployment, then check `/api/health`, `/api/news?places=seattle`, and `/api/feed?places=seattle` over the public URL without authentication.

Preserve the Site ID for updates. Site IDs are identifiers, not secrets. Credentials must be passed through the publishing tool's secure stdin flow, never stored in files, git remotes, shell command arguments, or commits. Do not commit `.sites-runtime`, `.wrangler`, `.dev.vars`, or `.env`.

## Forks and independent hosting

Do not try to publish to the original project's ID. Register a new Site under your account and replace `project_id` with your own returned ID. The repository is a Vinext application producing a Cloudflare Worker entry point at `dist/server/index.js` with browser assets in `dist/client`.

For direct Cloudflare deployment, first follow the current Vinext/Cloudflare adapter instructions and inspect the generated configuration. Do not assume the original Sites project identity or generated managed bindings work in another account. This launch does not configure a second hosting provider or enable paid Workers features.

## Rollback

Use Sites' saved version list to find the last known-good build and redeploy that version to the existing audience. No application database migrations or data rollback are required: user preferences remain in their own browsers. If parser behavior changes, bump the cache schema version in `service.ts` and the browser edition cache key in `app/page.tsx`.

## Expenses

No paid feature was enabled for the launch. Additional paid hosting, custom domains, notification services, or AI APIs require owner approval before activation.
