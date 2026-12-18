import { Router } from "express";
import mongoose from "mongoose";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { auth } from "../middleware/auth.js";
import { escapeRegex, isValidObjectId, parseDateRange } from "../utils/validate.js";

const router = Router();

router.get("/", auth, async (req, res, next) => {
  try {
    const { start, end, error } = parseDateRange(req.query.from, req.query.to);
    if (error) return res.status(400).json({ message: error });

    const from = start || new Date(new Date().setHours(0, 0, 0, 0));
    const to = end || new Date();

    const baseMatch = { createdAt: { $gte: from, $lte: to } };
    if (req.query.customerId) {
      if (!isValidObjectId(req.query.customerId)) {
        return res.status(400).json({ message: "Invalid customer filter" });
      }
      baseMatch.customer = new mongoose.Types.ObjectId(req.query.customerId);
    } else if (req.query.q) {
      const safe = escapeRegex(String(req.query.q).trim());
      if (safe) {
        baseMatch.$or = [
          { customerName: new RegExp(safe, "i") },
          { customerPhone: new RegExp(safe) },
        ];
      }
    }

    const paidMatch = { ...baseMatch, paymentStatus: "Paid" };
    const unpaidMatch = { ...baseMatch, paymentStatus: "Unpaid" };

    const [
      [summary],
      [unpaid],
      paymentBreakdown,
      topItems,
      productsCount,
    ] = await Promise.all([
      Order.aggregate([
        { $match: paidMatch },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$total" },
            orders: { $sum: 1 },
            average: { $avg: "$total" },
          },
        },
      ]),
      Order.aggregate([
        { $match: unpaidMatch },
        {
          $group: {
            _id: null,
            total: { $sum: "$total" },
            count: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: paidMatch },
        {
          $group: {
            _id: "$paymentMethod",
            total: { $sum: "$total" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Order.aggregate([
        { $match: paidMatch },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.name",
            quantity: { $sum: "$items.quantity" },
            revenue: { $sum: "$items.lineTotal" },
          },
        },
        { $sort: { quantity: -1 } },
        { $limit: 5 },
      ]),
      Product.countDocuments(),
    ]);

    res.json({
      revenue: summary?.revenue || 0,
      orders: summary?.orders || 0,
      average: summary?.average || 0,
      unpaidTotal: unpaid?.total || 0,
      unpaidCount: unpaid?.count || 0,
      productsCount,
      paymentBreakdown,
      topItems,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
