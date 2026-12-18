import { Router } from "express";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { auth } from "../middleware/auth.js";
import {
  escapeRegex,
  isValidObjectId,
  paginatedResponse,
  parsePagination,
} from "../utils/validate.js";

const router = Router();

router.get("/", auth, async (req, res, next) => {
  try {
    const filter = {};
    const q = String(req.query.q || "").trim();
    if (q) {
      const safe = escapeRegex(q);
      filter.$or = [
        { name: new RegExp(safe, "i") },
        { description: new RegExp(safe, "i") },
      ];
    }
    if (req.query.active === "true") filter.active = true;
    if (req.query.active === "false") filter.active = false;

    const { hasPagination, page, limit, skip } = parsePagination(req.query, 10);
    if (!hasPagination) {
      const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
      return res.json(categories);
    }

    const [items, total] = await Promise.all([
      Category.find(filter).sort({ sortOrder: 1, name: 1 }).skip(skip).limit(limit),
      Category.countDocuments(filter),
    ]);
    res.json(paginatedResponse(items, total, page, limit));
  } catch (err) {
    next(err);
  }
});

router.post("/", auth, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim();
    const sortOrder = req.body.sortOrder !== undefined ? Number(req.body.sortOrder) : 0;

    if (name.length < 2 || name.length > 60) {
      return res
        .status(400)
        .json({ message: "Category name must be between 2 and 60 characters" });
    }
    if (description.length > 160) {
      return res
        .status(400)
        .json({ message: "Description must be at most 160 characters" });
    }
    if (!Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
      return res
        .status(400)
        .json({ message: "Sort order must be a number between 0 and 9999" });
    }

    const exists = await Category.findOne({
      name: new RegExp(`^${escapeRegex(name)}$`, "i"),
    });
    if (exists) return res.status(400).json({ message: "Category already exists" });

    const category = await Category.create({
      name,
      description,
      sortOrder: Math.floor(sortOrder),
      active: req.body.active !== undefined ? Boolean(req.body.active) : true,
    });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", auth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    const allowed = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name.length < 2 || name.length > 60) {
        return res
          .status(400)
          .json({ message: "Category name must be between 2 and 60 characters" });
      }
      const duplicate = await Category.findOne({
        _id: { $ne: req.params.id },
        name: new RegExp(`^${escapeRegex(name)}$`, "i"),
      });
      if (duplicate) {
        return res.status(400).json({ message: "Another category already uses this name" });
      }
      allowed.name = name;
    }
    if (req.body.description !== undefined) {
      const description = String(req.body.description).trim();
      if (description.length > 160) {
        return res
          .status(400)
          .json({ message: "Description must be at most 160 characters" });
      }
      allowed.description = description;
    }
    if (req.body.sortOrder !== undefined) {
      const sortOrder = Number(req.body.sortOrder);
      if (!Number.isFinite(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
        return res
          .status(400)
          .json({ message: "Sort order must be between 0 and 9999" });
      }
      allowed.sortOrder = Math.floor(sortOrder);
    }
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    const usedCount = await Product.countDocuments({ category: req.params.id });
    if (usedCount > 0) {
      return res.status(400).json({
        message: `Cannot delete: ${usedCount} menu item(s) belong to this category`,
      });
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Category not found" });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
