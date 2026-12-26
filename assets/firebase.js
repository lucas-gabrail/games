// Shared Firebase (Auth + Firestore) helpers for all games.
//
// Usage from a game page (add once, when you're ready to use accounts/saves):
//
//   <script type="module">
//     import { getCurrentUser, saveGameData } from "../assets/firebase.js";
//     const user = await getCurrentUser();      // null if Firebase isn't set up yet
//     if (user) await saveGameData("plantopia_galaxy", { unlock: 3 });
//   </script>
//
// Requires assets/firebase-config.js to be filled in (see FIREBASE.md).
// While it is empty every function below resolves harmlessly (null/false),
// so pages can import this unconditionally without breaking offline play.

import { firebaseConfig } from "./firebase-config.js";

const CDN = "https://www.gstatic.com/firebasejs/10.12.2";
let servicesPromise = null;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

// Lazily downloads the SDK and initialises the app — only on first real use.
function getServices() {
  if (!isFirebaseConfigured) return Promise.resolve(null);
  if (!servicesPromise) {
    servicesPromise = Promise.all([
      import(`${CDN}/firebase-app.js`),
      import(`${CDN}/firebase-auth.js`),
      import(`${CDN}/firebase-firestore.js`),
    ]).then(([appMod, authMod, firestoreMod]) => {
      const app = appMod.initializeApp(firebaseConfig);
      return {
        auth: authMod.getAuth(app),
        db: firestoreMod.getFirestore(app),
        authMod,
        firestoreMod,
      };
    });
  }
  return servicesPromise;
}

/** Current user, signing in anonymously first if needed. Null when unconfigured. */
export async function getCurrentUser() {
  const services = await getServices();
  if (!services) return null;
  if (services.auth.currentUser) return services.auth.currentUser;
  try {
    const { user } = await services.authMod.signInAnonymously(services.auth);
    return user;
  } catch {
    return null;
  }
}

/** Upgrade an anonymous account to a named Google account (keeps its saves). */
export async function signInWithGoogle() {
  const services = await getServices();
  if (!services) return null;
  const provider = new services.authMod.GoogleAuthProvider();
  try {
    const { user } = await services.authMod.linkWithPopup(services.auth, provider);
    return user;
  } catch {
    const { user } = await services.authMod.signInWithPopup(services.auth, provider);
    return user;
  }
}

export async function signOut() {
  const services = await getServices();
  if (services) await services.authMod.signOut(services.auth);
}

/** Runs callback(user|null) whenever the signed-in user changes. */
export async function onUserChanged(callback) {
  const services = await getServices();
  if (!services) {
    callback(null);
    return () => {};
  }
  return services.authMod.onAuthStateChanged(services.auth, callback);
}

// Saves live at users/{uid}/games/{gameId}/save — one document per game,
// guarded by firestore.rules so a user can only touch their own.
function saveRef(services, uid, gameId) {
  return services.firestoreMod.doc(
    services.db,
    "users",
    uid,
    "games",
    gameId,
    "save"
  );
}

export async function saveGameData(gameId, data) {
  const services = await getServices();
  const user = await getCurrentUser();
  if (!services || !user) return false;
  await services.firestoreMod.setDoc(
    saveRef(services, user.uid, gameId),
    { ...data, updatedAt: services.firestoreMod.serverTimestamp() },
    { merge: true }
  );
  return true;
}

export async function loadGameData(gameId) {
  const services = await getServices();
  const user = await getCurrentUser();
  if (!services || !user) return null;
  const snap = await services.firestoreMod.getDoc(
    saveRef(services, user.uid, gameId)
  );
  return snap.exists() ? snap.data() : null;
}
