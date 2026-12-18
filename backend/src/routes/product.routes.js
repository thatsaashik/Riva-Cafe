import { Router } from "express";
import { Product } from "../models/Product.js";
import { Price } from "../models/Price.js";
import { Category } from "../models/Category.js";
import { auth } from "../middleware/auth.js";
import {
  escapeRegex,
  isValidHttpUrl,
  isValidObjectId,
  paginatedResponse,
  parsePagination,
} from "../utils/validate.js";

const router = Router();

router.get("/", auth, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const categoryId = req.query.categoryId ? String(req.query.categoryId) : "";
    const posOnly = req.query.posOnly === "1";

    const filter = {};
    if (q) {
      const safe = escapeRegex(q);
      const matchingCats = await Category.find({ name: new RegExp(safe, "i") })
        .select("_id")
        .lean();
      filter.$or = [
        { name: new RegExp(safe, "i") },
        ...(matchingCats.length
          ? [{ category: { $in: matchingCats.map((c) => c._id) } }]
          : []),
      ];
    }

    if (categoryId && categoryId !== "All") {
      if (!isValidObjectId(categoryId)) {
        return res.status(400).json({ message: "Invalid category filter" });
      }
      filter.category = categoryId;
    }

    if (req.query.available === "true") filter.available = true;
    if (req.query.available === "false") filter.available = false;

    if (posOnly) {
      filter.available = true;
      const [activeCats, activePriceProductIds] = await Promise.all([
        Category.find({ active: true }).select("_id").lean(),
        Price.distinct("product", { active: true }),
      ]);
      const activeCatIds = activeCats.map((c) => c._id);
      if (filter.category) {
        const isCatActive = activeCatIds.some(
          (id) => String(id) === String(filter.category)
        );
        if (!isCatActive) {
          const { hasPagination, page, limit } = parsePagination(req.query, 12);
          return res.json(
            hasPagination ? paginatedResponse([], 0, page, limit) : []
          );
        }
      } else {
        filter.category = { $in: activeCatIds };
      }
      filter._id = { $in: activePriceProductIds };
    }

    const { hasPagination, page, limit, skip } = parsePagination(req.query, 12);

    const query = Product.find(filter)
      .populate("category", "name active sortOrder")
      .sort({ name: 1 });

    if (hasPagination) {
      query.skip(skip).limit(limit);
    }

    const [products, total] = await Promise.all([
      query.lean(),
      hasPagination ? Product.countDocuments(filter) : Promise.resolve(0),
    ]);

    const productIds = products.map((p) => p._id);
    const prices = productIds.length
      ? await Price.find({ product: { $in: productIds } }).sort({ price: 1 }).lean()
      : [];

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

    if (!hasPagination) {
      return res.json(enriched);
    }

    res.json(paginatedResponse(enriched, total, page, limit));
  } catch (err) {
    next(err);
  }
});

router.post("/", auth, async (req, res, next) => {
  try {
    const {
      name,
      categoryId,
      description = "",
      image = "",
      isVeg = true,
      price,
      variant = "Regular",
    } = req.body;

    const cleanName = String(name || "").trim();
    const cleanImage = String(image || "").trim();
    const cleanDesc = String(description || "").trim();
    const cleanVariant = String(variant || "Regular").trim() || "Regular";

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res
        .status(400)
        .json({ message: "Menu item name must be between 2 and 100 characters" });
    }
    if (!isValidObjectId(categoryId)) {
      return res.status(400).json({ message: "Select a valid category" });
    }
    if (!isValidHttpUrl(cleanImage)) {
      return res
        .status(400)
        .json({ message: "Image URL must start with http:// or https://" });
    }
    if (cleanVariant.length > 40) {
      return res
        .status(400)
        .json({ message: "Variant name must be at most 40 characters" });
    }
    if (price !== undefined && price !== "") {
      const numPrice = Number(price);
      if (!Number.isFinite(numPrice) || numPrice < 0 || numPrice > 1000000) {
        return res
          .status(400)
          .json({ message: "Enter a valid non-negative initial price" });
      }
    }

    const cat = await Category.findById(categoryId);
    if (!cat) return res.status(404).json({ message: "Category not found" });

    const duplicate = await Product.findOne({
      name: new RegExp(`^${escapeRegex(cleanName)}$`, "i"),
      category: cat._id,
    });
    if (duplicate) {
      return res
        .status(400)
        .json({ message: `"${cleanName}" already exists in ${cat.name}` });
    }

    const product = await Product.create({
      name: cleanName,
      category: cat._id,
      description: cleanDesc,
      image: cleanImage,
      isVeg: Boolean(isVeg),
    });

    if (price !== undefined && price !== "") {
      await Price.create({
        product: product._id,
        variant: cleanVariant,
        price: Number(price),
        active: true,
      });
    }

    const full = await Product.findById(product._id)
      .populate("category", "name active")
      .lean();
    const itemPrices = await Price.find({ product: product._id }).lean();
    res.status(201).json({ ...full, prices: itemPrices });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", auth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product" });
    }
    const allowed = {};
    if (req.body.name !== undefined) {
      const cleanName = String(req.body.name).trim();
      if (cleanName.length < 2 || cleanName.length > 100) {
        return res
          .status(400)
          .json({ message: "Menu item name must be between 2 and 100 characters" });
      }
      allowed.name = cleanName;
    }
    if (req.body.description !== undefined) {
      allowed.description = String(req.body.description).trim();
    }
    if (req.body.image !== undefined) {
      const cleanImage = String(req.body.image).trim();
      if (!isValidHttpUrl(cleanImage)) {
        return res
          .status(400)
          .json({ message: "Image URL must start with http:// or https://" });
      }
      allowed.image = cleanImage;
    }
    if (req.body.isVeg !== undefined) allowed.isVeg = Boolean(req.body.isVeg);
    if (req.body.available !== undefined) allowed.available = Boolean(req.body.available);
    if (req.body.categoryId !== undefined) {
      if (!isValidObjectId(req.body.categoryId)) {
        return res.status(400).json({ message: "Invalid category" });
      }
      const catExists = await Category.exists({ _id: req.body.categoryId });
      if (!catExists) return res.status(404).json({ message: "Category not found" });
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid product" });
    }
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Product not found" });
    await Price.deleteMany({ product: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
