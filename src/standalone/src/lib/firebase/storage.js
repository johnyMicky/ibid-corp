import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "./client";

/**
 * Firebase Storage helpers.
 *
 * Client documents are private: they live under clients/{uid}/… and are readable
 * only by that owner and by staff (see storage.rules). Site media lives under
 * public/… and is world-readable by design.
 */

const safeName = (name) =>
  String(name || "file")
    .replace(/[^\w.\- ]+/g, "_")
    .slice(-120);

export function pathFor({ uid, caseId, folder, fileName }) {
  const stamp = Date.now();
  if (caseId) return `cases/${caseId}/${folder}/${stamp}-${safeName(fileName)}`;
  return `clients/${uid}/${folder}/${stamp}-${safeName(fileName)}`;
}

/**
 * Uploads a client document (stored privately) and returns the storage path.
 * Store the path on the record; never store the download URL, which can be revoked.
 */
export function uploadPrivateFile({ file, uid, caseId, folder = "documents", onProgress }) {
  const path = pathFor({ uid, caseId, folder, fileName: file.name });
  const task = uploadBytesResumable(ref(storage, path), file, { contentType: file.type });

  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (snapshot) => {
        if (onProgress) onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
      },
      reject,
      async () => resolve({ storagePath: path, url: await getDownloadURL(task.snapshot.ref) }),
    );
  });
}

/** Public site media (logo, hero, photography). Anyone with the link can open it. */
export async function uploadPublicFile({ file, folder = "site" }) {
  const path = `public/${folder}/${Date.now()}-${safeName(file.name)}`;
  const task = await uploadBytesResumable(ref(storage, path), file, { contentType: file.type });
  return { storagePath: path, url: await getDownloadURL(task.snapshot.ref) };
}

/** Resolves a stored path to a download URL at render time. */
export async function urlForPath(path) {
  if (!path) return null;
  return getDownloadURL(ref(storage, path));
}

export async function removeFile(path) {
  if (!path) return;
  await deleteObject(ref(storage, path)).catch(() => {});
}