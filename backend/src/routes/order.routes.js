import { Router } from "express";
import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { Price } from "../models/Price.js";
import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { auth } from "../middleware/auth.js";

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
    if (
      !Number.isFinite(Number(discount)) ||
      Number(discount) < 0 ||
      !Number.isFinite(Number(taxRate)) ||
      Number(taxRate) < 0
    ) {
      return res.status(400).json({ message: "Invalid discount or tax" });
    }

    const cleanItems = [];
    for (const item of items) {
      const product = await Product.findById(item.productId);
      const quantity = Math.floor(Number(item.quantity));
      if (!product || !product.available || quantity < 1) {
        return res.status(400).json({ message: "An item is unavailable or has invalid quantity" });
      }

      let priceEntry = null;
      if (item.priceId && mongoose.isValidObjectId(item.priceId)) {
        priceEntry = await Price.findOne({ _id: item.priceId, product: product._id, active: true });
      }
      if (!priceEntry) {
        priceEntry = await Price.findOne({ product: product._id, active: true }).sort({ price: 1 });
      }
      if (!priceEntry) {
        return res.status(400).json({ message: `No active price configured for ${product.name}` });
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
    const safeDiscount = Math.min(Number(discount), subtotal);
    const taxable = subtotal - safeDiscount;
    const taxAmount = (taxable * Number(taxRate)) / 100;
    const total = Math.round((taxable + taxAmount) * 100) / 100;

    let customer = null;
    const phone = String(customerPhone || "").trim();
    const name = String(customerName || "").trim();
    if (phone && !/^\d{10}$/.test(phone)) {
      return res.status(400).json({ message: "Mobile number must be exactly 10 digits" });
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
      discount: safeDiscount,
      taxRate: Number(taxRate),
      taxAmount,
      total,
      paymentMethod,
      paymentStatus,
      notes,
    });
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

router.get("/", auth, async (req, res, next) => {
  try {
    const { from, to, q, customerId, paymentStatus } = req.query;
    const filter = {};
    if (from || to) filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999`);
    if (customerId && mongoose.isValidObjectId(customerId)) {
      filter.customer = new mongoose.Types.ObjectId(customerId);
    }
    if (paymentStatus && ["Paid", "Unpaid"].includes(paymentStatus)) {
      filter.paymentStatus = paymentStatus;
    }
    if (q) {
      filter.$or = [
        { customerName: new RegExp(q, "i") },
        { customerPhone: new RegExp(q) },
        { billNo: Number(q) || -1 },
      ];
    }
    res.json(await Order.find(filter).sort({ createdAt: -1 }).limit(500));
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/pay", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid order" });
    }
    const update = { paymentStatus: "Paid" };
    if (req.body.paymentMethod) update.paymentMethod = req.body.paymentMethod;
    const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

export default router;
