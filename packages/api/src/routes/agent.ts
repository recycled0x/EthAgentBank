import { Router } from "express";
import { apiKeyAuth, adminAuth, type AuthRequest } from "../middleware/auth.js";
import { validate } from "../middleware/validator.js";
import { RegisterAgentSchema } from "../types/index.js";
import * as agentService from "../services/agent.js";

const router = Router();

// POST /api/v1/agents/register — Admin only
router.post("/register", adminAuth, validate(RegisterAgentSchema), async (req, res, next) => {
  try {
    const agent = await agentService.registerAgent(req.body);
    res.status(201).json({ success: true, data: agent });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/agents — Admin only, list all agents
router.get("/", adminAuth, (_req, res) => {
  const agents = agentService.listAgents();
  res.json({ success: true, data: agents });
});

// GET /api/v1/agents/:agentId — API key auth
router.get("/:agentId", apiKeyAuth, (req: AuthRequest, res) => {
  const agent = agentService.getAgent(req.params.agentId as string);
  if (!agent) {
    res.status(404).json({ success: false, error: "Agent not found" });
    return;
  }
  // Only allow agents to see their own data
  if (req.agentId !== agent.agentId) {
    res.status(403).json({ success: false, error: "Forbidden" });
    return;
  }
  // Don't expose the API key in responses
  const { apiKey: _, ...safeAgent } = agent;
  res.json({ success: true, data: safeAgent });
});

export default router;
