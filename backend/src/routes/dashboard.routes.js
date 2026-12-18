import { Router } from "express";
import mongoose from "mongoose";
import { Order } from "../models/Order.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.get("/", auth, async (req, res, next) => {
  try {
    const from = req.query.from
      ? new Date(`${req.query.from}T00:00:00`)
      : new Date(new Date().setHours(0, 0, 0, 0));
    const to = req.query.to
      ? new Date(`${req.query.to}T23:59:59.999`)
      : new Date();

    const baseMatch = { createdAt: { $gte: from, $lte: to } };
    if (req.query.customerId && mongoose.isValidObjectId(req.query.customerId)) {
      baseMatch.customer = new mongoose.Types.ObjectId(req.query.customerId);
    } else if (req.query.q) {
      const q = String(req.query.q).trim();
      baseMatch.$or = [
        { customerName: new RegExp(q, "i") },
        { customerPhone: new RegExp(q) },
      ];
    }

    const paidMatch = { ...baseMatch, paymentStatus: "Paid" };
    const unpaidMatch = { ...baseMatch, paymentStatus: "Unpaid" };

    const [summary] = await Order.aggregate([
      { $match: paidMatch },
      {
        $group: {
          _id: null,
          revenue: { $sum: "$total" },
          orders: { $sum: 1 },
          average: { $avg: "$total" },
        },
      },
    ]);

    const [unpaid] = await Order.aggregate([
      { $match: unpaidMatch },
      {
        $group: {
          _id: null,
          total: { $sum: "$total" },
          count: { $sum: 1 },
        },
      },
    ]);

    const paymentBreakdown = await Order.aggregate([
      { $match: paidMatch },
      {
        $group: {
          _id: "$paymentMethod",
          total: { $sum: "$total" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const topItems = await Order.aggregate([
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
    ]);

    res.json({
      revenue: summary?.revenue || 0,
      orders: summary?.orders || 0,
      average: summary?.average || 0,
      unpaidTotal: unpaid?.total || 0,
      unpaidCount: unpaid?.count || 0,
      paymentBreakdown,
      topItems,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
