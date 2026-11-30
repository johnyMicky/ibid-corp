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
//   - existing document IDs are skipped on a re-run
//   - date strings keep their original representation for the existing routes

import { readFile } from "node:fs/promises";
import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const SOURCE_DIR = "migration/base44-export";
const DRY_RUN = process.argv.includes("--dry-run");
const INCLUDE_DEMO = process.argv.includes("--include-demo");

const COLLECTIONS = {
  ClientProfile: "clientProfiles",
  ClientNote: "clientNotes",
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

const FILE_FIELDS = new Set(["file_uri", "document_uri", "funds_uri", "attachment_uri", "evidence_uri"]);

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
  "auth_uid",
  "trading_history_verified",
]);

function initApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  }
  return initializeApp({ credential: applicationDefault(), projectId });
}

function toValue(key, value) {
  if (PRIVATE_KEYS.has(key)) return undefined;
  if (FILE_FIELDS.has(key) && typeof value === "string" && !/^private\/[A-Za-z0-9_-]{1,128}\/[a-f0-9-]{36}$/.test(value)) return "";
  if (value === null || value === undefined) return value;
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
    if (row.is_demo && !INCLUDE_DEMO) continue;
    const id = row.id;
    if (typeof id !== "string" || !id || id.includes("/") || id === "." || id === "..") {
      console.warn(`  ${entityName}: record without id skipped`);
      continue;
    }
    const data = clean(row);
    delete data.id;
    if (entityName === "ClientProfile" && !data.is_demo) {
      data.status = "suspended";
    }
    if (!data.is_demo && entityName === "DocumentRequest" && data.status === "issued" && !data.evidence_uri) {
      data.status = "requested";
      data.issued_at = "";
      data.body = "Legacy request. Supporting documents must be reviewed before issuance.";
    }
    if (!data.is_demo && entityName === "CryptoRecord" && data.trading_history?.length) {
      data.trading_history_simulated = true;
    }
    if (!DRY_RUN) {
      try {
        await db.collection(collection).doc(id).create(data);
      } catch (error) {
        if (error.code !== 6) throw error;
        console.log(`  ${entityName} ${id}: already imported, skipped`);
        continue;
      }
    }
    written += 1;
  }

  console.log(`  ${entityName} → ${collection}: ${written} records${DRY_RUN ? " (dry run)" : ""}`);
  return written;
}

async function main() {
  if (!DRY_RUN && !process.env.FIREBASE_PROJECT_ID) throw new Error("Set FIREBASE_PROJECT_ID for the target project");
  const db = DRY_RUN ? null : getFirestore(initApp());
  console.log(`Importing from ${SOURCE_DIR}${DRY_RUN ? " (dry run, nothing written)" : ""}`);

  let total = 0;
  for (const entityName of Object.keys(COLLECTIONS)) {
    total += await importCollection(db, entityName);
  }

  console.log(`Done. ${total} records processed.`);
  console.log("Next: provision Firebase accounts and migrate private attachments as described in MIGRATION.md.");
}

main().catch((error) => {
  console.error("Import failed:", error.code || error.message);
  process.exit(1);
});