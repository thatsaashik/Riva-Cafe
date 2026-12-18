import { Router } from "express";
import mongoose from "mongoose";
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

function buildCustomerPipeline({ q, status, start, end, minSpent, maxSpent, sortBy }) {
  const preMatch = {};
  if (q) {
    const safe = escapeRegex(q);
    preMatch.$or = [{ name: new RegExp(safe, "i") }, { phone: new RegExp(safe) }];
  }

  const orderDateMatch = {};
  if (start) orderDateMatch.$gte = start;
  if (end) orderDateMatch.$lte = end;

  const lookupPipeline = [
    { $match: { $expr: { $eq: ["$customer", "$$custId"] } } },
    ...(start || end ? [{ $match: { createdAt: orderDateMatch } }] : []),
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
  if (start || end) postMatch.orders = { ...(postMatch.orders || {}), $gt: 0 };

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
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const pipeline = buildCustomerPipeline({ q, sortBy: "recent" });
    pipeline.push({ $limit: limit });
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
    if (!["all", "repeat", "unpaid", "paid"].includes(status)) {
      return res.status(400).json({ message: "Invalid customer status filter" });
    }

    const { start, end, error } = parseDateRange(req.query.from, req.query.to);
    if (error) return res.status(400).json({ message: error });

    const minSpent = req.query.minSpent;
    const maxSpent = req.query.maxSpent;
    if (minSpent !== undefined && minSpent !== "") {
      const n = Number(minSpent);
      if (!Number.isFinite(n) || n < 0) {
        return res.status(400).json({ message: "Minimum spent must be 0 or greater" });
      }
    }
    if (maxSpent !== undefined && maxSpent !== "") {
      const n = Number(maxSpent);
      if (!Number.isFinite(n) || n < 0) {
        return res.status(400).json({ message: "Maximum spent must be 0 or greater" });
      }
    }

    const sortBy = String(req.query.sortBy || "recent");
    const { page, limit, skip } = parsePagination(req.query, 12);

    const basePipeline = buildCustomerPipeline({
      q,
      status,
      start,
      end,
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
      ...paginatedResponse(result?.items || [], meta.total, page, limit),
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid customer" });
    }
    const { from, to, paymentStatus } = req.query;
    const { start, end, error } = parseDateRange(from, to);
    if (error) return res.status(400).json({ message: error });

    const filter = { customer: new mongoose.Types.ObjectId(req.params.id) };
    if (start || end) {
      filter.createdAt = {};
      if (start) filter.createdAt.$gte = start;
      if (end) filter.createdAt.$lte = end;
    }
    if (paymentStatus) {
      if (!["Paid", "Unpaid"].includes(paymentStatus)) {
        return res.status(400).json({ message: "Invalid payment status filter" });
      }
      filter.paymentStatus = paymentStatus;
    }

    const { hasPagination, page, limit, skip } = parsePagination(req.query, 8);
    if (!hasPagination) {
      const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200);
      return res.json(orders);
    }

    const [items, total, [summaryAgg]] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments(filter),
      Order.aggregate([
        { $match: { customer: new mongoose.Types.ObjectId(req.params.id) } },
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
          },
        },
      ]),
    ]);
    res.json({
      ...paginatedResponse(items, total, page, limit),
      summary: {
        orders: summaryAgg?.orders || 0,
        spent: summaryAgg?.spent || 0,
        paidSpent: summaryAgg?.paidSpent || 0,
        unpaidAmount: summaryAgg?.unpaidAmount || 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
