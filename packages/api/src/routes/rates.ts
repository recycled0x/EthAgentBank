import { Router } from "express";
import { TokenSymbol } from "../types/index.js";
import * as ratesService from "../services/rates.js";

const router = Router();

// GET /api/v1/rates — All rates across all protocols (public)
router.get("/", async (_req, res, next) => {
  try {
    const rates = await ratesService.getAllTokenRates();
    res.json({ success: true, data: rates });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/rates/:token — Rates for specific token (public)
router.get("/:token", async (req, res, next) => {
  try {
    const token = req.params.token.toUpperCase();
    const parsed = TokenSymbol.safeParse(token);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: `Invalid token. Use: ETH, USDC, USDT` });
      return;
    }

    const rates = await ratesService.getRatesForToken(parsed.data);
    res.json({ success: true, data: rates });
  } catch (err) {
    next(err);
  }
});

export default router;
