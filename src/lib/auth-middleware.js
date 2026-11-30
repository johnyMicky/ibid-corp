import { currentIdentity } from "@/lib/firebase-client";
import { servicesFor } from "@/lib/firebase-data.server";
import { createMiddleware } from "@tanstack/react-start";
import { getRequest, setResponseStatus } from "@tanstack/react-start/server";

const withServices = (next, request = getRequest()) => {
  let client;
  return next({ context: { getServices: () => (client ??= servicesFor(request)) } });
};

// The browser attaches its Firebase ID token to server function requests.
export const authMiddleware = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const token = await (await currentIdentity())?.getIdToken();
    return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
  })
  .server(({ next }) => withServices(next));

export const requestMiddleware = createMiddleware({ type: "request" }).server(({ next, request }) =>
  withServices(next, request),
);

// Only an auth rejection means "not signed in"; outages and rate limits propagate as themselves.
const currentUser = (context) =>
  context
    .getServices()
    .auth.me()
    .catch((error) => {
      if (error?.status === 401 || error?.status === 403) return null;
      throw error;
    });

// Neither middleware authenticates anyone. Add this to a server function that
// needs a signed-in caller; it rejects anonymous callers and sets `context.user`:
//   createServerFn().middleware([requireUser]).handler(({ context }) => context.user.id)
export const requireUser = createMiddleware({ type: "function" }).server(async ({ next, context }) => {
  const user = await currentUser(context);
  if (!user) {
    setResponseStatus(401);
    throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  }
  return next({ context: { user } });
});

export const requireUserRoute = createMiddleware({ type: "request" }).server(async ({ next, context }) => {
  const user = await currentUser(context);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return next({ context: { user } });
});
