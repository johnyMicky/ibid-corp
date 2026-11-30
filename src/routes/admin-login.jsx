import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/auth/LoginPage";

// Dedicated administrator entry point. The platform owns the credentials and
// the invitation email; after sign-in the shared /dashboard route resolves the
// account's StaffAccess grant and sends staff to /admin.
export const Route = createFileRoute("/admin-login")({
  ssr: false,
  head: () => ({ meta: [{ title: "Administrator sign in — IBID-CORP" }] }),
  component: LoginPage,
});