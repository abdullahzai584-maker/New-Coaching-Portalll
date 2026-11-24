import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) throw new Error("MONGODB_URI is not configured");

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalWithCache = globalThis as typeof globalThis & { mongoose?: MongooseCache };
const cached = globalWithCache.mongoose ?? { conn: null, promise: null };
globalWithCache.mongoose = cached;

export async function connectDb() {
  if (cached.conn) return cached.conn;
  cached.promise ??= mongoose.connect(MONGODB_URI, { bufferCommands: false });
  cached.conn = await cached.promise;
  return cached.conn;
}
