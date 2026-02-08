import express from "express";
import cors from "cors";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";
import agentRoutes from "./routes/agent.js";
import vaultRoutes from "./routes/vault.js";
import ratesRoutes from "./routes/rates.js";
import positionsRoutes from "./routes/positions.js";

export function createApp() {
  const app = express();

  // Global middleware
  app.use(cors());
  app.use(express.json());
  app.use(apiLimiter);

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // API routes
  app.use("/api/v1/agents", agentRoutes);
  app.use("/api/v1/vault", vaultRoutes);
  app.use("/api/v1/rates", ratesRoutes);
  app.use("/api/v1/positions", positionsRoutes);
  app.use("/api/v1/transactions", positionsRoutes);

  // Error handling
  app.use(errorHandler);

  return app;
}
