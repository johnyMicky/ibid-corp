import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { applicationClient } from "@/api/applicationClient";

export const Route = createFileRoute("/_authed/logout")({
  head: () => ({ meta: [{ title: "Signing out — IBID-CORP" }] }),
  component: LogoutPage,
});

function LogoutPage() {
  useEffect(() => {
    applicationClient.auth.logout(window.location.origin);
  }, []);

  return (
    <div className="grid min-h-screen place-items-center bg-navy">
      <p className="text-[12px] text-white/60">Signing out…</p>
    </div>
  );
}