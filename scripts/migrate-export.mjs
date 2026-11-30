#!/usr/bin/env node
// Exports every Base44 entity to JSON so it can be imported into Firestore.
//
// Install @base44/sdk only in a separate temporary directory and copy this script there.
//   BASE44_APP_ID=... BASE44_API_TOKEN=... node scripts/migrate-export.mjs
//
// The token must belong to an administrator of the Base44 app. Output lands in
// migration/base44-export/ and contains personal data: keep it out of git.

import { mkdir, writeFile } from "node:fs/promises";
import { createClient } from "@base44/sdk";

const ENTITIES = [
  "ClientProfile",
  "ClientNote",
  "StaffAccess",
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
  let offset = 0;

  for (;;) {
    const page = cursor ? await entity.list({ limit: PAGE, sort: "-created_date", cursor })
      : await entity.list("-created_date", PAGE, offset);
    const items = Array.isArray(page) ? page : (page?.items ?? []);
    const existing = new Set(rows.map(({ id }) => id));
    if (items.length && items.every(({ id }) => existing.has(id))) throw new Error(`Pagination did not advance for ${name}`);
    rows.push(...items.filter(({ id }) => !existing.has(id)));
    cursor = Array.isArray(page) ? undefined : page?.next_cursor;
    if (cursor) continue;
    if (!Array.isArray(page) || items.length < PAGE) break;
    offset += items.length;
  }

  await writeFile(`${OUT_DIR}/${name}.json`, JSON.stringify(rows, null, 2), { encoding: "utf8", mode: 0o600 });
  console.log(`  ${name}: ${rows.length} records`);
  return rows.length;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true, mode: 0o700 });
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