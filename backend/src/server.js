import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { startWhatsAppWorker } from "./services/whatsappNotificationService.js";

await connectDatabase();
const stopWhatsAppWorker = startWhatsAppWorker();

const server = app.listen(env.PORT, () => {
  console.log(`SmartGym API listening on port ${env.PORT}`);
});

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  stopWhatsAppWorker();
  console.log(`Received ${signal}; shutting down SmartGym API.`);
  server.close(async (error) => {
    try {
      await disconnectDatabase();
      if (error) {
        console.error("HTTP server shutdown failed.");
        process.exitCode = 1;
      }
    } finally {
      process.exit();
    }
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
