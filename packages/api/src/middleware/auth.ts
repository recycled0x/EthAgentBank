import { Request, Response, NextFunction } from "express";
import { findAgentByApiKey } from "../services/db.js";
import { config } from "../config/index.js";

export interface AuthRequest extends Request {
  agentId?: string;
  agentIdHash?: string;
}

export function apiKeyAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const apiKey = req.headers["x-api-key"] as string;
  if (!apiKey) {
    res.status(401).json({ success: false, error: "Missing API key" });
    return;
  }

  const agent = findAgentByApiKey(apiKey);
  if (!agent) {
    res.status(401).json({ success: false, error: "Invalid API key" });
    return;
  }

  req.agentId = agent.agent_id;
  req.agentIdHash = agent.agent_id_hash;
  next();
}

export function adminAuth(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers["x-api-key"] as string;
  if (!apiKey || apiKey !== config.adminApiKey) {
    res.status(403).json({ success: false, error: "Admin access required" });
    return;
  }
  next();
}
