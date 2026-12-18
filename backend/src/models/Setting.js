import mongoose from "mongoose";

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "cafe_config" },
    cafeName: { type: String, default: "Riva cafe restrorent", trim: true },
    tagline: { type: String, default: "Freshly Brewed & Served", trim: true },
    address: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    gstNumber: { type: String, default: "", trim: true },
    defaultTaxRate: { type: Number, default: 0, min: 0 },
    currencySymbol: { type: String, default: "₹", trim: true },
    paymentMethods: { type: [String], default: ["Cash", "UPI", "Card", "Other"] },
    receiptFooter: {
      type: String,
      default: "Thank you for visiting! Please visit again.",
      trim: true,
    },
  },
  { timestamps: true }
);

export const Setting = mongoose.model("Setting", settingSchema);
