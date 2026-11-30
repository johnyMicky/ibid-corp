import { createFileRoute, redirect } from "@tanstack/react-router";

// Case agents work in the staff dashboard, scoped to the cases assigned to them.
export const Route = createFileRoute("/_authed/agent")({
  beforeLoad: () => {
    throw redirect({ to: "/admin" });
  },
  component: () => null,
});