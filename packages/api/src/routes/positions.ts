import { Router } from "express";
import { apiKeyAuth, type AuthRequest } from "../middleware/auth.js";
import * as positionsService from "../services/positions.js";
import * as vaultService from "../services/vault.js";

const router = Router();

// GET /api/v1/positions — Agent's positions per token
router.get("/", apiKeyAuth, async (req: AuthRequest, res, next) => {
  try {
    const positions = await positionsService.getPositions(req.agentIdHash!);
    res.json({ success: true, data: positions });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/transactions — Transaction history
router.get("/transactions", apiKeyAuth, (req: AuthRequest, res) => {
  const transactions = vaultService.getTransactions(req.agentId);
  res.json({ success: true, data: transactions });
});

export default router;
