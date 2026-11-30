import { Link, redirect } from "@tanstack/react-router";
import { claimsFor, assertActive, waitForAuth } from "./auth";

/**
 * Route gate for the independent app. Use on a pathless layout route with
 * `ssr: false`, because Firebase resolves the session in the browser only.
 *
 *   export const Route = createFileRoute("/_authed")({
 *     ssr: false, beforeLoad: requireSignedIn, errorComponent: AuthGateError,
 *   });
 *
 * A signed-out visitor is sent to /login with returnTo, an unverified or suspended
 * account is sent to the page that explains what to do, and the role is available
 * to children through the route context.
 */
export async function requireSignedIn({ location }) {
  const user = await waitForAuth();

  if (!user) {
    throw redirect({ to: "/login", search: { returnTo: location.href }, replace: true });
  }

  const claims = await claimsFor(user, true);

  if (claims.status === "suspended") {
    throw redirect({ to: "/login", search: { returnTo: location.href, reason: "suspended" }, replace: true });
  }

  return { user, claims, profile: null };
}

/** For admin-only pages: a client is sent back to their own dashboard. */
export async function requireAdmin(options) {
  const context = await requireSignedIn(options);
  if (context.claims.role !== "admin") throw redirect({ to: "/portal", replace: true });
  return context;
}

export function AuthGateError({ error }) {
  const message =
    error?.code === "account/suspended"
      ? "This account is suspended. Contact your account manager."
      : "We could not open this page. Please sign in again.";

  return (
    <div className="grid min-h-[60vh] place-items-center px-6">
      <div className="max-w-md text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dash-red">Access</p>
        <h1 className="mt-3 font-heading text-2xl text-navy">{message}</h1>
        <Link to="/login" className="mt-5 inline-flex text-[12px] font-medium text-dash-red hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}

export { assertActive };