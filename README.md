# Lucas's Games

Static HTML/CSS/JS games, published free with GitHub Pages at
**https://lucas.gabrails.com** (fallback: https://lucas-gabrail.github.io/games/).

| Folder | Game | URL |
|---|---|---|
| `lucas_car_game/` | City Driver: Ultimate Chase | `/lucas_car_game/` |
| `plantopia_galaxy/` | Plantopia: Galactic Empire | `/plantopia_galaxy/` |
| `assets/` | Shared Firebase helpers (future accounts/saves) | — |

## Adding a game

1. Drop the game's folder in the repo root, with its own `index.html` inside.
2. Use only relative paths inside it (`style.css`, `game.js`) — no leading `/` —
   so it works at both the github.io subpath and the custom domain.
3. Add a card to the root `index.html`. That's it; the next push deploys it.

## Deploying (GitHub Pages)

Every push to `main` deploys automatically via `.github/workflows/pages.yml`
(free for public repos). One-time setup is in [SETUP.md](SETUP.md): enable
Pages in repo Settings, and add the Cloudflare DNS record.
**Don't edit the `CNAME` file** — it pins the custom domain
`lucas.gabrails.com` on every deploy.

## Firebase (Auth + Firestore, free Spark plan)

Scaffolded but not yet activated — the games play exactly as before, offline
or online, with saves in `localStorage`. See [FIREBASE.md](FIREBASE.md) for
the ~10-minute one-time console setup, then accounts/saves are a few lines
per game using `assets/firebase.js`.

## Run locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```
