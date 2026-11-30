// Stage 1 acceptance tests: authentication boundaries and client data isolation.
// Requires the Firebase emulator; see standalone/README.md.
//
//   firebase emulators:exec --only firestore,auth "node --test tests/"

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, addDoc, collection, serverTimestamp } from "firebase/firestore";

const projectId = "ibid-corp-migration-test";
let env;

test.before(async () => {
  env = await initializeTestEnvironment({
    projectId,
    // Run from the repository root (the npm script does), where firestore.rules lives.
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

test.after(async () => {
  await env?.cleanup();
});

const asClient = (email, uid) =>
  env.authenticatedContext(uid, { email, role: "client", status: "active" }).firestore();

const asAdmin = (email = "admin@ibid-corp.test") =>
  env.authenticatedContext("admin-uid", { email, role: "admin", status: "active" }).firestore();

const asSuspended = (email, uid) =>
  env.authenticatedContext(uid, { email, role: "client", status: "suspended" }).firestore();

test.beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "cases", "case-1"), {
      client_email: "alice@example.com",
      reference: "RC-2026-0001",
      status: "investigation",
    });
    await setDoc(doc(db, "cases", "case-2"), {
      client_email: "bob@example.com",
      reference: "RC-2026-0002",
      status: "new",
    });
    await setDoc(doc(db, "caseInternals", "case-1"), { internal_notes: "staff only" });
  });
});

test("a client reads its own case", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertSucceeds(getDoc(doc(db, "cases", "case-1")));
});

test("a client cannot read another client's case", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(getDoc(doc(db, "cases", "case-2")));
});

test("staff-only case material is unreachable for a client", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(getDoc(doc(db, "caseInternals", "case-1")));
});

test("an admin reads every case and the staff-only material", async () => {
  const db = asAdmin();
  await assertSucceeds(getDoc(doc(db, "cases", "case-2")));
  await assertSucceeds(getDoc(doc(db, "caseInternals", "case-1")));
});

test("a client cannot grant itself the admin role", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(
    setDoc(doc(db, "clientProfiles", "alice-uid"), {
      user_email: "alice@example.com",
      role: "admin",
      status: "active",
    }),
  );
});

test("a client creates its own profile as a plain client", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertSucceeds(
    setDoc(doc(db, "clientProfiles", "alice-uid"), {
      user_email: "alice@example.com",
      role: "client",
      status: "active",
    }),
  );
});

test("a client cannot verify its own wallet address", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(
    setDoc(doc(db, "personalWalletAddresses", "w1"), {
      client_email: "alice@example.com",
      asset: "BTC",
      address: "bc1qexample",
      ownership_status: "verified",
    }),
  );
});

test("a suspended client cannot write", async () => {
  const db = asSuspended("alice@example.com", "alice-uid");
  await assertFails(
    addDoc(collection(db, "exchangeRequests"), {
      client_email: "alice@example.com",
      status: "requested",
      from_asset: "BTC",
      from_amount: 0.1,
      currency: "EUR",
    }),
  );
});

test("the public consultation form accepts an anonymous submission", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(
    addDoc(collection(db, "enquiries"), {
      full_name: "Visitor",
      email: "visitor@example.com",
      message: "Please call me",
      created_date: serverTimestamp(),
    }),
  );
});

test("an anonymous visitor cannot read enquiries or audit logs", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "auditLogs", "any")));
  await assertFails(getDoc(doc(db, "enquiries", "any")));
});

test("a client cannot write an audit log entry", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(
    addDoc(collection(db, "auditLogs"), { actor_email: "alice@example.com", action: "forged" }),
  );
});

test("demonstration balances stay admin-only", async () => {
  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(getDoc(doc(db, "demoBalances", "btc")));
});

test("a client cannot read another client's conversation", async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "messages", "m1"), {
      case_id: "case-2",
      client_email: "bob@example.com",
      sender_email: "bob@example.com",
      body: "Private",
    });
  });

  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(getDoc(doc(db, "messages", "m1")));
});

test("a client cannot read or write financial research records", async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "cryptoRecords", "r1"), {
      client_email: "alice@example.com",
      case_id: "case-1",
      asset: "BTC",
      quantity: 1,
    });
  });

  const db = asClient("alice@example.com", "alice-uid");
  await assertSucceeds(getDoc(doc(db, "cryptoRecords", "r1")));
  await assertFails(
    setDoc(doc(db, "cryptoRecords", "r2"), {
      client_email: "alice@example.com",
      case_id: "case-1",
      asset: "BTC",
      quantity: 999,
    }),
  );
});

test("a client cannot write into another client's profile", async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "clientProfiles", "bob-uid"), {
      user_email: "bob@example.com",
      role: "client",
      status: "active",
    });
  });

  const db = asClient("alice@example.com", "alice-uid");
  await assertFails(
    setDoc(doc(db, "clientProfiles", "bob-uid"), {
      user_email: "bob@example.com",
      role: "client",
      status: "suspended",
    }),
  );
});

test("an anonymous visitor cannot create a case or a profile", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(
    setDoc(doc(db, "cases", "forged"), { client_email: "alice@example.com", reference: "X" }),
  );
  await assertFails(
    setDoc(doc(db, "clientProfiles", "forged"), { user_email: "alice@example.com", role: "admin" }),
  );
});