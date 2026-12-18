import { Router } from "express";
import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.get("/", auth, async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

router.post("/", auth, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Category name is required" });
    const exists = await Category.findOne({ name: new RegExp(`^${name}$`, "i") });
    if (exists) return res.status(400).json({ message: "Category already exists" });

    const category = await Category.create({
      name,
      description: String(req.body.description || "").trim(),
      sortOrder: Number(req.body.sortOrder) || 0,
      active: req.body.active !== undefined ? Boolean(req.body.active) : true,
    });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    const allowed = {};
    if (req.body.name !== undefined) allowed.name = String(req.body.name).trim();
    if (req.body.description !== undefined) allowed.description = String(req.body.description).trim();
    if (req.body.sortOrder !== undefined) allowed.sortOrder = Number(req.body.sortOrder) || 0;
    if (req.body.active !== undefined) allowed.active = Boolean(req.body.active);

    const category = await Category.findByIdAndUpdate(req.params.id, allowed, {
      new: true,
      runValidators: true,
    });
    if (!category) return res.status(404).json({ message: "Category not found" });
    res.json(category);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    const usedCount = await Product.countDocuments({ category: req.params.id });
    if (usedCount > 0) {
      return res.status(400).json({
        message: `Cannot delete: ${usedCount} menu item(s) belong to this category`,
      });
    }
    await Category.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
