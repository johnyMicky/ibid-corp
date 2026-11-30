import { adminStorage } from "./firebase-admin.server.js";

export const PRIVATE_FILE = /^private\/([A-Za-z0-9_-]{1,128})\/[a-f0-9-]{36}$/;

export async function verifyUpload(uid, path) {
  if (PRIVATE_FILE.exec(path)?.[1] !== uid) {
    throw Object.assign(new Error("Invalid file reference"), { status: 400 });
  }
  const [exists] = await adminStorage.bucket().file(path).exists();
  if (!exists) throw Object.assign(new Error("File upload has not completed"), { status: 400 });
}
