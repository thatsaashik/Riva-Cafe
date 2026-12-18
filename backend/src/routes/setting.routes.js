import { Router } from "express";
import { Setting } from "../models/Setting.js";
import { auth } from "../middleware/auth.js";

const router = Router();

async function getOrCreateSettings() {
  let doc = await Setting.findOne({ key: "cafe_config" });
  if (!doc) {
    doc = await Setting.create({ key: "cafe_config" });
  }
  return doc;
}

router.get("/", auth, async (_req, res, next) => {
  try {
    res.json(await getOrCreateSettings());
  } catch (err) {
    next(err);
  }
});

router.put("/", auth, async (req, res, next) => {
  try {
    const allowed = {};
    for (const field of [
      "cafeName",
      "tagline",
      "address",
      "phone",
      "gstNumber",
      "currencySymbol",
      "receiptFooter",
    ]) {
      if (req.body[field] !== undefined) {
        allowed[field] = String(req.body[field]).trim();
      }
    }
    if (req.body.defaultTaxRate !== undefined) {
      allowed.defaultTaxRate = Math.max(0, Number(req.body.defaultTaxRate) || 0);
    }
    if (Array.isArray(req.body.paymentMethods)) {
      const cleaned = req.body.paymentMethods.map((m) => String(m).trim()).filter(Boolean);
      if (cleaned.length) allowed.paymentMethods = cleaned;
    }

    const updated = await Setting.findOneAndUpdate(
      { key: "cafe_config" },
      { $set: allowed },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
