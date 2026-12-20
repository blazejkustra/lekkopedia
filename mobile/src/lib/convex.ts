import { ConvexReactClient } from "convex/react";
import { anyApi } from "convex/server";
import type { api as generatedApi } from "../../../app/convex/_generated/api";

export const CONVEX_URL = process.env.EXPO_PUBLIC_CONVEX_URL ?? "https://fast-meadowlark-34.convex.cloud";

export const convex = new ConvexReactClient(CONVEX_URL, { unsavedChangesWarning: false });

// Typed view of the web app's Convex functions. Only queries are called from the app: production data is read-only here.
export const api = anyApi as unknown as typeof generatedApi;
