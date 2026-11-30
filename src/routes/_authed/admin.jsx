import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/dash/DashboardLayout";

export const Route = createFileRoute("/_authed/admin")({
  component: () => <DashboardLayout variant="staff" />,
});