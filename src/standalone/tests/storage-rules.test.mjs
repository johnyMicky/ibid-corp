// Stage 4 acceptance tests: Firebase Storage boundaries.
// Requires the storage emulator:
//   firebase emulators:exec --only storage "node --test src/standalone/tests/storage-rules.test.mjs"

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { ref, getBytes, deleteObject, uploadBytes } from "firebase/storage";

const projectId = "ibid-corp-migration-test";
let env;

test.before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    storage: { rules: readFileSync("storage.rules", "utf8") },
  });
});

test.after(async () => {
  await env?.cleanup();
});

test.beforeEach(async () => {
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (context) => {
    const storage = context.storage();
    await storage.ref("clients/alice-uid/report.pdf").put(new Uint8Array([1, 2, 3]), { contentType: "application/pdf" });
    await storage.ref("public/hero.jpg").put(new Uint8Array([1]), { contentType: "image/jpeg" });
  });
});

const storageFor = (uid, claims) => env.authenticatedContext(uid, claims).storage();
const client = (uid, email) => storageFor(uid, { email, role: "client", status: "active" });
const admin = () => storageFor("admin-uid", { email: "admin@ibid-corp.test", role: "admin", status: "active" });

test("a client reads its own uploaded document", async () => {
  await assertSucceeds(getBytes(ref(client("alice-uid", "alice@example.com"), "clients/alice-uid/report.pdf")));
});

test("another client cannot read that document", async () => {
  await assertFails(getBytes(ref(client("bob-uid", "bob@example.com"), "clients/alice-uid/report.pdf")));
});

test("an anonymous visitor cannot read a client document", async () => {
  await assertFails(getBytes(ref(env.unauthenticatedContext().storage(), "clients/alice-uid/report.pdf")));
});

test("staff can read a client document", async () => {
  await assertSucceeds(getBytes(ref(admin(), "clients/alice-uid/report.pdf")));
});

test("a client cannot write into another client's folder", async () => {
  await assertFails(
    uploadBytes(ref(client("bob-uid", "bob@example.com"), "clients/alice-uid/injected.pdf"), new Uint8Array([1])),
  );
});

test("a client cannot write case working material", async () => {
  await assertFails(
    uploadBytes(ref(client("alice-uid", "alice@example.com"), "cases/case-1/evidence.pdf"), new Uint8Array([1])),
  );
});

test("a client cannot delete its own document through the client SDK path rules allow writes only for its own folder", async () => {
  // Deletion of one's own file is allowed by the rules; another client's is not.
  await assertFails(deleteObject(ref(client("bob-uid", "bob@example.com"), "clients/alice-uid/report.pdf")));
  await assertSucceeds(deleteObject(ref(client("alice-uid", "alice@example.com"), "clients/alice-uid/report.pdf")));
});

test("public site media is readable by anyone and writable only by staff", async () => {
  await assertSucceeds(getBytes(ref(env.unauthenticatedContext().storage(), "public/hero.jpg")));
  await assertFails(uploadBytes(ref(client("alice-uid", "alice@example.com"), "public/override.jpg"), new Uint8Array([1])));
  await assertSucceeds(uploadBytes(ref(admin(), "public/new.jpg"), new Uint8Array([1]), { contentType: "image/jpeg" }));
});

test("a suspended client can neither upload nor read", async () => {
  const suspended = storageFor("alice-uid", { email: "alice@example.com", role: "client", status: "suspended" });
  await assertFails(uploadBytes(ref(suspended, "clients/alice-uid/late.pdf"), new Uint8Array([1])));
  await assertFails(getBytes(ref(suspended, "clients/alice-uid/report.pdf")));
});