import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/dashboard")({
  beforeLoad: ({ context }) => {
    const staff = ["agent", "admin", "super_admin"].includes(context.user.role);
    throw redirect({ to: staff ? "/admin" : "/portal" });
  },
  component: () => null,
});
