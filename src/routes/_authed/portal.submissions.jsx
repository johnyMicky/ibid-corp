import { createFileRoute } from "@tanstack/react-router";
import { SubmissionsForm } from "@/components/dash/SubmissionsForm";

export const Route = createFileRoute("/_authed/portal/submissions")({
  head: () => ({ meta: [{ title: "Client Submissions — IBID-CORP" }] }),
  component: SubmissionsForm,
});
