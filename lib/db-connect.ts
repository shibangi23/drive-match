import mongoose from "mongoose";

declare global {
  // eslint-disable-next-line no-var
  var _mongoosePromise: Promise<typeof mongoose> | undefined;
}

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/drivematch";

if (!MONGO_URI) {
  throw new Error("MONGO_URI environment variable is not defined");
}

let cached = global._mongoosePromise;

export async function connectDB(): Promise<typeof mongoose> {
  if (cached) {
    return cached;
  }

  cached = mongoose.connect(MONGO_URI);
  global._mongoosePromise = cached;
  return cached;
}
