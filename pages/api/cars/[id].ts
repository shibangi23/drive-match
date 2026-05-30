import type { NextApiRequest, NextApiResponse } from "next";
import mongoose from "mongoose";
import { connectDB } from "../../../lib/db-connect";
import Car from "../../../models/Car";
import type { ICar } from "../../../lib/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ICar | { error: string }>
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;

  if (!id || typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid car ID" });
  }

  try {
    await connectDB();

    const car = await Car.findById(id).lean();

    if (!car) {
      return res.status(404).json({ error: "Car not found" });
    }

    const serialized = { ...car, _id: car._id.toString() } as ICar;

    return res.status(200).json(serialized);
  } catch (err) {
    console.error("Car fetch error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
