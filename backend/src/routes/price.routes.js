import { Router } from "express";
import mongoose from "mongoose";
import { Price } from "../models/Price.js";
import { Product } from "../models/Product.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.get("/", auth, async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.productId && mongoose.isValidObjectId(req.query.productId)) {
      filter.product = req.query.productId;
    }
    const prices = await Price.find(filter)
      .populate({
        path: "product",
        select: "name category available isVeg",
        populate: { path: "category", select: "name" },
      })
      .sort({ createdAt: -1 });
    res.json(prices);
  } catch (err) {
    next(err);
  }
});

router.post("/", auth, async (req, res, next) => {
  try {
    const { productId, variant = "Regular", price, costPrice = 0, active = true } = req.body;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: "Select a valid menu item" });
    }
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Menu item not found" });

    if (!Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ message: "Enter a valid selling price" });
    }

    const cleanVariant = String(variant || "Regular").trim() || "Regular";
    const entry = await Price.findOneAndUpdate(
      { product: productId, variant: cleanVariant },
      {
        $set: {
          price: Number(price),
          costPrice: Math.max(0, Number(costPrice) || 0),
          active: Boolean(active),
        },
      },
      { new: true, upsert: true, runValidators: true }
    ).populate({
      path: "product",
      select: "name category available isVeg",
      populate: { path: "category", select: "name" },
    });

    res.status(201).json(entry);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid price entry" });
    }
    const allowed = {};
    if (req.body.variant !== undefined) allowed.variant = String(req.body.variant).trim();
    if (req.body.active !== undefined) allowed.active = Boolean(req.body.active);
    if (req.body.price !== undefined) {
      if (!Number.isFinite(Number(req.body.price)) || Number(req.body.price) < 0) {
        return res.status(400).json({ message: "Invalid selling price" });
      }
      allowed.price = Number(req.body.price);
    }
    if (req.body.costPrice !== undefined) {
      allowed.costPrice = Math.max(0, Number(req.body.costPrice) || 0);
    }

    const updated = await Price.findByIdAndUpdate(req.params.id, allowed, {
      new: true,
      runValidators: true,
    }).populate({
      path: "product",
      select: "name category available isVeg",
      populate: { path: "category", select: "name" },
    });
    if (!updated) return res.status(404).json({ message: "Price entry not found" });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid price entry" });
    }
    await Price.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
