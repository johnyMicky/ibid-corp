import { createCsrfMiddleware, createStart } from "@tanstack/react-start";
import { authMiddleware, requestMiddleware } from "@/lib/auth-middleware";

const csrfMiddleware = createCsrfMiddleware({
  filter: ({ handlerType }) => handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware, requestMiddleware],
  functionMiddleware: [authMiddleware],
}));
