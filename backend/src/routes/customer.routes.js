import { Router } from "express";
import mongoose from "mongoose";
import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { auth } from "../middleware/auth.js";

const router = Router();

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildCustomerPipeline({ q, status, from, to, minSpent, maxSpent, sortBy }) {
  const preMatch = {};
  if (q) {
    const safe = escapeRegex(q);
    preMatch.$or = [{ name: new RegExp(safe, "i") }, { phone: new RegExp(safe) }];
  }

  const orderDateMatch = {};
  if (from) orderDateMatch.$gte = new Date(`${from}T00:00:00`);
  if (to) orderDateMatch.$lte = new Date(`${to}T23:59:59.999`);

  const lookupPipeline = [
    { $match: { $expr: { $eq: ["$customer", "$$custId"] } } },
    ...(from || to ? [{ $match: { createdAt: orderDateMatch } }] : []),
    {
      $group: {
        _id: null,
        orders: { $sum: 1 },
        spent: { $sum: "$total" },
        paidSpent: {
          $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$total", 0] },
        },
        unpaidAmount: {
          $sum: { $cond: [{ $eq: ["$paymentStatus", "Unpaid"] }, "$total", 0] },
        },
        lastOrderAt: { $max: "$createdAt" },
      },
    },
  ];

  const postMatch = {};
  if (status === "unpaid") postMatch.unpaidAmount = { $gt: 0 };
  if (status === "paid") postMatch.unpaidAmount = { $eq: 0 };
  if (status === "repeat") postMatch.orders = { $gte: 2 };
  if (from || to) postMatch.orders = { ...(postMatch.orders || {}), $gt: 0 };

  if (minSpent !== undefined && minSpent !== "" && Number.isFinite(Number(minSpent))) {
    postMatch.spent = { ...(postMatch.spent || {}), $gte: Number(minSpent) };
  }
  if (maxSpent !== undefined && maxSpent !== "" && Number.isFinite(Number(maxSpent))) {
    postMatch.spent = { ...(postMatch.spent || {}), $lte: Number(maxSpent) };
  }

  const sortMap = {
    recent: { lastVisit: -1, updatedAt: -1 },
    spent_desc: { spent: -1, orders: -1 },
    orders_desc: { orders: -1, spent: -1 },
    unpaid_desc: { unpaidAmount: -1, spent: -1 },
    name_asc: { name: 1 },
  };
  const sortStage = sortMap[sortBy] || sortMap.recent;

  return [
    ...(Object.keys(preMatch).length ? [{ $match: preMatch }] : []),
    {
      $lookup: {
        from: "orders",
        let: { custId: "$_id" },
        pipeline: lookupPipeline,
        as: "stats",
      },
    },
    {
      $addFields: {
        stat: { $arrayElemAt: ["$stats", 0] },
      },
    },
    {
      $project: {
        name: 1,
        phone: 1,
        createdAt: 1,
        updatedAt: 1,
        orders: { $ifNull: ["$stat.orders", 0] },
        spent: { $ifNull: ["$stat.spent", 0] },
        paidSpent: { $ifNull: ["$stat.paidSpent", 0] },
        unpaidAmount: { $ifNull: ["$stat.unpaidAmount", 0] },
        lastVisit: { $ifNull: ["$stat.lastOrderAt", "$updatedAt"] },
      },
    },
    ...(Object.keys(postMatch).length ? [{ $match: postMatch }] : []),
    { $sort: sortStage },
  ];
}

// Lightweight list for dropdowns & autocomplete
router.get("/", auth, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const pipeline = buildCustomerPipeline({ q, sortBy: "recent" });
    pipeline.push({ $limit: 100 });
    res.json(await Customer.aggregate(pipeline));
  } catch (err) {
    next(err);
  }
});

// Scalable paginated + filtered Customer Directory endpoint
router.get("/directory", auth, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const status = String(req.query.status || "all");
    const from = req.query.from ? String(req.query.from) : "";
    const to = req.query.to ? String(req.query.to) : "";
    const minSpent = req.query.minSpent;
    const maxSpent = req.query.maxSpent;
    const sortBy = String(req.query.sortBy || "recent");
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const basePipeline = buildCustomerPipeline({
      q,
      status,
      from,
      to,
      minSpent,
      maxSpent,
      sortBy,
    });

    const [result] = await Customer.aggregate([
      ...basePipeline,
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }],
          meta: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                totalRevenue: { $sum: "$spent" },
                totalUnpaid: { $sum: "$unpaidAmount" },
                repeatCount: {
                  $sum: { $cond: [{ $gte: ["$orders", 2] }, 1, 0] },
                },
              },
            },
          ],
        },
      },
    ]);

    const meta = result?.meta?.[0] || {
      total: 0,
      totalRevenue: 0,
      totalUnpaid: 0,
      repeatCount: 0,
    };

    res.json({
      items: result?.items || [],
      total: meta.total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(meta.total / limit)),
      summary: {
        totalCustomers: meta.total,
        totalRevenue: meta.totalRevenue,
        totalUnpaid: meta.totalUnpaid,
        repeatCount: meta.repeatCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id/orders", auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid customer" });
    }
    const { from, to, paymentStatus } = req.query;
    const filter = { customer: new mongoose.Types.ObjectId(req.params.id) };
    if (from || to) filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999`);
    if (paymentStatus && ["Paid", "Unpaid"].includes(paymentStatus)) {
      filter.paymentStatus = paymentStatus;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

export default router;
