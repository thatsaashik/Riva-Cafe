import { Router } from "express";
import { Price } from "../models/Price.js";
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
    if (req.query.productId) {
      if (!isValidObjectId(req.query.productId)) {
        return res.status(400).json({ message: "Invalid product filter" });
      }
      filter.product = req.query.productId;
    }
    if (req.query.active === "true") filter.active = true;
    if (req.query.active === "false") filter.active = false;

    const q = String(req.query.q || "").trim();
    if (q) {
      const safe = escapeRegex(q);
      const matchingProds = await Product.find({ name: new RegExp(safe, "i") })
        .select("_id")
        .lean();
      filter.$or = [
        { variant: new RegExp(safe, "i") },
        ...(matchingProds.length
          ? [{ product: { $in: matchingProds.map((p) => p._id) } }]
          : []),
      ];
    }

    const { hasPagination, page, limit, skip } = parsePagination(req.query, 12);
    const query = Price.find(filter)
      .populate({
        path: "product",
        select: "name category available isVeg",
        populate: { path: "category", select: "name" },
      })
      .sort({ createdAt: -1 });

    if (hasPagination) {
      query.skip(skip).limit(limit);
    }

    const [prices, total] = await Promise.all([
      query.lean(),
      hasPagination ? Price.countDocuments(filter) : Promise.resolve(0),
    ]);

    if (!hasPagination) {
      return res.json(prices);
    }
    res.json(paginatedResponse(prices, total, page, limit));
  } catch (err) {
    next(err);
  }
});

router.post("/", auth, async (req, res, next) => {
  try {
    const {
      productId,
      variant = "Regular",
      price,
      costPrice = 0,
      active = true,
    } = req.body;
    if (!isValidObjectId(productId)) {
      return res.status(400).json({ message: "Select a valid menu item" });
    }
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Menu item not found" });

    const numPrice = Number(price);
    const numCost = costPrice === "" || costPrice === undefined ? 0 : Number(costPrice);
    if (!Number.isFinite(numPrice) || numPrice < 0 || numPrice > 1000000) {
      return res.status(400).json({ message: "Enter a valid non-negative selling price" });
    }
    if (!Number.isFinite(numCost) || numCost < 0 || numCost > 1000000) {
      return res.status(400).json({ message: "Enter a valid non-negative cost price" });
    }

    const cleanVariant = String(variant || "Regular").trim() || "Regular";
    if (cleanVariant.length > 40) {
      return res
        .status(400)
        .json({ message: "Variant name must be at most 40 characters" });
    }

    const entry = await Price.findOneAndUpdate(
      { product: productId, variant: cleanVariant },
      {
        $set: {
          price: numPrice,
          costPrice: numCost,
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid price entry" });
    }
    const allowed = {};
    if (req.body.variant !== undefined) {
      const cleanVariant = String(req.body.variant).trim();
      if (!cleanVariant || cleanVariant.length > 40) {
        return res
          .status(400)
          .json({ message: "Variant name must be between 1 and 40 characters" });
      }
      allowed.variant = cleanVariant;
    }
    if (req.body.active !== undefined) allowed.active = Boolean(req.body.active);
    if (req.body.price !== undefined) {
      const numPrice = Number(req.body.price);
      if (!Number.isFinite(numPrice) || numPrice < 0 || numPrice > 1000000) {
        return res.status(400).json({ message: "Invalid selling price" });
      }
      allowed.price = numPrice;
    }
    if (req.body.costPrice !== undefined) {
      const numCost =
        req.body.costPrice === "" ? 0 : Number(req.body.costPrice);
      if (!Number.isFinite(numCost) || numCost < 0 || numCost > 1000000) {
        return res.status(400).json({ message: "Invalid cost price" });
      }
      allowed.costPrice = numCost;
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
    if (err?.code === 11000) {
      return res
        .status(400)
        .json({ message: "This variant already exists for the selected item" });
    }
    next(err);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid price entry" });
    }
    const deleted = await Price.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Price entry not found" });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
