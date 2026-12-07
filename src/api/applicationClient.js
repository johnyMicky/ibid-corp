import { getStorage, connectStorageEmulator, ref, uploadBytes } from "firebase/storage";
import { authorizeDownload } from "@/lib/files-fns";
import { confirmPasswordReset, sendPasswordResetEmail, signOut, updateProfile } from "firebase/auth";
import { clientAuth, currentIdentity } from "@/lib/firebase-client";
import { getSession } from "@/lib/session-fns";

let storage;
function uploadStorage() {
  if (!storage) {
    storage = getStorage(clientAuth().app);
    const port = import.meta.env.VITE_FIREBASE_STORAGE_EMULATOR_PORT;
    if (port && import.meta.env.DEV) connectStorageEmulator(storage, "127.0.0.1", Number(port));
  }
  return storage;
}

export const applicationClient = {
  integrations: {
    Core: {
      async UploadPrivateFile({ file }) {
        const identity = await currentIdentity();
        if (!identity) throw new Error("Sign in to upload a file");
        await getSession();
        const path = `private/${identity.uid}/${crypto.randomUUID()}`;
        await uploadBytes(ref(uploadStorage(), path), file, {
          contentType: file.type || "application/octet-stream",
          contentDisposition: "attachment",
          customMetadata: {},
        });
        return { file_uri: path };
      },
      CreateFileSignedUrl({ file_uri }) {
        return authorizeDownload({ data: { file_uri } });
      },
    },
  },
  auth: {
    me: getSession,
    async logout(redirect) {
      await signOut(clientAuth());
      if (redirect) window.location.assign(redirect);
    },
    redirectToLogin(returnTo) {
      window.location.assign(`/login?${new URLSearchParams({ returnTo })}`);
    },
    async updateMe({ full_name }) {
      await updateProfile(await currentIdentity(), { displayName: full_name });
    },
    resetPasswordRequest(email) {
      return sendPasswordResetEmail(clientAuth(), email);
    },
    resetPassword({ resetToken, newPassword }) {
      return confirmPasswordReset(clientAuth(), resetToken, newPassword);
    },
  },
};
