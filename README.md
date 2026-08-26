# Game Slop isolated content host

Deploy this directory as its own Vercel project and attach `games.gameslop.fun`.
It publishes only static files under `/games`; it has no platform API routes,
session cookies, database configuration, wallet code, or secrets.

## Local development

Run the content origin separately so imported games remain isolated during local testing:

```powershell
npm run dev
```

This rebuilds `dist/` and serves it at `http://127.0.0.1:4181`, allowing the
default platform origin `http://127.0.0.1:4180` to frame it. Start the platform
in another shell with `GAME_CONTENT_ORIGIN=http://127.0.0.1:4181` and
`NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4180`. The local server is loopback-only,
has no directory listing, and applies the same isolation-oriented headers.

Set `GAME_CONTENT_ORIGIN=https://games.gameslop.fun` and
`NEXT_PUBLIC_SITE_URL=https://game-slop-website.vercel.app` on the platform
project only after the content project and DNS are live. Do not point the game
subdomain at the platform project: that would not create a security boundary.

The CSP allowlist must be updated deliberately when the canonical platform
domain changes. Preview domains are intentionally not wildcard-allowed.

## DNS / Vercel setup (for OpenClaw — not performed by this branch)

Nothing below has been done. No DNS record was created, no Vercel project
was provisioned, no deploy was made. This is the sequence to follow when
ready to actually turn on isolation:

1. **Create a new, separate Vercel project** rooted at this directory
   (`game-content-host/`), not the platform's existing project. It has its
   own `package.json`/`build.mjs`/`vercel.json` already in this folder —
   `vercel --cwd game-content-host` (or connect this path as the project
   root in the Vercel dashboard) is enough; there is no framework to detect,
   it is a static `dist/` output.
2. **Add the custom domain** `games.gameslop.fun` to that *new* project in
   the Vercel dashboard (Project → Settings → Domains). Vercel will show the
   exact DNS record it needs — typically a `CNAME` record pointing
   `games.gameslop.fun` → `cname.vercel-dns.com` (Vercel shows the literal
   value to use; do not guess it).
3. **Create that DNS record** at whichever registrar/DNS provider hosts
   `gameslop.fun`. Wait for Vercel to show the domain as verified before
   proceeding — an unverified domain will not route traffic correctly.
4. **Deploy this project** to that domain and confirm
   `https://games.gameslop.fun/games/sdk.js` actually loads and returns the
   real file — the two `X-Frame-Options`/CSP headers should be visible in
   the response (check via the browser's network tab or `curl -I`).
5. **Only then**, on the *platform* project's environment variables (not
   this one), set:
   - `GAME_CONTENT_ORIGIN=https://games.gameslop.fun`
   - `NEXT_PUBLIC_SITE_URL=https://<the platform's real canonical domain>`
   Setting `GAME_CONTENT_ORIGIN` before step 4 is confirmed working would
   send every game-playing visitor to a domain that doesn't serve the files
   yet.
6. **Update this project's `vercel.json`** `frame-ancestors` CSP directive
   (currently allowlisting the website, Season Zero, brand-lock preview, and
   `gameslop.fun` platform origins) if the platform's actual
   canonical domain differs from those — an out-of-date allowlist here
   would make the platform unable to frame its own games origin, not a
   security hole, but a very confusing outage to debug.
7. **Verify, do not assume:** load `/play/armaratris` and `/play/slop-sprint`
   on the live platform domain, open devtools, and confirm the game iframe's
   `src` actually points at `games.gameslop.fun`, not the platform's own
   domain. `gameContentUrl()` (`src/lib/game-origin.ts`) computes this
   automatically once `GAME_CONTENT_ORIGIN` is set correctly, but a typo'd
   or stale environment variable in the Vercel dashboard would not be caught
   by anything except looking.
8. **Community games remain blocked until this is live.** Before step 5,
   `gameContentUrl()` fails closed for `slop-sprint`/`slop-breaker`/
   `slop-stack` (any manifest with a `sourceRepository`) rather than falling
   back to the unsafe same-origin sandbox — see CR-1 in
   `BACKEND_FRONTEND_CONTRACT.md`. The trusted Armaratris fallback remains
   available only in development/test; Production build/start fails closed
   without a separate HTTPS `GAME_CONTENT_ORIGIN`.
