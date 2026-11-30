# Independent (Firebase + Vercel) migration layer

This folder is **not imported by the running Base44 application**. Nothing in `src/`
reaches it, so the live app is unchanged and keeps working while the migration is built.

It holds the code that will replace the Base44 runtime in the independent version.

## How it becomes the independent app

1. Export the project (editor → More actions → Export project as ZIP) and unzip it.
2. Copy `src/standalone/src/lib/firebase/` to `src/lib/firebase/` in the exported copy.
3. Replace, in the same copy, the modules listed in "Swap map" below.
4. Apply the dependency delta in this file.
5. Delete `src/standalone/` from the exported copy.

Relative imports inside `lib/firebase/` resolve the same in both places, so the folder
moves as one unit.

## Swap map

| Base44 module | Firebase replacement |
| --- | --- |
| `src/api/base44Client.js` | `src/lib/firebase/client.js` |
| `src/lib/AuthContext.jsx` | `src/lib/firebase/AuthContext.jsx` |
| `src/components/auth/AuthGate.jsx` | `src/lib/firebase/AuthGate.jsx` |
| `src/lib/auth-middleware.js` | `src/lib/firebase/server.server.js` |
| `base44.entities.*` calls | `src/lib/firebase/data.js` |
| `Core.UploadPrivateFile` / `CreateFileSignedUrl` | `src/lib/firebase/storage.js` |
| `src/lib/*-fns.js` (98 functions) | same files, rewritten on `data.js` + `server.server.js` |

## Dependency delta

Remove: `@base44/sdk`, `@base44/vite-plugin`, `@cloudflare/vite-plugin`, `wrangler`.
Add: `firebase` (client SDK), `firebase-admin` (server only), and for tests
`@firebase/rules-unit-testing`.

Remove from `vite.config.js`: the `base44({...})` and `cloudflare({...})` plugins.
Remove `wrangler.jsonc`, `src/server.js`, `base44/`.

## Stage status

| Stage | State |
| --- | --- |
| 1. Firebase Authentication | Implemented (`auth.js`, `AuthContext.jsx`, `AuthGate.jsx`) — needs a Firebase project to run |
| 2. Firestore data layer | Implemented (`data.js`, `collections.js`) — 25 collections mapped |
| 3. Backend functions | Not started: 98 functions, grouped migration next |
| 4. Firebase Storage | Helpers implemented (`storage.js`), call sites not yet swapped |
| 5. Vercel build | Not started: build target still Cloudflare |
| 6. Remove Base44 runtime | Not started |

## What must be configured by hand

- A Firebase **test** project (never production) and its Web app config in `.env`.
- A service account for the server layer, as three environment variables.
- Google provider enabled, plus the authorised domains.
- `firebase deploy --only firestore:rules,firestore:indexes,storage`.

## Running the stage 1 rules tests

```bash
npm i -D @firebase/rules-unit-testing firebase-tools
firebase emulators:exec --only firestore,auth "node --test tests/"
```

These tests need the Firebase emulator. They cannot run inside the Base44 build
sandbox, which has no Firebase project and no emulator binary.
