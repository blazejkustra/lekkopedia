import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.hourly("delete orphaned vault uploads", { minuteUTC: 17 }, internal.vault.deleteOrphanedUploads);

export default crons;
