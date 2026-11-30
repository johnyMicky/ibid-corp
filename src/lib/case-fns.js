import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  canManageCase,
  pushNotification,
  resolveActor,
  writeAudit,
} from "@/lib/dash-authz";

const actorFor = async (context) => {
  const services = context.getServices();
  return { db: services.data, actor: await resolveActor(services, context.user) };
};

async function managedCase(db, actor, id) {
  const record = await db.entities.Case.get(id).catch(() => null);
  if (!record || !canManageCase(actor, record)) {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }
  return record;
}

const VERIFIED = ["verified", "confirmed_recovery"];

export const saveFinding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      case_id: z.string(),
      title: z.string().min(2),
      category: z.enum(["client_reported", "documented", "verified", "confirmed_recovery"]),
      summary: z.string().optional(),
      amount: z.number().optional(),
      currency: z.string().optional(),
      evidence_document_ids: z.array(z.string()).optional(),
      evidence_note: z.string().optional(),
      client_visible: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await managedCase(db, actor, data.case_id);
    // An update may only touch a record that already belongs to this case: the
    // id alone must never let a caller reparent another case's finding.
    if (data.id) {
      const existing = await db.entities.ResearchFinding.get(data.id).catch(() => null);
      if (!existing || existing.case_id !== record.id) {
        throw Object.assign(new Error("Forbidden"), { status: 403 });
      }
    }
    const evidence = data.evidence_document_ids || [];
    if (VERIFIED.includes(data.category) && evidence.length === 0) {
      throw Object.assign(new Error("Evidence required before a finding can be verified"), { status: 400 });
    }

    const payload = {
      case_id: record.id,
      case_reference: record.reference,
      client_email: record.client_email,
      title: data.title,
      category: data.category,
      summary: data.summary || "",
      amount: data.amount ?? 0,
      currency: data.currency || "EUR",
      evidence_document_ids: evidence,
      evidence_note: data.evidence_note || "",
      verified_by: VERIFIED.includes(data.category) ? actor.name : "",
      verified_date: VERIFIED.includes(data.category) ? new Date().toISOString().slice(0, 10) : "",
      client_visible: data.client_visible !== false,
      is_demo: !!record.is_demo,
    };

    const saved = data.id
      ? await db.entities.ResearchFinding.update(data.id, payload)
      : await db.entities.ResearchFinding.create(payload);

    await writeAudit(db, actor, {
      action: "finding.saved",
      entity_type: "ResearchFinding",
      entity_id: saved.id,
      detail: `${data.title} recorded as ${data.category}`,
      case_id: record.id,
      client_email: record.client_email,
      client_visible: data.client_visible !== false,
      is_demo: record.is_demo,
    });

    if (data.client_visible !== false) {
      await pushNotification(db, record.client_email, {
        title: `New finding on ${record.reference}`,
        body: data.title,
        type: "case_update",
        link: `/portal/cases/${record.id}`,
        is_demo: record.is_demo,
      });
    }
    return saved;
  });

export const saveTransaction = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      case_id: z.string(),
      reference: z.string().min(1),
      counterparty: z.string().optional(),
      direction: z.enum(["outgoing", "incoming"]).optional(),
      currency: z.string().optional(),
      reported_amount: z.number().optional(),
      documented_amount: z.number().optional(),
      verified_amount: z.number().optional(),
      confirmed_recovery_amount: z.number().optional(),
      verification_status: z.enum(["client_reported", "documented", "verified", "confirmed_recovery"]),
      evidence_document_ids: z.array(z.string()).optional(),
      evidence_note: z.string().optional(),
      transaction_date: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const record = await managedCase(db, actor, data.case_id);
    if (data.id) {
      const existing = await db.entities.TransactionRecord.get(data.id).catch(() => null);
      if (!existing || existing.case_id !== record.id) {
        throw Object.assign(new Error("Forbidden"), { status: 403 });
      }
    }
    const evidence = data.evidence_document_ids || [];
    if (VERIFIED.includes(data.verification_status) && evidence.length === 0) {
      throw Object.assign(new Error("Evidence required before an amount can be verified"), { status: 400 });
    }

    const payload = {
      case_id: record.id,
      case_reference: record.reference,
      client_email: record.client_email,
      reference: data.reference,
      counterparty: data.counterparty || "",
      direction: data.direction || "outgoing",
      currency: data.currency || "EUR",
      reported_amount: data.reported_amount ?? 0,
      documented_amount: data.documented_amount ?? 0,
      verified_amount: data.verified_amount ?? 0,
      confirmed_recovery_amount: data.confirmed_recovery_amount ?? 0,
      verification_status: data.verification_status,
      evidence_document_ids: evidence,
      evidence_note: data.evidence_note || "",
      verified_by: VERIFIED.includes(data.verification_status) ? actor.name : "",
      verified_date: VERIFIED.includes(data.verification_status)
        ? new Date().toISOString().slice(0, 10)
        : "",
      transaction_date: data.transaction_date || "",
      is_demo: !!record.is_demo,
    };

    const saved = data.id
      ? await db.entities.TransactionRecord.update(data.id, payload)
      : await db.entities.TransactionRecord.create(payload);

    await writeAudit(db, actor, {
      action: "transaction.saved",
      entity_type: "TransactionRecord",
      entity_id: saved.id,
      detail: `${data.reference} set to ${data.verification_status}`,
      case_id: record.id,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });
    return saved;
  });

export const updateDocumentReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      review_status: z.enum(["uploaded", "in_review", "accepted", "rejected"]),
      reviewer_note: z.string().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { db, actor } = await actorFor(context);
    const document = await db.entities.DocumentRecord.get(data.id).catch(() => null);
    if (!document) throw Object.assign(new Error("Not found"), { status: 404 });
    const record = await managedCase(db, actor, document.case_id);

    const saved = await db.entities.DocumentRecord.update(data.id, {
      review_status: data.review_status,
      reviewer_note: data.reviewer_note ?? document.reviewer_note ?? "",
    });

    await writeAudit(db, actor, {
      action: "document.reviewed",
      entity_type: "DocumentRecord",
      entity_id: data.id,
      detail: `${document.name} marked ${data.review_status}`,
      case_id: record.id,
      client_email: record.client_email,
      is_demo: record.is_demo,
    });
    await pushNotification(db, record.client_email, {
      title: `Document reviewed on ${record.reference}`,
      body: `${document.name}: ${data.review_status.replace(/_/g, " ")}`,
      type: "document",
      link: `/portal/cases/${record.id}`,
      is_demo: record.is_demo,
    });
    return saved;
  });