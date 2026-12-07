import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { limitRequest } from "./rate-limit.server";
import { requireUser } from "./auth-middleware";
import { adminDb } from "./firebase-admin.server.js";

export const getSession = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(({ context }) => context.user);

export const signInWithUsername = createServerFn({ method: "POST" })
  .validator(z.object({ username: z.string().trim().regex(/^[a-z0-9._-]{3,40}$/i), password: z.string().min(1).max(128) }))
  .handler(async ({ data }) => {
    const { adminAuth } = await import("./firebase-admin.server.js");
    const username = data.username.toLowerCase();
    const ip = getRequest().headers.get("x-real-ip") || getRequest().headers.get("x-vercel-forwarded-for") || "local";
    await limitRequest("login-ip", ip, 60);
    await limitRequest("login-name", username, 12);
    const { uid, email } = (await adminDb.collection("usernames").doc(username).get()).data() ?? {};
    const invalid = () => Object.assign(new Error("Invalid username or password"), { status: 401 });
    if (!uid || !email) throw invalid();
    const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
    const endpoint = emulator
      ? `http://${emulator}/identitytoolkit.googleapis.com`
      : "https://identitytoolkit.googleapis.com";
    const apiKey = process.env.FIREBASE_WEB_API_KEY || (emulator ? "emulator" : "");
    if (!apiKey) throw new Error("Sign-in service is unavailable");
    const response = await fetch(`${endpoint}/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: data.password, returnSecureToken: true }),
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) throw invalid();
    if ((await response.json()).localId !== uid) throw invalid();
    return { token: await adminAuth.createCustomToken(uid) };
  });
