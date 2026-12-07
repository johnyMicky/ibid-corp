import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const RequestInput = z.object({
  case_id: z.string().min(1).max(64),
  mode: z.enum(["urgent", "scheduled"]),
  when: z.string().max(40).optional().nullable(),
});

const LONDON = "Europe/London";

/** A readable label for the moment the client asked to be called, in the desk's own time zone. */
function callLabel(when) {
  const date = new Date(when);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: LONDON,
  });
}

/** A client asks their agent for a call: either as soon as possible, or on a chosen day and time. */
export const requestAgentCall = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(RequestInput)
  .handler(async ({ data, context }) => {
    const service = context.getServices().data;
    const record = await service.entities.Case.get(data.case_id);

    if (!record) throw Object.assign(new Error("Case not found"), { status: 404 });
    const caller = context.user;
    const isStaff = ["admin", "super_admin"].includes(caller.role);
    if (!isStaff && record.client_email !== caller.email) {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }

    const agentEmail = record.agent_email || "";
    if (!agentEmail) {
      throw Object.assign(new Error("No agent assigned"), { status: 400, code: "NO_AGENT" });
    }

    const scheduled = data.mode === "scheduled";
    const label = scheduled ? callLabel(data.when) : "";
    if (scheduled && !label) {
      throw Object.assign(new Error("A day and time are required"), { status: 400, code: "NO_TIME" });
    }

    const profile = await service.entities.ClientProfile
      .filter({ user_email: record.client_email }, { limit: 1 })
      .then((page) => page.items[0] || null)
      .catch(() => null);
    const clientName = record.client_name || profile?.full_name || record.client_email;
    const phone = profile?.phone || "";

    await service.entities.Notification.create({
      user_email: agentEmail,
      title: scheduled
        ? `Call requested · ${record.reference}`
        : `Urgent call requested · ${record.reference}`,
      body: scheduled
        ? `${clientName} asked for a call on ${label} (London time)${phone ? ` · ${phone}` : ""}.`
        : `${clientName} needs a call as soon as possible${phone ? ` · ${phone}` : ""}.`,
      type: "message",
      link: `/admin/cases/${record.id}`,
      is_demo: Boolean(record.is_demo),
    });

    await service.entities.AuditLog.create({
      actor_email: caller.email,
      actor_role: caller.role || "user",
      action: scheduled ? "case.call_requested" : "case.call_requested_urgent",
      entity_type: "Case",
      entity_id: record.id,
      case_id: record.id,
      client_email: record.client_email,
      detail: scheduled
        ? `Call requested for ${label} (London time)`
        : "Urgent call requested",
      is_demo: Boolean(record.is_demo),
    });

    return { when: label };
  });