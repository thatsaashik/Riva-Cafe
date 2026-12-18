import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    billNo: { type: Number, required: true, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", default: null },
    customerName: { type: String, default: "Walk-in customer" },
    customerPhone: { type: String, default: "" },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
        priceId: { type: mongoose.Schema.Types.ObjectId, ref: "Price", default: null },
        name: String,
        variant: { type: String, default: "Regular" },
        price: Number,
        quantity: Number,
        lineTotal: Number,
      },
    ],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: { type: String, default: "Cash" },
    paymentStatus: { type: String, enum: ["Paid", "Unpaid"], default: "Paid" },
    status: {
      type: String,
      enum: ["Pending", "Preparing", "Ready", "Completed"],
      default: "Completed",
    },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1, paymentStatus: 1 });

export const Order = mongoose.model("Order", orderSchema);
