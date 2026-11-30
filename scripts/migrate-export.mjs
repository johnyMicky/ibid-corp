#!/usr/bin/env node
// Exports every Base44 entity to JSON so it can be imported into Firestore.
//
//   npm i -D @base44/sdk
//   BASE44_APP_ID=... BASE44_API_TOKEN=... node scripts/migrate-export.mjs
//
// The token must belong to an administrator of the Base44 app. Output lands in
// migration/base44-export/ and contains personal data: keep it out of git.

import { mkdir, writeFile } from "node:fs/promises";
import { createClient } from "@base44/sdk";

const ENTITIES = [
  "ClientProfile",
  "Enquiry",
  "Case",
  "CryptoRecord",
  "CryptoAddress",
  "PersonalWalletAddress",
  "DemoBalance",
  "AuditLog",
  "Message",
  "TypingState",
  "Presence",
  "DocumentRequest",
  "DocumentRecord",
  "CmsEntry",
  "TeamMember",
  "Branch",
  "ResearchFinding",
  "TransactionRecord",
  "LinkedAccount",
  "AccountRequest",
  "BankAccountRequest",
  "ExchangeRequest",
  "FiatExchangeRequest",
  "Notification",
];

const OUT_DIR = "migration/base44-export";
const PAGE = 200;

const appId = process.env.BASE44_APP_ID;
const token = process.env.BASE44_API_TOKEN;

if (!appId || !token) {
  console.error("Set BASE44_APP_ID and BASE44_API_TOKEN before running this script.");
  process.exit(1);
}

const client = createClient({ appId, token });

async function exportEntity(name) {
  const entity = client.entities[name];
  if (!entity) {
    console.warn(`  ${name}: not available on this client, skipped`);
    return 0;
  }

  const rows = [];
  let cursor;

  for (;;) {
    const page = await entity.list({ limit: PAGE, sort: "-created_date", ...(cursor ? { cursor } : {}) });
    const items = Array.isArray(page) ? page : (page?.items ?? []);
    rows.push(...items);
    cursor = Array.isArray(page) ? undefined : page?.next_cursor;
    if (!cursor) break;
  }

  await writeFile(`${OUT_DIR}/${name}.json`, JSON.stringify(rows, null, 2), "utf8");
  console.log(`  ${name}: ${rows.length} records`);
  return rows.length;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  console.log(`Exporting from Base44 app ${appId} into ${OUT_DIR}`);

  let total = 0;
  for (const name of ENTITIES) {
    try {
      total += await exportEntity(name);
    } catch (error) {
      console.error(`  ${name}: failed — ${error?.message ?? error}`);
      process.exitCode = 1;
    }
  }

  console.log(`Done. ${total} records written.`);
  console.log("Store this folder securely: it contains client data. Do not commit it.");
}

main();