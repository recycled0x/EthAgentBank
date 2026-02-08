import { Router } from "express";
import { apiKeyAuth, type AuthRequest } from "../middleware/auth.js";
import { validate } from "../middleware/validator.js";
import { VaultOperationSchema } from "../types/index.js";
import * as vaultService from "../services/vault.js";

const router = Router();

router.post("/deposit", apiKeyAuth, validate(VaultOperationSchema), async (req: AuthRequest, res, next) => {
  try {
    const tx = await vaultService.deposit(req.agentId!, req.agentIdHash!, req.body.token, req.body.amount);
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
});

router.post("/withdraw", apiKeyAuth, validate(VaultOperationSchema), async (req: AuthRequest, res, next) => {
  try {
    const tx = await vaultService.withdraw(req.agentId!, req.agentIdHash!, req.body.token, req.body.amount);
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
});

router.post("/borrow", apiKeyAuth, validate(VaultOperationSchema), async (req: AuthRequest, res, next) => {
  try {
    const tx = await vaultService.borrow(req.agentId!, req.agentIdHash!, req.body.token, req.body.amount);
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
});

router.post("/repay", apiKeyAuth, validate(VaultOperationSchema), async (req: AuthRequest, res, next) => {
  try {
    const tx = await vaultService.repay(req.agentId!, req.agentIdHash!, req.body.token, req.body.amount);
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
});

export default router;
