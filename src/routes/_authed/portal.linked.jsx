import { createFileRoute } from "@tanstack/react-router";
import { LinkedAccountsPage } from "@/components/dash/links/LinkedAccountsPage";

export const Route = createFileRoute("/_authed/portal/linked")({
  head: () => ({ meta: [{ title: "Linked accounts — IBID-CORP" }] }),
  component: LinkedAccountsRoute,
});

function LinkedAccountsRoute() {
  return <LinkedAccountsPage />;
}