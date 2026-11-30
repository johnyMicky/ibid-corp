import { GoogleAuthProvider, signInWithCustomToken, signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { clientAuth } from "@/lib/firebase-client";
import { signInWithUsername } from "@/lib/session-fns";

export async function loginWithMfa(identifier, password) {
  const auth = clientAuth();
  const login = identifier.trim();
  if (login.includes("@")) return signInWithEmailAndPassword(auth, login, password);
  const { token } = await signInWithUsername({ data: { username: login, password } });
  return signInWithCustomToken(auth, token);
}

export async function loginWithGoogle(returnTo) {
  await signInWithPopup(clientAuth(), new GoogleAuthProvider());
  window.location.assign(returnTo);
}
