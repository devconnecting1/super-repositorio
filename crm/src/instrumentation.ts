// Ganchos do Next.js no servidor.
import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportServerError } = await import("@/server/errors/server-error");
  await reportServerError(error, request, context);
};
