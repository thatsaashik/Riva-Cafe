import mongoose from "mongoose";

let cachedPromise = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI environment variable is not configured");
  }
  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(process.env.MONGODB_URI)
      .then((conn) => {
        console.log("MongoDB connected");
        return conn;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }
  return cachedPromise;
}
