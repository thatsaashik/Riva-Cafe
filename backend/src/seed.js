import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";
import { Setting } from "./models/Setting.js";
import { Category } from "./models/Category.js";
import { Product } from "./models/Product.js";
import { Price } from "./models/Price.js";

await connectDB();

await Product.deleteMany({ category: { $type: "string" } });

const email = (process.env.ADMIN_EMAIL || "admin@cafe.local").toLowerCase();
let user = await User.findOne({ email });
if (!user) {
  user = await User.create({
    name: process.env.ADMIN_NAME || "Cafe Owner",
    email,
    password: await bcrypt.hash(process.env.ADMIN_PASSWORD || "Cafe@12345", 12),
  });
  console.log(`Admin created: ${email}`);
}

await Setting.findOneAndUpdate(
  { key: "cafe_config" },
  {
    $setOnInsert: {
      key: "cafe_config",
      cafeName: "Riva cafe restrorent",
      tagline: "Freshly Brewed & Served",
      address: "12 Main Street, City Center",
      phone: "+91 98765 43210",
      defaultTaxRate: 5,
      currencySymbol: "₹",
      paymentMethods: ["Cash", "UPI", "Card", "Other"],
      receiptFooter: "Thank you for visiting! Please visit again.",
    },
  },
  { upsert: true, new: true }
);

const menuData = [
  {
    name: "Masala Chai",
    category: "Hot Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=500&q=80",
    prices: [
      { variant: "Regular", price: 25, costPrice: 8 },
      { variant: "Large", price: 40, costPrice: 12 },
    ],
  },
  {
    name: "Cappuccino",
    category: "Hot Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=500&q=80",
    prices: [
      { variant: "Regular", price: 110, costPrice: 30 },
      { variant: "Large", price: 150, costPrice: 42 },
    ],
  },
  {
    name: "Cafe Latte",
    category: "Hot Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=500&q=80",
    prices: [
      { variant: "Regular", price: 120, costPrice: 35 },
      { variant: "Large", price: 160, costPrice: 45 },
    ],
  },
  {
    name: "Hot Chocolate",
    category: "Hot Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 130, costPrice: 40 }],
  },
  {
    name: "Classic Cold Coffee",
    category: "Cold Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=500&q=80",
    prices: [
      { variant: "Regular", price: 110, costPrice: 30 },
      { variant: "Large", price: 150, costPrice: 42 },
    ],
  },
  {
    name: "Iced Americano",
    category: "Cold Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 95, costPrice: 20 }],
  },
  {
    name: "Oreo Thick Shake",
    category: "Cold Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=500&q=80",
    prices: [
      { variant: "Regular", price: 150, costPrice: 45 },
      { variant: "Large", price: 190, costPrice: 60 },
    ],
  },
  {
    name: "Fresh Lime Soda",
    category: "Cold Beverages",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 70, costPrice: 15 }],
  },
  {
    name: "Grilled Cheese Sandwich",
    category: "Snacks & Bites",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 110, costPrice: 35 }],
  },
  {
    name: "Peri Peri French Fries",
    category: "Snacks & Bites",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80",
    prices: [
      { variant: "Regular", price: 90, costPrice: 25 },
      { variant: "Large", price: 130, costPrice: 38 },
    ],
  },
  {
    name: "Classic Veg Burger",
    category: "Snacks & Bites",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 100, costPrice: 32 }],
  },
  {
    name: "Chicken Club Sandwich",
    category: "Snacks & Bites",
    isVeg: false,
    image: "https://images.unsplash.com/photo-1567234669003-dce7a7a88821?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 160, costPrice: 55 }],
  },
  {
    name: "Walnut Chocolate Brownie",
    category: "Bakery & Desserts",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 95, costPrice: 30 }],
  },
  {
    name: "Blueberry Cheesecake Slice",
    category: "Bakery & Desserts",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 170, costPrice: 60 }],
  },
  {
    name: "Butter Croissant",
    category: "Bakery & Desserts",
    isVeg: true,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=500&q=80",
    prices: [{ variant: "Regular", price: 85, costPrice: 25 }],
  },
];

if ((await Category.countDocuments()) === 0) {
  const cats = await Category.insertMany([
    { name: "Hot Beverages", description: "Espresso, Tea & Hot Classics", sortOrder: 1, active: true },
    { name: "Cold Beverages", description: "Iced Coffees, Shakes & Coolers", sortOrder: 2, active: true },
    { name: "Snacks & Bites", description: "Sandwiches, Burgers & Fries", sortOrder: 3, active: true },
    { name: "Bakery & Desserts", description: "Freshly Baked Cakes & Brownies", sortOrder: 4, active: true },
  ]);
  const catMap = Object.fromEntries(cats.map((c) => [c.name, c._id]));

  for (const item of menuData) {
    const product = await Product.create({
      name: item.name,
      category: catMap[item.category],
      image: item.image,
      isVeg: item.isVeg,
      available: true,
    });
    await Price.insertMany(
      item.prices.map((pr) => ({
        product: product._id,
        variant: pr.variant,
        price: pr.price,
        costPrice: pr.costPrice,
        active: true,
      }))
    );
  }
  console.log("Seeded 4 categories, 15 menu items with images, and 21 price entries.");
} else {
  // Backfill images on existing seeded products if image is empty
  let updated = 0;
  for (const item of menuData) {
    const res = await Product.updateOne(
      { name: item.name, $or: [{ image: "" }, { image: { $exists: false } }] },
      { $set: { image: item.image } }
    );
    if (res.modifiedCount > 0) updated++;
  }
  console.log(`Updated images on ${updated} existing menu items.`);
}

process.exit(0);
