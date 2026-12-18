import { Router } from "express";
import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { Price } from "../models/Price.js";
import { Category } from "../models/Category.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.get("/", auth, async (_req, res, next) => {
  try {
    const products = await Product.find()
      .populate("category", "name active sortOrder")
      .sort({ name: 1 })
      .lean();

    const prices = await Price.find().sort({ price: 1 }).lean();
    const priceMap = new Map();
    for (const p of prices) {
      const key = String(p.product);
      if (!priceMap.has(key)) priceMap.set(key, []);
      priceMap.get(key).push(p);
    }

    const enriched = products.map((prod) => ({
      ...prod,
      prices: priceMap.get(String(prod._id)) || [],
    }));
    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

router.post("/", auth, async (req, res, next) => {
  try {
    const { name, categoryId, description = "", image = "", isVeg = true, price, variant = "Regular" } = req.body;
    if (!String(name || "").trim()) {
      return res.status(400).json({ message: "Menu item name is required" });
    }
    if (!mongoose.isValidObjectId(categoryId)) {
      return res.status(400).json({ message: "Select a valid category" });
    }
    const cat = await Category.findById(categoryId);
    if (!cat) return res.status(404).json({ message: "Category not found" });

    const product = await Product.create({
      name: String(name).trim(),
      category: cat._id,
      description: String(description).trim(),
      image: String(image).trim(),
      isVeg: Boolean(isVeg),
    });

    if (price !== undefined && price !== "" && Number.isFinite(Number(price)) && Number(price) >= 0) {
      await Price.create({
        product: product._id,
        variant: String(variant || "Regular").trim() || "Regular",
        price: Number(price),
        active: true,
      });
    }

    const full = await Product.findById(product._id).populate("category", "name active").lean();
    const itemPrices = await Price.find({ product: product._id }).lean();
    res.status(201).json({ ...full, prices: itemPrices });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product" });
    }
    const allowed = {};
    if (req.body.name !== undefined) allowed.name = String(req.body.name).trim();
    if (req.body.description !== undefined) allowed.description = String(req.body.description).trim();
    if (req.body.image !== undefined) allowed.image = String(req.body.image).trim();
    if (req.body.isVeg !== undefined) allowed.isVeg = Boolean(req.body.isVeg);
    if (req.body.available !== undefined) allowed.available = Boolean(req.body.available);
    if (req.body.categoryId !== undefined) {
      if (!mongoose.isValidObjectId(req.body.categoryId)) {
        return res.status(400).json({ message: "Invalid category" });
      }
      allowed.category = req.body.categoryId;
    }

    const product = await Product.findByIdAndUpdate(req.params.id, allowed, {
      new: true,
      runValidators: true,
    })
      .populate("category", "name active")
      .lean();
    if (!product) return res.status(404).json({ message: "Product not found" });

    const itemPrices = await Price.find({ product: product._id }).lean();
    res.json({ ...product, prices: itemPrices });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product" });
    }
    await Price.deleteMany({ product: req.params.id });
    await Product.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
