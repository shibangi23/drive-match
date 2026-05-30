import type { NextApiRequest, NextApiResponse } from "next";
import { connectDB } from "../../../lib/db-connect";
import Car from "../../../models/Car";
import type { ICar } from "../../../lib/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ cars: ICar[]; total: number } | { error: string }>
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    await connectDB();

    const {
      page = "1",
      limit = "20",
      make,
      bodyType,
      fuelType,
      minPrice,
      maxPrice,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 20));

    const filter: Record<string, unknown> = {};
    if (make) filter.make = make;
    if (bodyType) filter.bodyType = bodyType;
    if (fuelType) filter.fuelType = fuelType;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) (filter.price as Record<string, unknown>).$gte = parseInt(minPrice as string, 10);
      if (maxPrice) (filter.price as Record<string, unknown>).$lte = parseInt(maxPrice as string, 10);
    }

    const [cars, total] = await Promise.all([
      Car.find(filter).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
      Car.countDocuments(filter),
    ]);

    const serialized = cars.map((c) => ({
      ...c,
      _id: c._id.toString(),
    })) as ICar[];

    return res.status(200).json({ cars: serialized, total });
  } catch (err) {
    console.error("Cars fetch error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
