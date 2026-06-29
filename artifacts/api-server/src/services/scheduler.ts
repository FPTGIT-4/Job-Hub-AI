import { runImport } from "./importer.js";
import { logger } from "../lib/logger.js";

const IMPORT_INTERVAL_MS = 2 * 60 * 60 * 1000; // 2 hours

export function startScheduler(): void {
  logger.info("Job import scheduler started — running every 2 hours");

  // Run immediately on startup (after a short delay to let DB stabilize)
  setTimeout(async () => {
    logger.info("Running initial job import...");
    try {
      await runImport();
    } catch (err) {
      logger.error({ err }, "Initial import failed");
    }
  }, 10000); // 10 seconds after boot

  // Then run every 2 hours
  setInterval(async () => {
    logger.info("Running scheduled job import...");
    try {
      await runImport();
    } catch (err) {
      logger.error({ err }, "Scheduled import failed");
    }
  }, IMPORT_INTERVAL_MS);
}
