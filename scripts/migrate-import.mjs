#!/usr/bin/env node
// Imports migration/base44-export/*.json into Firestore.
//
//   export GOOGLE_APPLICATION_CREDENTIALS=/secure/serviceAccount.json
//   node scripts/migrate-import.mjs --dry-run
//   node scripts/migrate-import.mjs
//
// Rules it follows:
//   - passwords, tokens and hashes are never written (they are not in the export)
//   - demonstration balances are skipped unless --include-demo is passed
//   - documents are merged by id, so a re-run does not duplicate anything
//   - created_date / updated_date and the other date fields become Timestamps

import { readFile } from "node:fs/promises";
import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const SOURCE_DIR = "migration/base44-export";
const DRY_RUN = process.argv.includes("--dry-run");
const INCLUDE_DEMO = process.argv.includes("--include-demo");

const DATE_FIELDS = new Set([
  "created_date",
  "updated_date",
  "linked_at",
  "whitelisted_at",
  "balance_synced_at",
  "added_date",
  "opened_date",
  "transaction_date",
  "verified_date",
  "reviewed_at",
  "issued_at",
  "requested_at",
]);

const COLLECTIONS = {
  ClientProfile: "clientProfiles",
  Enquiry: "enquiries",
  Case: "cases",
  CryptoRecord: "cryptoRecords",
  CryptoAddress: "cryptoAddresses",
  PersonalWalletAddress: "personalWalletAddresses",
  DemoBalance: "demoBalances",
  AuditLog: "auditLogs",
  Message: "messages",
  TypingState: "typingStates",
  Presence: "presence",
  DocumentRequest: "documentRequests",
  DocumentRecord: "documentRecords",
  CmsEntry: "cmsEntries",
  TeamMember: "teamMembers",
  Branch: "branches",
  ResearchFinding: "researchFindings",
  TransactionRecord: "transactionRecords",
  LinkedAccount: "linkedAccounts",
  AccountRequest: "accountRequests",
  BankAccountRequest: "bankAccountRequests",
  ExchangeRequest: "exchangeRequests",
  FiatExchangeRequest: "fiatExchangeRequests",
  Notification: "notifications",
};

const PRIVATE_KEYS = new Set([
  "password",
  "password_hash",
  "passwordHash",
  "access_token",
  "refresh_token",
  "token",
  "api_key",
  "apiKey",
  "private_key",
  "privateKey",
  "otp",
  "mfa_secret",
]);

function initApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  }
  return initializeApp({ credential: applicationDefault() });
}

function toValue(key, value) {
  if (value === null || value === undefined) return value;
  if (PRIVATE_KEYS.has(key)) return undefined;
  if (DATE_FIELDS.has(key) && typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : Timestamp.fromDate(date);
  }
  if (Array.isArray(value)) return value.map((item) => (item && typeof item === "object" ? clean(item) : item));
  if (value && typeof value === "object") return clean(value);
  return value;
}

function clean(record) {
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    const mapped = toValue(key, value);
    if (mapped !== undefined) out[key] = mapped;
  }
  return out;
}

async function readExport(name) {
  try {
    return JSON.parse(await readFile(`${SOURCE_DIR}/${name}.json`, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function importCollection(db, entityName) {
  if (entityName === "DemoBalance" && !INCLUDE_DEMO) {
    console.log(`  ${entityName}: skipped (demonstration data, pass --include-demo to import)`);
    return 0;
  }

  const rows = await readExport(entityName);
  if (!rows) {
    console.log(`  ${entityName}: no export file, skipped`);
    return 0;
  }

  const collection = COLLECTIONS[entityName];
  if (!collection) {
    console.warn(`  ${entityName}: no target collection mapped, skipped`);
    return 0;
  }

  let written = 0;
  for (const row of rows) {
    const id = row.id;
    if (!id) {
      console.warn(`  ${entityName}: record without id skipped`);
      continue;
    }
    const data = clean(row);
    delete data.id;
    if (!DRY_RUN) {
      await db.collection(collection).doc(id).set(data, { merge: true });
    }
    written += 1;
  }

  console.log(`  ${entityName} → ${collection}: ${written} records${DRY_RUN ? " (dry run)" : ""}`);
  return written;
}

async function main() {
  initApp();
  const db = getFirestore();
  console.log(`Importing from ${SOURCE_DIR}${DRY_RUN ? " (dry run, nothing written)" : ""}`);

  let total = 0;
  for (const entityName of Object.keys(COLLECTIONS)) {
    total += await importCollection(db, entityName);
  }

  console.log(`Done. ${total} records processed.`);
  console.log("Next: create the Auth users and send password-reset links (MIGRATION.md §6).");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});