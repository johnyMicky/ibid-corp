import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "./auth-middleware";
import { canSeeCase, resolveActor } from "./dash-authz";
import { PRIVATE_FILE } from "./files.server";
import { adminStorage } from "./firebase-admin.server.js";
import { limitRequest } from "./rate-limit.server";

export const authorizeDownload = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ file_uri: z.string().max(180) }))
  .handler(async ({ data, context }) => {
    const { file_uri } = data;
    const owner = PRIVATE_FILE.exec(file_uri)?.[1];
    const missing = () => Object.assign(new Error("File not found"), { status: 404 });
    if (!owner) throw missing();
    await limitRequest("download", context.user.id, 120);
    const services = context.getServices();
    const actor = await resolveActor(services, context.user);
    const { entities } = services.data;
    if (owner !== actor.user.id) {
      const [documents, messages, evidence, bankDocuments, bankFunds, profiles] = await Promise.all([
        entities.DocumentRecord.filter({ file_uri }), entities.Message.filter({ attachment_uri: file_uri }),
        entities.CryptoRecord.filter({ evidence_uri: file_uri }),
        actor.isAdmin ? entities.BankAccountRequest.filter({ document_uri: file_uri }) : [],
        actor.isAdmin ? entities.BankAccountRequest.filter({ funds_uri: file_uri }) : [],
        actor.isAdmin ? entities.ClientProfile.filter({}) : [],
      ]);
      const caseIds = new Set([...documents, ...messages, ...evidence].map((item) => item.case_id).filter(Boolean));
      const cases = await Promise.all([...caseIds].map((id) => entities.Case.get(id)));
      const linkedEvidence = profiles.some((profile) =>
        profile.client_status_history?.some((entry) => entry.evidence_uri === file_uri));
      if (!cases.some((item) => canSeeCase(actor, item)) && !bankDocuments.length && !bankFunds.length && !linkedEvidence) throw missing();
    }
    const [signed_url] = await adminStorage.bucket().file(file_uri).getSignedUrl({
      action: "read", expires: Date.now() + 60_000, responseDisposition: "attachment",
    });
    return { signed_url };
  });
