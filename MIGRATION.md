# Data migration: Base44 → Firestore + Firebase Storage

Read `MIGRATION_REPORT.md` first. This document covers collections, field mapping, the export/import scripts, and the rules that cannot be expressed in Firestore security rules.

## 1. Collection map

Entity names are kept as collection names in camelCase, so the existing field names and enum values survive untouched.

| Base44 entity | Firestore collection | Notes |
| --- | --- | --- |
| `User` (built-in) | `users/{uid}` | Auth UID as document id, mirror of email/role/status |
| `ClientProfile` | `clientProfiles` | doc id = `users` uid where possible |
| `Enquiry` | `enquiries` | public create |
| `Case` | `cases` | staff-only fields split out |
| `Case.internal_notes` | `caseInternals/{caseId}` | **moved**, see §5 |
| `CryptoRecord` | `cryptoRecords` | `internal_comment` → `cryptoRecordInternals` |
| `CryptoAddress` | `cryptoAddresses` | |
| `PersonalWalletAddress` | `personalWalletAddresses` | |
| `DemoBalance` | `demoBalances` | never imported into client data |
| `AuditLog` | `auditLogs` | append-only, server writes only |
| `Message` | `messages` | |
| `TypingState` | `typingStates` | ephemeral, TTL candidate |
| `Presence` | `presence` | |
| `DocumentRequest` | `documentRequests` | |
| `DocumentRecord` | `documentRecords` | |
| `CmsEntry` | `cmsEntries` | revisions → `cmsRevisions` |
| `TeamMember` | `teamMembers` | |
| `Branch` | `branches` | |
| `ResearchFinding` | `researchFindings` | |
| `TransactionRecord` | `transactionRecords` | |
| `LinkedAccount` | `linkedAccounts` | |
| `AccountRequest` | `accountRequests` | |
| `BankAccountRequest` | `bankAccountRequests` | storage URIs rewritten |
| `ExchangeRequest` | `exchangeRequests` | |
| `FiatExchangeRequest` | `fiatExchangeRequests` | |
| `Notification` | `notifications` | |
| — (new) | `settings/site` | website settings document |

## 2. Field mapping

- Every Base44 field name is preserved (`client_email`, `case_reference`, `verification_status`, …), so no query or component has to be renamed.
- `created_date`, `updated_date`, `linked_at`, `whitelisted_at`, `balance_synced_at`, `added_date`, `opened_date`, `transaction_date`, `verified_date`, `reviewed_at`, `issued_at`, `requested_at` → Firestore `Timestamp`.
- `id` → document id. `created_by_id` → `created_by` (the Auth uid).
- `file_uri` values (`private/...`) → Firebase Storage path, resolved through `storagePath` on the record.
- Enums keep their stored string values (`active`, `suspended`, `requested`, …).
- Demonstration records keep `is_demo: true` and stay in the same collections but are never joined to real balances.

## 3. Exporting from Base44

`scripts/migrate-export.mjs` writes one JSON file per entity into `migration/base44-export/`.

```bash
npm i -D @base44/sdk
BASE44_APP_ID=... BASE44_API_TOKEN=... node scripts/migrate-export.mjs
```

The token must belong to an administrator of the app; the script reads through the entity API, so access rules apply. Run it against the live app once, store the output outside the repository, and treat the folder as personal data.

## 4. Importing into Firestore

`scripts/migrate-import.mjs` needs a service account (never commit it):

```bash
export GOOGLE_APPLICATION_CREDENTIALS=/secure/serviceAccount.json
node scripts/migrate-import.mjs --dry-run
node scripts/migrate-import.mjs
```

Behaviour:

- creates `users` documents from `ClientProfile` (email, role, status) — **no password, no token, no hash**
- writes `clientProfiles` with the profile fields
- writes every other collection with converted timestamps
- skips `demoBalances` unless `--include-demo` is passed
- never writes to `auditLogs` from the export except as historical records marked `imported: true`
- is idempotent: re-running merges by document id

## 5. Staff-only fields

Firestore cannot hide a single field inside a readable document. Two options, both already prepared here:

1. **Split documents (used by the rules in this repository).** `Case.internal_notes` moves to `caseInternals/{caseId}`; `CryptoRecord.internal_comment` moves to `cryptoRecordInternals/{recordId}`. Those collections are admin-only, so a client session can never read them.
2. **Server-rendered client views.** If you prefer to keep one document, deny direct client reads on `cases` / `cryptoRecords` and return a sanitized copy from a server function.

Do not rely on the client UI to hide a field. That is not security.

## 6. Authentication migration for existing users

Base44 passwords cannot be exported. For each existing account:

1. Create the Firebase Auth user (`createUser`) with the same email, no password.
2. Set custom claims `{ role, status }` from the migrated `clientProfiles` document.
3. Send `generatePasswordResetLink` (Admin SDK) so the user sets a password on Firebase.
4. Users who signed in with Google keep one-click access via `signInWithPopup`.

The script `scripts/migrate-import.mjs` creates users in dry-run-safe mode and prints the list of reset links it generated; it never emails anyone automatically.

## 7. File migration

1. For each record with `document_uri`, `funds_uri`, `attachment_uri`, `evidence_uri`, `photo_url`: download the file while the Base44 app is still live.
2. Upload to Firebase Storage under `clients/{uid}/…` or `cases/{caseId}/…`.
3. Write the resulting storage path back onto the record.

Public site media (logo, hero images) goes to `public/` in the bucket and is readable by anyone.

## 8. What is deliberately not migrated

- Plaintext passwords, tokens, API keys, session records.
- Demonstration balances into real accounts.
- Platform-only artefacts: OTP state, MFA secrets, Base44 audit internals, AI gateway credits.
