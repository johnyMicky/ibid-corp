import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { limitRequest } from "./rate-limit.server";
import { entities } from "./firebase-data.server";

const short = z.string().trim().max(100);

export const submitEnquiry = createServerFn({ method: "POST" })
  .validator(z.object({
    full_name: z.string().trim().min(1).max(120), email: z.string().trim().email().max(254),
    phone: z.string().regex(/^(\+[1-9]\d{3,14})?$/), country: short, language: short,
    area: short, amount_lost: short, best_time: short,
    message: z.string().trim().min(1).max(6000), consent: z.literal(true),
  }))
  .handler(async ({ data }) => {
    const ip = getRequest().headers.get("x-vercel-forwarded-for") || "local";
    await limitRequest("enquiry", ip, 10);
    const reference = `NR-${new Date().getUTCFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    await entities.Enquiry.create({
      ...data,
      reference,
      status: "new",
      is_demo: process.env.VERCEL_ENV !== "production",
    });
    return { reference };
  });
