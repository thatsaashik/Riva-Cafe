import { Router } from "express";
import { Setting } from "../models/Setting.js";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { Price } from "../models/Price.js";
import { Customer } from "../models/Customer.js";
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

router.get("/bootstrap", auth, async (_req, res, next) => {
  try {
    const [settings, categories, products, prices, customers] = await Promise.all([
      getOrCreateSettings(),
      Category.countDocuments(),
      Product.countDocuments(),
      Price.countDocuments(),
      Customer.countDocuments(),
    ]);
    res.json({
      settings,
      counts: { categories, products, prices, customers },
    });
  } catch (err) {
    next(err);
  }
});

router.put("/", auth, async (req, res, next) => {
  try {
    const allowed = {};
    if (req.body.cafeName !== undefined) {
      const cafeName = String(req.body.cafeName).trim();
      if (cafeName.length < 2 || cafeName.length > 80) {
        return res
          .status(400)
          .json({ message: "Cafe name must be between 2 and 80 characters" });
      }
      allowed.cafeName = cafeName;
    }

    for (const [field, maxLen] of [
      ["tagline", 120],
      ["address", 200],
      ["gstNumber", 30],
      ["receiptFooter", 200],
    ]) {
      if (req.body[field] !== undefined) {
        const val = String(req.body[field]).trim();
        if (val.length > maxLen) {
          return res
            .status(400)
            .json({ message: `${field} must be at most ${maxLen} characters` });
        }
        allowed[field] = val;
      }
    }

    if (req.body.phone !== undefined) {
      const phone = String(req.body.phone).trim();
      if (phone && !/^[+\d\s()-]{7,20}$/.test(phone)) {
        return res.status(400).json({ message: "Enter a valid cafe phone number" });
      }
      allowed.phone = phone;
    }

    if (req.body.currencySymbol !== undefined) {
      const sym = String(req.body.currencySymbol).trim();
      if (!sym || sym.length > 5) {
        return res
          .status(400)
          .json({ message: "Currency symbol must be 1 to 5 characters" });
      }
      allowed.currencySymbol = sym;
    }

    if (req.body.defaultTaxRate !== undefined) {
      const tax = Number(req.body.defaultTaxRate);
      if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
        return res
          .status(400)
          .json({ message: "Default tax rate must be between 0 and 100%" });
      }
      allowed.defaultTaxRate = tax;
    }

    if (req.body.paymentMethods !== undefined) {
      if (!Array.isArray(req.body.paymentMethods)) {
        return res.status(400).json({ message: "Invalid payment methods list" });
      }
      const cleaned = [
        ...new Set(req.body.paymentMethods.map((m) => String(m).trim()).filter(Boolean)),
      ];
      if (!cleaned.length) {
        return res
          .status(400)
          .json({ message: "Add at least one valid payment method" });
      }
      allowed.paymentMethods = cleaned;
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
