import { ConvexError } from "convex/values";

const SERVER_MESSAGE = /Uncaught Error: (.*?)(\n|$)/;

export function convexErrorMessage(error: unknown, fallback = "Nie udało się wysłać. Spróbuj za chwilę.") {
  if (error instanceof ConvexError && typeof error.data === "string") {
    return error.data;
  }
  const message = error instanceof Error ? error.message : "";
  return message.match(SERVER_MESSAGE)?.[1] ?? fallback;
}
