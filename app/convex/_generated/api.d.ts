/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as crons from "../crons.js";
import type * as episodes from "../episodes.js";
import type * as faq from "../faq.js";
import type * as feedback from "../feedback.js";
import type * as importer from "../importer.js";
import type * as lore from "../lore.js";
import type * as migrations from "../migrations.js";
import type * as people from "../people.js";
import type * as phrases from "../phrases.js";
import type * as quotes from "../quotes.js";
import type * as rateLimits from "../rateLimits.js";
import type * as schedule from "../schedule.js";
import type * as search from "../search.js";
import type * as text from "../text.js";
import type * as timeline from "../timeline.js";
import type * as vault from "../vault.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  crons: typeof crons;
  episodes: typeof episodes;
  faq: typeof faq;
  feedback: typeof feedback;
  importer: typeof importer;
  lore: typeof lore;
  migrations: typeof migrations;
  people: typeof people;
  phrases: typeof phrases;
  quotes: typeof quotes;
  rateLimits: typeof rateLimits;
  schedule: typeof schedule;
  search: typeof search;
  text: typeof text;
  timeline: typeof timeline;
  vault: typeof vault;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
