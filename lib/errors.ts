import { ConvexError } from "convex/values";

/** Server functions throw ConvexError(message) for anything a customer/admin should read. */
export function errMsg(err: unknown, fallback = "Something went wrong. Please try again.") {
  if (err instanceof ConvexError) return typeof err.data === "string" ? err.data : fallback;
  return fallback;
}
