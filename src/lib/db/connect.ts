import mongoose from "mongoose";

// Cached on globalThis so dev hot reloads don't open a new pool every time.
const globalForMongo = globalThis as typeof globalThis & {
  mongoosePromise?: Promise<typeof mongoose>;
};

export default async function connectDB() {
  if (!globalForMongo.mongoosePromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set");

    globalForMongo.mongoosePromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 5000 })
      .catch((err) => {
        // Let the next request retry instead of caching the failure.
        globalForMongo.mongoosePromise = undefined;
        throw err;
      });
  }
  return globalForMongo.mongoosePromise;
}
