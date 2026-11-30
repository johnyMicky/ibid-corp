# Deployment: GitHub → Firebase → Vercel

Follow in order. Every command is run from the project root.

## 1. Export the project

Editor top bar → three-dots **More actions** → **Export project as ZIP**. Unzip it somewhere outside any cloud-synced folder.

## 2. Put it on GitHub

```bash
cd ibid-corp
git init
git add .
git commit -m "Initial import"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

The included `.gitignore` already excludes `node_modules`, `dist`, `.wrangler`, `.env*` (except `.env.example`) and the generated `src/routeTree.gen.ts` is regenerated on every build.

## 3. Create the Firebase project

1. <https://console.firebase.google.com> → **Add project**.
2. Disable Google Analytics unless you need it.
3. Project settings → **Your apps** → add a **Web app**; copy the config values.

## 4. Enable Authentication

1. Build → **Authentication** → **Get started**.
2. **Sign-in method** → enable **Email/Password** and **Google**.
3. Templates → customise the verification and password-reset emails with the IBID-CORP branding.

## 5. Configure Google OAuth

1. Authentication → Google → set the support email and save.
2. In **Google Cloud Console → APIs & Services → Credentials**, the OAuth client is created for you; add the authorised origins: `https://<your-domain>`, `https://<project>.vercel.app`, `http://localhost:3000`.
3. Add the authorised redirect URI: `https://<project>.firebaseapp.com/__/auth/handler`.

## 6. Create the Firestore database

1. Build → **Firestore Database** → **Create database**.
2. Choose **Production mode** (rules from this repo replace the defaults).
3. Pick the region closest to your users (e.g. `europe-west3`). Region cannot be changed later.

## 7. Configure Firebase Storage

1. Build → **Storage** → **Get started**.
2. Same region as Firestore.
3. Bucket rules come from `storage.rules`.

## 8. Deploy rules and indexes

```bash
npm i -g firebase-tools
firebase login
firebase use --add          # select the project, alias: default
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Index builds take a few minutes; the console shows progress.

## 9. Backend

Backend operations run as Vercel server functions (the project's existing `createServerFn` modules), authenticated with a service account supplied as environment variables. No Cloud Functions deployment is required.

1. Project settings → **Service accounts** → **Generate new private key**.
2. Store the JSON in Vercel as three separate variables (see `.env.example`): `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (keep the `\n` escapes).
3. Rotate the key if it ever leaves the Vercel dashboard.

## 10. Import existing data

```bash
BASE44_APP_ID=... BASE44_API_TOKEN=... node scripts/migrate-export.mjs
export GOOGLE_APPLICATION_CREDENTIALS=/secure/serviceAccount.json
node scripts/migrate-import.mjs --dry-run
node scripts/migrate-import.mjs
```

Then send the password-reset links to existing users (see `MIGRATION.md` §6). Do not import demonstration balances.

## 11. Create the initial administrator

```bash
node scripts/set-admin.mjs you@example.com
```

The script reads the service account from the environment, refuses to run without it, sets the `role: admin` custom claim, and prints the result. No credentials are hardcoded anywhere. The user signs in afterwards and the claim is present in their next ID token.

## 12. Import the repository into Vercel

1. <https://vercel.com/new> → **Import Git Repository** → pick the repo.
2. Framework preset: **Vite** (TanStack Start builds through Vite). Root directory: `./`.
3. Build command: `npm run build`. Output directory: leave the preset default; the SSR target writes its own output.
4. Do not deploy yet — add the environment variables first.

## 13. Configure Vercel environment variables

Project → **Settings → Environment Variables**. Add every key from `.env.example`:

- `VITE_FIREBASE_*` → all environments (public, embedded in the client bundle by design).
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` → **Production and Preview only**, never exposed with a `VITE_` prefix.
- Any model or email provider key → server-only.

## 14. Deploy

**Deploy**. The first build installs dependencies and compiles the SSR bundle. Watch the build log for a clean `Build Completed`.

## 15. Custom domain

1. Project → **Settings → Domains** → add `www.yourdomain.com`.
2. Point the DNS record at Vercel as the dashboard instructs (A / CNAME).
3. HTTPS is issued automatically once DNS resolves.
4. Add the domain to Firebase Authentication → **Authorized domains**, and to the Google OAuth authorised origins.

## 16. Test

- `/`, `/services`, `/research`, `/news`, `/about`, `/terms`, `/privacy` load and survive a hard refresh (no 404).
- `/register` → create a client → verification email arrives → profile completes.
- `/login` with the new password, and with Google.
- Client dashboard: accounts, wallets, exchange, linked accounts, messages, documents, activity.
- Admin dashboard as the bootstrapped admin: clients, cases, CMS, enquiries, bank requests, audit log.
- A second client account must not see the first client's cases, messages, documents or wallet addresses.
- Language switch EN/FR/DE, country-based default, searchable country selector, phone codes.
- Firebase console → Firestore → confirm writes land; Storage → confirm uploads land in the client folder.

## Rollback

The Base44 app stays untouched until every step above passes. If anything fails, keep publishing from Base44 and fix forward; do not delete the Firebase project until the Vercel deployment has been verified for a full working day.
