import { ConvexReactClient } from "convex/react";
import { anyApi } from "convex/server";
import type { api as generatedApi } from "../../../app/convex/_generated/api";

export const CONVEX_URL = process.env.EXPO_PUBLIC_CONVEX_URL ?? "https://fast-meadowlark-34.convex.cloud";

export const convex = new ConvexReactClient(CONVEX_URL, { unsavedChangesWarning: false });

export const api = anyApi as unknown as typeof generatedApi;
