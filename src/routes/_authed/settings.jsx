import { createFileRoute, redirect } from "@tanstack/react-router";

// Kept so older links keep working: the dashboard dispatcher sends each role
// to the right place.
export const Route = createFileRoute("/_authed/settings")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  component: () => null,
});