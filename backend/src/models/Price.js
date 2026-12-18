import mongoose from "mongoose";

const priceSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variant: { type: String, default: "Regular", trim: true },
    price: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

priceSchema.index({ product: 1, variant: 1 }, { unique: true });

export const Price = mongoose.model("Price", priceSchema);
