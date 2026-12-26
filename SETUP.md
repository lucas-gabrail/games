# One-time setup: GitHub Pages + custom domain

The repo files (`CNAME`, `.github/workflows/pages.yml`, `.nojekyll`) are
done. These steps need your GitHub/Cloudflare accounts, in this order:

## 1. Push this repo

Done — pushed as `tekanaid-user` (SSH host alias `github-tekanaid`, which is
this clone's `origin`). Future pushes from this clone just work; from a
fresh clone, set the remote to `git@github-tekanaid:lucas-gabrail/games.git`.

## 2. Turn on Pages (GitHub) — needs the repo owner/admin, once

Verified 2026-12-26: `tekanaid-user` (now logged into `gh` on this machine)
has **write** permission on this repo, which is enough to push code but
*not* to enable Pages — the API (`POST /repos/lucas-gabrail/games/pages`)
requires repository administrator/maintainer, and returns 404 for
tekanaid-user. The workflow's own token can't create the site either
(`Resource not accessible by integration`).

So the owner (`lucas-gabrail`) does one of these:

- **Click it (quickest):** repo → **Settings → Pages → Build and deployment
  → Source: GitHub Actions**, and set Custom domain to
  `lucas.gabrails.com`. (Not "Deploy from a branch" — the workflow in
  `.github/workflows/pages.yml` does the publishing.)
- **Or promote tekanaid-user:** Settings → Collaborators → tekanaid-user →
  change role to **Admin**, then say so — the API call below will be run
  with the tekanaid-user `gh` login already on this machine:
  ```bash
  gh api -X POST repos/lucas-gabrail/games/pages \
    -f build_type=workflow -f cname=lucas.gabrails.com
  ```

Until this is done, the workflow fails at the `configure-pages` step —
that's expected, and the next push (or a manual re-run) after enabling
will deploy.

The push triggers the workflow; watch it go green under the **Actions** tab.
The site appears at `https://lucas-gabrail.github.io/games/`.

## 3. Point the domain at GitHub Pages (Cloudflare)

Note: `lucas.gabrails.com` currently answers via a proxied Cloudflare
wildcard (returns 404). The explicit record below is more specific than a
wildcard and takes precedence — once it's DNS-only, GitHub Pages serves it.

In Cloudflare for the `gabrails.com` zone, add **one** record:

| Type | Name | Target | Proxy |
|---|---|---|---|
| CNAME | `lucas` | `lucas-gabrail.github.io` | **DNS only** (grey cloud — turn the orange proxy **off**) |

- Name `lucas` + zone `gabrails.com` = `lucas.gabrails.com`. Do **not** add
  the A/AAAA records you may see in apex-domain tutorials — those are only
  for the root domain.
- Proxy must stay off: GitHub Pages issues its own TLS certificate and
  verifies the domain, both of which break behind Cloudflare's proxy.

Then in GitHub **Settings → Pages → Custom domain**, enter
`lucas.gabrails.com` (Save). The repo's `CNAME` file says the same thing, so
don't be alarmed if the field is already filled in.

Wait a few minutes for the certificate, then tick **Enforce HTTPS**. If
GitHub shows a DNS warning, re-check the record above (grey cloud, target
exactly `lucas-gabrail.github.io`) and give it a few minutes to propagate.

## 4. Verify

- https://lucas.gabrails.com/ — game picker
- https://lucas.gabrails.com/lucas_car_game/
- https://lucas.gabrails.com/plantopia_galaxy/

Both games also keep working at the `lucas-gabrail.github.io/games/...`
addresses, which now redirect to the custom domain.
