import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { listSubmissions, saveSubmission } from "@/lib/submissions.server";

export const submitClientText = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    requestId: z.uuid(),
    subject: z.string().trim().min(1).max(120),
    transactionUrl: z.string().trim().max(180).optional(),
    details: z.string().trim().min(1).max(4000),
  }))
  .handler(({ data, context }) => saveSubmission(context.user, data));

export const listClientSubmissions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({
    after: z.object({
      date: z.iso.datetime(),
      id: z.string().regex(/^[a-f0-9]{64}$/),
    }).optional(),
  }))
  .handler(({ data, context }) => listSubmissions(context.user, data.after));
