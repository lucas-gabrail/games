# Firebase setup (free Spark plan) — Auth + Firestore

Hosting stays on GitHub Pages; Firebase is used only for user accounts and
saved games. The Spark (free) plan is plenty: 50k anonymous/Google sign-ins
per day, 1 GiB Firestore storage, 50k reads/day. No credit card, no upgrade
prompt triggered by anything in this repo.

Nothing here is active yet: `assets/firebase-config.js` is empty, so
`assets/firebase.js` is a harmless no-op and both games keep their current
offline `localStorage` saves.

## One-time console setup (~10 min, needs Lucas's/the owner's Google account)

1. console.firebase.google.com → **Add project** (any name, e.g.
   `lucas-games`). Skip Google Analytics.
2. Left menu → **Build → Authentication → Get started** → enable
   **Anonymous** and **Google** (the "upgrade anonymous account" flow in
   `assets/firebase.js` needs both). Save.
3. **Build → Firestore Database → Create database** → production mode,
   pick the nearest location. (You'll replace the default deny-all rules
   with this repo's in step 6.)
4. Project settings (gear) → **Your apps → `</>` Web** → register the app,
   copy the `firebaseConfig` object into `assets/firebase-config.js`.
   These keys are public identifiers, not secrets — safe to commit. Access
   control is `firestore.rules`.
5. **Authentication → Settings → Authorized domains → Add domain:**
   `lucas.gabrails.com` and `lucas-gabrail.github.io`
   (`localhost` is already there).
6. Put the project id in `.firebaserc` (`"default": "<project-id>"`), then
   deploy the rules from this repo:
   ```bash
   firebase login            # owner's Google account
   firebase deploy --only firestore:rules
   ```
   The rules let a signed-in user read/write only their own documents
   (`users/{uid}/games/{gameId}/save`); everything else is denied.

Then commit and push — the next Pages deploy picks the config up.

## Using it in a game (later, per game)

```html
<script type="module">
  import { getCurrentUser, loadGameData, saveGameData, signInWithGoogle }
    from "../assets/firebase.js";

  const user = await getCurrentUser();          // anonymous if signed out
  const saved = user && await loadGameData("plantopia_galaxy");
  // ...existing localStorage save logic stays as the offline fallback...
  await saveGameData("plantopia_galaxy", { unlock: 3 });
</script>
```

Until config is filled in, all of these resolve to `null`/`false`, so a game
can import this unconditionally and never break offline play.
