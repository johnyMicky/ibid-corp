import { createFileRoute, redirect } from "@tanstack/react-router";
import { ensureClientProfile } from "@/lib/clientProfile";

// One entry point for every signed-in role: resolves the account's role and sends
// the visitor to the dashboard they are authorized for.
export const Route = createFileRoute("/_authed/dashboard")({
  beforeLoad: async ({ context }) => {
    const user = context.user;
    if (user?.role === "admin") throw redirect({ to: "/admin" });

    let profile = null;
    try {
      profile = await ensureClientProfile(user);
    } catch {
      profile = null;
    }

    if (["agent", "admin", "super_admin"].includes(profile?.role)) throw redirect({ to: "/admin" });
    throw redirect({ to: "/portal" });
  },
  component: () => null,
});