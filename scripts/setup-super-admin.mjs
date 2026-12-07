import { createInterface, emitKeypressEvents } from "node:readline";
import { stdin, stdout } from "node:process";
import { provisionAccount } from "../src/lib/provision-account.server.js";
import { z } from "zod";

function hiddenInput(label) {
  return new Promise((resolve, reject) => {
    let password = "";
    function onKey(text, key) {
      if (key?.ctrl && key.name === "c") {
        cleanup();
        reject(new Error("Cancelled"));
      } else if (key?.name === "return" || key?.name === "enter") {
        cleanup();
        resolve(password);
      } else if (key?.name === "backspace") {
        password = password.slice(0, -1);
      } else if (text && !key?.ctrl && !key?.meta && Array.from(text).every((char) => char >= " " && char.codePointAt(0) !== 127)) {
        password += text;
      }
    }
    function cleanup() {
      stdin.setRawMode(false);
      stdin.off("keypress", onKey);
      stdin.pause();
      stdout.write("\n");
    }
    stdout.write(label);
    emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("keypress", onKey);
  });
}

try {
  if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal");
  if (!process.env.FIREBASE_PROJECT_ID) throw new Error("Set FIREBASE_PROJECT_ID first");
  const input = createInterface({ input: stdin, output: stdout });
  const ask = (question) => new Promise((resolve) => input.question(question, resolve));
  const project = await ask(`Type the Firebase project ID (${process.env.FIREBASE_PROJECT_ID}): `);
  if (project !== process.env.FIREBASE_PROJECT_ID) {
    input.close();
    throw new Error("Project ID did not match");
  }
  const full_name = await ask("Full name: ");
  const username = await ask("Username: ");
  const email = await ask("Email: ");
  input.close();
  const password = await hiddenInput("Password (12–128 characters, hidden): ");
  const confirm = await hiddenInput("Confirm password (hidden): ");
  if (password !== confirm) throw new Error("Passwords did not match");
  const data = z.object({
    full_name: z.string().trim().min(1).max(120),
    username: z.string().trim().regex(/^[a-z0-9._-]{3,40}$/i, "Username must contain 3–40 letters, digits, dots, dashes or underscores"),
    email: z.string().trim().email(),
    password: z.string().min(12).max(128),
  }).safeParse({ full_name, username, email, password });
  if (!data.success) throw new Error(data.error.issues.map((issue) => issue.message).join("\n"));
  await provisionAccount({ ...data.data, role: "super_admin", status: "active" }, "bootstrap", { firstAdministrator: true });
  stdout.write("Super Administrator created. Sign in at /admin-login.\n");
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
