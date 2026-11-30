import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { getMetadata, ref, uploadBytes } from "firebase/storage";

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-ibid-corp", storage: { rules: await readFile("storage.rules", "utf8") } });
});
after(async () => env?.cleanup());

test("private uploads are scoped to UID, immutable and unavailable for direct downloads", async () => {
  const storage = env.authenticatedContext("alice").storage();
  const userFile = ref(storage, `private/alice/${randomUUID()}`);
  const otherFile = ref(storage, `private/bob/${randomUUID()}`);
  const dangerousFile = ref(storage, `private/alice/${randomUUID()}`);
  const data = new TextEncoder().encode("test");
  await assertSucceeds(uploadBytes(userFile, data, { contentType: "text/plain" }));
  await assertFails(uploadBytes(userFile, data, { contentType: "text/plain" }));
  await assertFails(uploadBytes(otherFile, data, { contentType: "text/plain" }));
  await assertFails(uploadBytes(dangerousFile, data, { contentType: "text/html" }));
  await assertFails(getMetadata(userFile));
});
