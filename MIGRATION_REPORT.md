# Migration report: Base44 → GitHub + Vercel + Firebase

Audit date: 2026-11-30. Produced from the actual source tree, not from assumptions.

## 1. Inventory

| Measure | Value |
| --- | --- |
| Source files (excluding `node_modules`, `dist`, `.wrangler`, `.git`) | 354 |
| Route files under `src/routes` | 69 |
| Server functions (`createServerFn`) | 98, in 16 modules |
| Firestore collections required | 25 entities + 1 settings document |
| Files importing the Base44 client | 17 |
| `asServiceRole` call sites (privilege bypass) | 25 |
| Private file uploads (`Core.UploadPrivateFile`) | 4 |
| Signed URL calls (`Core.CreateFileSignedUrl`) | 3 |
| Base44 auth calls | 13 distinct methods |
| Languages | English, French, German |

## 2. Every Base44 dependency found

### 2.1 SDK client

- `src/api/base44Client.js` — `createClient({ appId, token, functionsVersion, serverUrl, appBaseUrl })` from `@base44/sdk`, reading `src/lib/app-params.js`.
- Imported by: `src/lib/AuthContext.jsx`, `src/components/auth/*` (4 files), `src/routes/_authed/*` (3), `src/components/dash/*` (2), `src/components/dash/banking/*`, `src/components/dash/admin/*`, `src/components/site/*`.
- **Replacement:** `src/lib/firebase/client.js` (Firebase Web SDK, `initializeApp` + `getAuth` + `getFirestore` + `getStorage`).

### 2.2 Authentication

- `src/lib/AuthContext.jsx` — `base44.auth.hasToken()` / `base44.auth.me()`, cached in TanStack Query.
- `src/components/auth/LoginPage.jsx`, `RegisterPage.jsx`, `ForgotPasswordPage.jsx`, `ResetPasswordPage.jsx`, `MfaPage.jsx`, `parts.jsx`, `AuthGate.jsx`, `GoogleButton`.
- Calls: `register`, `verifyOtp`, `resendOtp`, `loginWithProvider`, `resetPasswordRequest`, `resetPassword`, `setToken`, `updateMe`, `logout`, `redirectToLogin`, `me`, `hasToken`.
- `src/routes/login.jsx`, `register.jsx`, `forgot-password.jsx`, `reset-password.jsx`, `mfa.jsx`, `_authed.jsx`.
- **Replacement:** Firebase Auth (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `signInWithPopup(GoogleAuthProvider)`, `sendEmailVerification`, `sendPasswordResetEmail`, `confirmPasswordReset`, `onIdTokenChanged`). Roles become custom claims set only by the admin script or a server route.
- **Not portable:** Base44's OTP step and MFA screens are platform features. Firebase uses verification links (`sendEmailVerification`) or email-link sign-in; the multi-step OTP UI cannot be reproduced one-to-one without building your own code store.

### 2.3 Entities / database

`base44.entities.*` is used directly in only 4 places (`ClientProfile` ×3, `Enquiry` ×1). Everything else goes through server functions using `context.getBase44().entities.*`:

| Entity | Server module(s) |
| --- | --- |
| `Case` | `case-fns.js`, `dash-fns.js`, `preview-fns.js`, `activity-fns.js` |
| `ClientProfile` | `profile-fns.js`, `admin-fns.js`, `dash-fns.js` |
| `CryptoRecord`, `CryptoAddress`, `PersonalWalletAddress` | `crypto-fns.js`, `wallet-fns.js` |
| `DemoBalance` | `crypto-fns.js` |
| `Message`, `TypingState`, `Presence` | `dash-fns.js`, `activity-fns.js` |
| `AuditLog`, `Notification` | `admin-fns.js`, `activity-fns.js`, `link-fns.js`, `bank-fns.js` |
| `LinkedAccount` | `link-fns.js`, `preview-fns.js` |
| `AccountRequest` | `account-fns.js` |
| `BankAccountRequest` | `bank-fns.js` |
| `ExchangeRequest` | `exchange-fns.js` |
| `FiatExchangeRequest` | `fiat-exchange-fns.js` |
| `DocumentRequest`, `DocumentRecord` | `link-fns.js`, `dash-fns.js` |
| `CmsEntry` | `admin-fns.js` |
| `Enquiry` | `admin-fns.js`, public form |
| `TeamMember`, `Branch`, `ResearchFinding`, `TransactionRecord` | `admin-fns.js`, `case-fns.js` |
| `User` | `admin-fns.js` (list, invite) |

- **Replacement:** Firestore. Field names, enum values and relationships are preserved (see `MIGRATION.md` §2). `created_date` / `updated_date` become Firestore Timestamps.

### 2.4 Backend functions and runtime

- `src/lib/auth-middleware.js` — `createClientFromRequest`, `getAccessToken` from `@base44/sdk`; `context.getBase44()` on every function and request.
- `src/start.js` — wires `base44RequestMiddleware` + `authMiddleware`.
- `src/lib/ai.server.js` — `base44.asServiceRole.aiGateway.connection()` for streamed chat (TanStack AI, OpenAI-compatible, no key).
- `src/routes/__root.jsx` — `import { Base44Scripts } from "base44:document"`.
- `src/lib/error-capture*.js` — platform error reporting.
- `import { secrets } from "base44:runtime"` — not used anywhere in the current source (0 occurrences).
- **Replacement:** Vercel server functions (TanStack server functions already are RPCs) + `firebase-admin` with a service account from environment variables. Chat needs a real model key (OpenAI-compatible) instead of the Base44 gateway.

### 2.5 File storage

- `Core.UploadPrivateFile` ×4 (`bank-fns.js`, `dash-fns.js`, `link-fns.js`).
- `Core.CreateFileSignedUrl` ×3.
- Stored as `file_uri` on records (`BankAccountRequest.document_uri`, `funds_uri`, `Message.attachment_uri`, `CryptoRecord.evidence_uri`).
- **Replacement:** Firebase Storage paths `clients/{uid}/...` and `cases/{caseId}/...`; downloads via `getDownloadURL` or short-lived signed URLs from a server function.

### 2.6 Platform-only integrations

| Base44 capability | Base44-free replacement |
| --- | --- |
| Platform emails (reset, verification, invite, approval) | Firebase Auth's own emails + a transactional provider (Resend) for app email |
| `base44.users.inviteUser` | Admin SDK `createUser` + invite email |
| Entity realtime `subscribe()` | Firestore `onSnapshot` |
| AI gateway (chat) | OpenAI-compatible API key held server-side |
| Market prices (`market-rates.server.js`) | Already portable: keyless public HTTP providers, no Base44 code |

### 2.7 Build and deployment

- `vite.config.js` — `@base44/vite-plugin` (HMR, navigation, analytics, visual edit) **and** `@cloudflare/vite-plugin` (SSR in `workerd`).
- `wrangler.jsonc`, `src/server.js` — Cloudflare Workers entry.
- `package.json` — `@base44/sdk`, `@base44/vite-plugin`.
- `.wrangler/`, `base44/.app.jsonc` — platform link and deploy redirect.
- **Replacement:** remove both plugins, build with a Vercel/Nitro target, `vercel.json` only if the preset needs it.

## 3. Effort and risk

| Stage | Work | Risk |
| --- | --- | --- |
| A. Firebase project + rules + indexes + storage rules + env template | Done in this pass | Low |
| B. Auth provider swap (13 call sites, 5 auth pages, gate) | Medium | Medium: password migration cannot be automated |
| C. Data layer (25 collections) + 98 server functions | Large | High: 25 service-role call sites must become explicit admin checks |
| D. Storage migration + signed URLs | Medium | Medium |
| E. Build target to Vercel | Medium | Medium: SSR preset must be verified with a clean build |
| F. Data import + admin bootstrap + QA | Medium | Medium |

## 4. Hard limitations, stated plainly

1. **Passwords cannot be exported.** Base44 stores hashes it does not expose. Users must set a Firebase password through the reset flow, or sign in with Google if they used it before.
2. **Firestore has no field-level security.** Staff-only fields (`Case.internal_notes`, `CryptoRecord.internal_comment`) must move to `caseInternals` / `cryptoRecordInternals` documents, or client views must be served by a server function that strips them. Rules alone cannot hide a field.
3. **Base44 OTP and MFA screens** are platform features; Firebase uses verification links or email-link sign-in.
4. **The Base44 AI gateway** has no Base44-free equivalent; chat requires a model provider key.
5. **The ZIP download** is produced by the editor (More actions → Export project as ZIP), not by chat.
6. Until stages B–E land, the application still depends on Base44 and must not be described as migrated.

## 5. Stage log

### Stage 1 — Firebase Authentication (implemented, not executed)

Built in `src/standalone/src/lib/firebase/`, which the live app does not import:

- `client.js` — Web SDK init from `VITE_FIREBASE_*`, local session persistence.
- `auth.js` — email/password registration with verification email, email login, Google popup login, password reset (request and completion), resend verification, logout, fresh claim reads.
- `AuthContext.jsx` — `onIdTokenChanged` session, profile mirror, `role`, `status`, `isAdmin`, `isSuspended`, `refresh`.
- `AuthGate.jsx` — `requireSignedIn` / `requireAdmin` route gates with `returnTo`, suspended-account redirect.

Administrator rights are custom claims only: the client can never write `role`, and `firestore.rules` pins a self-created profile to `role: client` and `status: active`.

### Stage 2 — Firestore data layer (implemented, not executed)

- `collections.js` — all 25 entities mapped, ownership field per collection, and the staff-only split (`cases.internal_notes` → `caseInternals`, `cryptoRecords.internal_comment` → `cryptoRecordInternals`).
- `data.js` — `list`, `listMany`, `getOne`, `count`, `create`, `createWithId`, `update`, `remove`, `bulkCreate`, `subscribe`, with Base44 operator mapping (`$in`, `$gt`, `$gte`, `$lt`, `$lte`, `$ne`, `$arrayContains`, `$regex` as a prefix range plus local filter, `$exists` local, `$or` via `listMany`). `created_date` / `updated_date` become server timestamps.
- `storage.js` — private uploads under `clients/{uid}/…`, public site media under `public/…`, path-to-URL resolution, delete.
- `server.server.js` — Admin SDK init from environment, `authenticate`, `requireUser`, `requireAdmin`, `assertOwner`, `scopeQuery`, `writeAudit`, `signedUrlFor`, `assertPathAccess`.

### Actual test results (this run)

| Check | Result |
| --- | --- |
| `node --check` on the three migration scripts and the test file | pass |
| `firebase.json`, `firestore.indexes.json` parse as valid JSON | pass |
| Imports from `src/standalone` into the live app | 0 — live app untouched |
| `git status` | only `src/standalone/` added; no live file modified |
| Firebase emulator rules suite (`tests/auth-rules.test.mjs`, 12 tests at the time of writing, 16 after stage 3) | **not run** |

The emulator suite could not be executed here: this build sandbox has no Firebase project, no emulator binary and no service account. Command to run it in the test environment:

```bash
firebase emulators:exec --only firestore,auth "node --test src/standalone/tests/"
```

Covered when it runs: own-case read allowed, cross-client read denied, `caseInternals` denied for a client, admin reads everything, self-promotion to admin denied, self-created profile pinned to client, self-verified wallet denied, suspended client write denied, anonymous enquiry create allowed, anonymous enquiry/audit read denied, forged audit entry denied, demo balances admin-only.

### Security issues identified and handled

1. **No field-level security in Firestore.** Staff-only fields moved to separate admin-only collections; `data.js` splits them on every write.
2. **25 `asServiceRole` call sites.** The Admin SDK bypasses all rules, so each ported function must call `requireUser` / `requireAdmin` and scope its query with `scopeQuery`. The pattern is in `server.server.js`; applying it is stage 3 work.
3. **Suspension is enforced three times** — claim check at the gate, `notSuspended()` in rules, `requireUser` on the server — because a stale token must not keep write access.
4. **Wallet ownership.** `personalWalletAddresses` is admin-write only, so entering an address can never establish verified ownership by itself.
5. **Audit trail.** `auditLogs` has no client write path and no client read path; only the server appends.

### Remaining Base44 dependencies (unchanged so far)

`@base44/sdk` and `@base44/vite-plugin` in `package.json`; `src/api/base44Client.js`; `src/lib/AuthContext.jsx`; `src/components/auth/*`; `src/lib/auth-middleware.js`; `src/start.js`; `src/routes/__root.jsx` (`Base44Scripts`); `src/lib/ai.server.js` (AI gateway); 98 server functions in 16 modules; 25 `asServiceRole` call sites; `wrangler.jsonc` + `src/server.js`; `base44/` folder.

### Required manual configuration

- A Firebase **test** project; Web app config in the six `VITE_FIREBASE_*` variables.
- Service account as `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.
- Email/Password and Google providers enabled; authorised domains for localhost and Vercel.
- `firebase deploy --only firestore:rules,firestore:indexes,storage`.
- First administrator via `node scripts/set-admin.mjs <email>` (no credentials in the repository).

### Unsupported or blocked

- Password export from Base44: impossible. Existing users receive reset links.
- Base44 OTP/MFA screens: Firebase uses verification links instead.
- Base44 AI gateway: needs an OpenAI-compatible key for chat.
- The ZIP archive: produced by the editor, not by chat.

### Next stage

Stage 3, in groups, each group tested before the next: (a) profile, presence and audit; (b) cases, messages, typing indicators; (c) crypto records, addresses, wallets, valuations; (d) linked accounts, bank, account and exchange requests; (e) CMS, enquiries, team, branches, notifications.

## 6. Stage 3 — rebranding, dependencies, tests

### 6.1 Branding

126 occurrences replaced across 75 files: `Northmark Research` (78), `Northmark` (33), `northmark` (15). Nothing named `CorporateFlow` existed in the source.

Updated: site header and footer, every dashboard shell, the auth layout, the public landing, About, Terms, Privacy, Services and Research pages, every route's page title and meta description, EN/FR/DE translation values, the footer contact address, the news slug, the market-data user agent, `README.md`, `DEPLOYMENT.md` and the package name.

Technical identifiers moved to `ibid-corp`: `package.json` name and version `0.1.0`, the language storage key and cookie, the remembered-email key, the portal theme key, the test project id. The i18n key `ac.northmark` became `ac.ibid` and its three usages were updated.

No registration number, regulatory status, legal address, company history, financial figure or third-party affiliation was invented. No third-party name was touched.

**Remaining legacy references (4, none user-visible):**

1. `src/components/dash/banking/NorthmarkAccountCard.jsx` — internal component and file name, plus its import and one JSX usage in `ClientAccountsView.jsx`. Renaming the file was not attempted in this pass to avoid breaking the working app; it is a mechanical rename in the standalone copy.
2. `base44/entities/AccountRequest.jsonc` and `base44/entities/ExchangeRequest.jsonc` — one description string each. These files are Base44-only and are deleted from the standalone build.

**Two content items to confirm before launch, not invented by this migration:** the About page still carries an existing founding narrative (2016, two forensic accountants, a former enforcement lawyer) that predates the rebrand and must be confirmed or removed; and `enquiries@ibid-corp.com` is a placeholder contact address, overridable through `VITE_CONTACT_EMAIL`.

### 6.2 Dependencies

Added: `firebase@^10.14.1`, `firebase-admin@^13.0.2`, `@firebase/rules-unit-testing@^3.0.4`.

`firebase@11` was attempted first and npm rejected it: `@firebase/rules-unit-testing@3.0.4` peers on `firebase@^10`. Version 10 is what the layer targets and it satisfies the peer.

Added scripts: `test`, `test:rules`, `test:storage`, `migrate:export`, `migrate:import`, `admin:grant`. Added `engines.node >= 20`. `package.json` is now `ibid-corp@0.1.0`.

The Base44 packages remain installed because the live application still uses them; removing them is part of the standalone swap (stage 6), not something that can be done while the backup must keep running.

### 6.3 Tests — the two reported defects

- **Count.** The earlier report said 13; the file contained 12. The report was wrong, not the file. The suite now has 16 Firestore tests.
- **Rules path.** `new URL("../../firestore.rules", import.meta.url)` resolved to `src/firestore.rules`, which does not exist. It now reads `firestore.rules` from the repository root, which is where the npm script runs.

New coverage: another client's conversation, read and write on financial research records, writing into another client's profile, anonymous case and profile creation, plus a separate 9-test Storage suite (own file, other client, anonymous, staff, cross-folder write, case material, deletion, public media, suspended account).

### 6.4 Security changes in this pass

- `storage.rules` now rejects every read and write from a suspended account through a `notSuspended()` claim check. Before this pass suspension was enforced in Firestore and on the server but not in Storage.
- No permissive rule was introduced; the default-deny tail remains.

### 6.5 Actual build result

`npm run build` → exit 0, `dist/client` and `dist/server` produced. This is still the Base44/Cloudflare build target, not the Vercel target.

### 6.6 Remaining blockers

- The application still imports Base44 auth and data at runtime (17 files, 98 server functions, 25 service-role call sites).
- The Vercel/SSR build target is not configured.
- The emulator suites have not been executed anywhere, because no Firebase project or emulator is available in this environment.
- The migration is therefore **not production ready**, and the standalone ZIP is not yet a complete independent application.
