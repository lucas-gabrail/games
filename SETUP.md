# GitHub Pages + custom domain — status & remaining step

Live since 2026-12-26: **https://lucas.gabrails.com** (both games verified
200 over HTTP and HTTPS; `lucas-gabrail.github.io/games/` redirects there).

## How publishing works

**Branch deploy:** Settings → Pages → Source: `main` branch, `/ (root)`.
GitHub's built-in *pages-build-deployment* rebuilds the site on every push
to `main` — commit + push is all it takes, no workflow or build step.
(An Actions-based workflow was tried first and removed: for plain
HTML/CSS/JS it adds nothing, and its `configure-pages` step only works
when the site source is GitHub Actions.)

`tekanaid-user` has write-only permission on this repo, which is enough to
push code but not to change Pages settings — those need the owner
(`lucas-gabrail`). This clone pushes as tekanaid-user via the
`github-tekanaid` SSH alias (its `origin`); the tekanaid-user `gh` login is
also stored on this machine.

## DNS (Cloudflare, zone `gabrails.com`) — done

| Type | Name | Target | Proxy |
|---|---|---|---|
| CNAME | `lucas` | `lucas-gabrail.github.io` | **DNS only** (grey cloud) |

The explicit record overrides the zone's proxied wildcard. Proxy must stay
off so GitHub can verify the domain and serve TLS. No A records — those
are only for apex domains. The repo's `CNAME` file contains
`lucas.gabrails.com`; don't edit it.

## Remaining: tick "Enforce HTTPS" (owner, one click)

The certificate is already issued and HTTPS works; Settings → Pages →
**Enforce HTTPS** just isn't ticked yet (only the owner/admin can change
it). Until then both http (200) and https (200) serve the site.

## Verify anytime

- https://lucas.gabrails.com/ — game picker
- https://lucas.gabrails.com/lucas_car_game/
- https://lucas.gabrails.com/plantopia_galaxy/
- `dig +short CNAME lucas.gabrails.com` → `lucas-gabrail.github.io`
