import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { assertFails, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { deleteApp } from "firebase/app";
import { provisionAccount } from "../../lib/provision-account.server.js";
import { entities, servicesFor } from "../../lib/firebase-data.server.js";
import { listSubmissions, saveSubmission } from "../../lib/submissions.server.js";
import { resolveActor, canSeeCase } from "../../lib/dash-authz.js";

const projectId = "demo-ibid-corp";
let rules;
before(async () => {
  rules = await initializeTestEnvironment({ projectId, firestore: { rules: await readFile("firestore.rules", "utf8") } });
});
after(async () => rules?.cleanup());

test("end users cannot bypass the server or write a staff grant", async () => {
  const testDb = rules.authenticatedContext("alice", { role: "super_admin" }).firestore();
  await assertFails(getDoc(doc(testDb, "cases", "someone-else")));
  await assertFails(getDoc(doc(testDb, "clientSubmissions", "someone-else")));
  await assertFails(setDoc(doc(testDb, "clientSubmissions", "forged"), { client_email: "someone-else" }));
  await assertFails(setDoc(doc(testDb, "staffAccess", "alice"), { role: "super_admin" }));
  await assertFails(getDoc(doc(rules.unauthenticatedContext().firestore(), "usernames", "alice")));
});

test("provisioning binds Firebase UID and enforces each role and case ownership", async () => {
  const suffix = randomUUID().slice(0, 8);
  const agentsCase = { agent_email: `agent-${suffix}@test.example`, client_email: `client-${suffix}@test.example` };
  const apps = [];
  const payload = { requestId: randomUUID(), subject: "Case update", details: "I located the requested documents." };
  let submission;
  try {
    for (const role of ["client", "agent", "admin", "super_admin"]) {
      const username = `${role}-${suffix}`;
      const email = `${username}@test.example`;
      const password = randomUUID();
      const account = await provisionAccount({ username, email, password, role, full_name: role, status: "active" }, "test");
      await assert.rejects(provisionAccount({ username, email: `other-${email}`, password, role, full_name: role, status: "active" }, "test"), /username/i);
      const app = initializeApp({ apiKey: "emulator", projectId }, username);
      apps.push(app);
      const auth = getAuth(app);
      connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      const bearer = new Headers({ Authorization: `Bearer ${await user.getIdToken()}` });
      const service = servicesFor(new Request("http://localhost", { headers: bearer }));
      const session = await service.auth.me();
      const actor = await resolveActor(service, session);
      assert.equal(actor.role, role);
      assert.equal(canSeeCase(actor, agentsCase), true);
      const unrelated = { agent_email: "other-agent@test.example", client_email: "other@test.example" };
      assert.equal(canSeeCase(actor, unrelated), role === "admin" || role === "super_admin");
      if (role === "client") {
        const saves = await Promise.all([saveSubmission(session, payload), saveSubmission(session, payload)]);
        assert.deepEqual(saves[0], saves[1]);
        submission = saves[0];
        await assert.rejects(listSubmissions(session), /administrator/i);
      } else {
        await assert.rejects(saveSubmission(session, payload), /client account/i);
        if (role === "agent") {
          await assert.rejects(listSubmissions(session), /administrator/i);
        } else {
          const { items } = await listSubmissions(session);
          const saved = items.find((item) => item.id === submission.id);
          assert.equal(saved.client_email, agentsCase.client_email);
          assert.equal(saved.client_name, "client");
          assert.equal(saved.subject, payload.subject);
          assert.equal(saved.details, payload.details);
          assert.ok(Number.isFinite(Date.parse(saved.created_date)));
        }
      }
      await entities.ClientProfile.update(account.id, { status: "suspended" });
      await assert.rejects(servicesFor(new Request("http://localhost", { headers: bearer })).auth.me(), /suspended/i);
    }
  } finally {
    await Promise.all(apps.map(deleteApp));
  }
});

test("bulk message acknowledgement retains existing readers", async () => {
  const case_id = randomUUID();
  const msg = await entities.Message.create({ case_id, read_by: ["alice"] });
  await entities.Message.updateMany({ case_id, read_by: { $nin: ["bob"] } }, { $push: { read_by: "bob" } });
  assert.deepEqual((await entities.Message.get(msg.id)).read_by, ["alice", "bob"]);
  assert.equal((await entities.Message.filter({ id: msg.id }, { limit: 1 })).items[0].id, msg.id);
});
