import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { initDb } from "./services/db.js";
import fs from "fs";
import path from "path";

// Ensure data directory exists
const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
initDb();

// Start server
const app = createApp();
app.listen(config.port, config.host, () => {
  console.log(`EthAgentBank API running at http://${config.host}:${config.port}`);
  console.log(`Health check: http://${config.host}:${config.port}/health`);
});
