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

## Version

`VERSION` at the repo root holds the site's semantic version (starting at
`0.1.1`). The landing page fetches it at runtime and shows it in the footer,
so the displayed version always matches the deployed `VERSION` file. On
every push to `main`, the *Bump version* workflow
(`.github/workflows/version-bump.yml`) increments the patch number and
commits it back automatically — no manual bump needed. Add `[skip version]`
to a commit message for pushes that shouldn't bump (e.g. docs-only).

## Deploying (GitHub Pages)

Every push to `main` deploys automatically — Pages is set to publish from
the `main` branch root, so commit + push is the whole deployment (free for
public repos). Details in [SETUP.md](SETUP.md).
**Don't edit the `CNAME` file** — it pins the custom domain
`lucas.gabrails.com`.

## Firebase (Auth + Firestore, free Spark plan)

Scaffolded but not yet activated — the games play exactly as before, offline
or online, with saves in `localStorage`. See [FIREBASE.md](FIREBASE.md) for
the ~10-minute one-time console setup, then accounts/saves are a few lines
per game using `assets/firebase.js`.

## Run locally

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```
