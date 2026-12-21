import { HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";

const rateLimiter = new RateLimiter(components.rateLimiter, {
  vaultUploadUrl: { kind: "token bucket", rate: 30, period: HOUR, capacity: 10 },
  vaultSubmit: { kind: "token bucket", rate: 30, period: HOUR, capacity: 10 },
  feedback: { kind: "token bucket", rate: 30, period: HOUR, capacity: 10 },
  vaultReport: { kind: "token bucket", rate: 60, period: HOUR, capacity: 20 },
});

type GlobalLimit = "vaultUploadUrl" | "vaultSubmit" | "feedback" | "vaultReport";

export async function consumeGlobalLimit(ctx: MutationCtx, name: GlobalLimit, message: string) {
  const { ok } = await rateLimiter.limit(ctx, name);
  if (!ok) {
    throw new Error(message);
  }
}
