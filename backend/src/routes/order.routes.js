import { Router } from "express";
import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { Price } from "../models/Price.js";
import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { auth } from "../middleware/auth.js";
import {
  escapeRegex,
  isValidObjectId,
  paginatedResponse,
  parseDateRange,
  parsePagination,
} from "../utils/validate.js";

const router = Router();

router.post("/", auth, async (req, res, next) => {
  try {
    const {
      items,
      customerName,
      customerPhone,
      discount = 0,
      taxRate = 0,
      paymentMethod = "Cash",
      paymentStatus = "Paid",
      notes = "",
    } = req.body;

    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: "Add at least one item" });
    }
    const numDiscount = Number(discount);
    const numTaxRate = Number(taxRate);
    if (
      !Number.isFinite(numDiscount) ||
      numDiscount < 0 ||
      !Number.isFinite(numTaxRate) ||
      numTaxRate < 0 ||
      numTaxRate > 100
    ) {
      return res
        .status(400)
        .json({ message: "Discount must be >= 0 and tax rate must be 0–100%" });
    }
    if (!["Paid", "Unpaid"].includes(paymentStatus)) {
      return res.status(400).json({ message: "Invalid payment status" });
    }
    const cleanMethod = String(paymentMethod || "").trim();
    if (!cleanMethod || cleanMethod.length > 40) {
      return res.status(400).json({ message: "Select a valid payment method" });
    }
    const cleanNotes = String(notes || "").trim();
    if (cleanNotes.length > 500) {
      return res
        .status(400)
        .json({ message: "Order notes must be at most 500 characters" });
    }

    const cleanItems = [];
    for (const item of items) {
      if (!isValidObjectId(item?.productId)) {
        return res.status(400).json({ message: "Invalid product in cart" });
      }
      const product = await Product.findById(item.productId);
      const quantity = Number(item.quantity);
      if (
        !product ||
        !product.available ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 999
      ) {
        return res
          .status(400)
          .json({ message: "An item is unavailable or has invalid quantity (1–999)" });
      }

      let priceEntry = null;
      if (item.priceId && isValidObjectId(item.priceId)) {
        priceEntry = await Price.findOne({
          _id: item.priceId,
          product: product._id,
          active: true,
        });
      }
      if (!priceEntry) {
        priceEntry = await Price.findOne({
          product: product._id,
          active: true,
        }).sort({ price: 1 });
      }
      if (!priceEntry) {
        return res
          .status(400)
          .json({ message: `No active price configured for ${product.name}` });
      }

      cleanItems.push({
        product: product._id,
        priceId: priceEntry._id,
        name: product.name,
        variant: priceEntry.variant,
        price: priceEntry.price,
        quantity,
        lineTotal: priceEntry.price * quantity,
      });
    }

    const subtotal = cleanItems.reduce((sum, item) => sum + item.lineTotal, 0);
    if (numDiscount > subtotal) {
      return res
        .status(400)
        .json({ message: "Discount cannot exceed the order subtotal" });
    }
    const taxable = subtotal - numDiscount;
    const taxAmount = (taxable * numTaxRate) / 100;
    const total = Math.round((taxable + taxAmount) * 100) / 100;

    let customer = null;
    const phone = String(customerPhone || "").trim();
    const name = String(customerName || "").trim();
    if (name.length > 80) {
      return res
        .status(400)
        .json({ message: "Customer name must be at most 80 characters" });
    }
    if (phone && !/^\d{10}$/.test(phone)) {
      return res
        .status(400)
        .json({ message: "Mobile number must be exactly 10 digits" });
    }
    if (phone) {
      customer = await Customer.findOneAndUpdate(
        { phone },
        { $set: { name: name || "Customer", phone } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    }

    const last = await Order.findOne().sort({ billNo: -1 }).select("billNo");
    const order = await Order.create({
      billNo: (last?.billNo || 1000) + 1,
      customer: customer?._id || null,
      customerName: name || "Walk-in customer",
      customerPhone: phone,
      items: cleanItems,
      subtotal,
      discount: numDiscount,
      taxRate: numTaxRate,
      taxAmount,
      total,
      paymentMethod: cleanMethod,
      paymentStatus,
      notes: cleanNotes,
    });
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

router.get("/", auth, async (req, res, next) => {
  try {
    const { from, to, q, customerId, paymentStatus } = req.query;
    const { start, end, error } = parseDateRange(from, to);
    if (error) return res.status(400).json({ message: error });

    const filter = {};
    if (start || end) {
      filter.createdAt = {};
      if (start) filter.createdAt.$gte = start;
      if (end) filter.createdAt.$lte = end;
    }
    if (customerId) {
      if (!isValidObjectId(customerId)) {
        return res.status(400).json({ message: "Invalid customer filter" });
      }
      filter.customer = new mongoose.Types.ObjectId(customerId);
    }
    if (paymentStatus) {
      if (!["Paid", "Unpaid"].includes(paymentStatus)) {
        return res.status(400).json({ message: "Invalid payment status filter" });
      }
      filter.paymentStatus = paymentStatus;
    }
    const cleanQ = String(q || "").trim();
    if (cleanQ) {
      const safe = escapeRegex(cleanQ);
      const numericQ = Number(cleanQ.replace(/^#/, ""));
      filter.$or = [
        { customerName: new RegExp(safe, "i") },
        { customerPhone: new RegExp(safe) },
        ...(Number.isInteger(numericQ) && numericQ > 0 ? [{ billNo: numericQ }] : []),
      ];
    }

    const { hasPagination, page, limit, skip } = parsePagination(req.query, 15);
    if (!hasPagination) {
      return res.json(await Order.find(filter).sort({ createdAt: -1 }).limit(500));
    }

    const [items, total, paidAgg] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments(filter),
      Order.aggregate([
        { $match: { ...filter, paymentStatus: "Paid" } },
        { $group: { _id: null, paidTotal: { $sum: "$total" } } },
      ]),
    ]);

    res.json({
      ...paginatedResponse(items, total, page, limit),
      summary: {
        paidTotal: paidAgg[0]?.paidTotal || 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/pay", auth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid order" });
    }
    const update = { paymentStatus: "Paid" };
    if (req.body.paymentMethod) {
      update.paymentMethod = String(req.body.paymentMethod).trim();
    }
    const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

export default router;
