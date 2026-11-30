import { limitRequest } from "./rate-limit.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertStaff, resolveActor } from "@/lib/dash-authz";

const money = (value, currency) =>
  Number(value) > 0 ? `${Number(value).toLocaleString("en-GB", { maximumFractionDigits: 2 })} ${currency}` : "";

/**
 * Writes the client-facing description of a record from the details the desk
 * has already entered: the institutions involved, the amounts, the transaction
 * period and the verification stage.
 */
export const generateRecordDescription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      asset: z.string().min(1).max(12),
      recordType: z.string().min(1).max(30),
      banks: z.string().max(300).optional(),
      exchanges: z.string().max(300).optional(),
      lostUsd: z.number().min(0).max(1e12).optional(),
      targetUsd: z.number().min(0).max(1e12).optional(),
      localCurrency: z.string().max(6).optional(),
      lostLocal: z.number().min(0).max(1e12).optional(),
      targetLocal: z.number().min(0).max(1e12).optional(),
      dateFrom: z.string().max(20).optional(),
      dateTo: z.string().max(20).optional(),
      verification: z.string().max(30).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const services = context.getServices();
    assertStaff(await resolveActor(services, context.user));

    const lost = [money(data.lostLocal, data.localCurrency), money(data.lostUsd, "USD")].filter(Boolean).join(" / ");
    const target = [money(data.targetLocal, data.localCurrency), money(data.targetUsd, "USD")]
      .filter(Boolean)
      .join(" / ");
    const period = data.dateFrom
      ? data.dateTo
        ? `from ${data.dateFrom} to ${data.dateTo}`
        : `on ${data.dateFrom}`
      : "";

    const facts = [
      `Asset: ${data.asset}`,
      `Record type: ${data.recordType}`,
      `Banks involved: ${data.banks || "none recorded"}`,
      `Exchanges or cold wallets involved: ${data.exchanges || "none recorded"}`,
      `Amount reported lost: ${lost || "not recorded"}`,
      `Target recovery amount: ${target || "not recorded"}`,
      `Transaction period: ${period || "not recorded"}`,
      `Verification stage: ${data.verification || "not recorded"}`,
    ].join("\n");

    const prompt = `You write the description field of a cryptocurrency research record for IBID-CORP, a claims research desk. The paragraph is shown to the client, so it has to be factual, neutral and professional.

Record details:
${facts}

Write 2 to 3 sentences of plain English that describe exactly this record: which cryptocurrency, which banks and exchanges were involved, the amounts reported lost and targeted, the transaction period, and how far the record has been verified.

Rules:
- Use only the facts above. Never invent institutions, amounts, dates or outcomes.
- No speculation, no promises of recovery, no advice, no legal conclusions.
- No headings, bullet points, quotation marks, emojis or em dashes.
- One paragraph, third person. Output only the paragraph, nothing else.`;

    await limitRequest("record-description", context.user.id, 15);
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("Research description provider is not configured");
    const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_completion_tokens: 350, store: false,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error("Research description provider is unavailable");
    const result = await response.json();
    const text = result.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("The provider returned no description");
    return { text };
  });