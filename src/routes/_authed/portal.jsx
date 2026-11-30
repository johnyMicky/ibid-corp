import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/dash/DashboardLayout";

export const Route = createFileRoute("/_authed/portal")({
  component: () => <DashboardLayout variant="client" />,
});