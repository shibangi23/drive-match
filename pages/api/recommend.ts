import type { NextApiRequest, NextApiResponse } from "next";
import { connectDB } from "../../lib/db-connect";
import Car from "../../models/Car";
import { getRecommendations } from "../../lib/scoring-engine";
import type { PreferenceForm, RecommendResponse } from "../../lib/types";

type ValidFuel = "Petrol" | "Diesel" | "CNG" | "Electric" | "Hybrid";
type ValidBody = "Hatchback" | "Sedan" | "SUV" | "MUV";
type ValidTransmission = "Manual" | "AMT" | "Automatic" | "CVT" | "DCT";
type ValidUsage = "city" | "highway" | "mixed";
type ValidPriority = "safety" | "mileage" | "performance" | "features" | "balanced";

const VALID_FUELS: ValidFuel[] = ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"];
const VALID_BODIES: ValidBody[] = ["Hatchback", "Sedan", "SUV", "MUV"];
const VALID_TRANSMISSIONS: ValidTransmission[] = ["Manual", "AMT", "Automatic", "CVT", "DCT"];
const VALID_USAGES: ValidUsage[] = ["city", "highway", "mixed"];
const VALID_PRIORITIES: ValidPriority[] = ["safety", "mileage", "performance", "features", "balanced"];

interface ValidationError {
  field: string;
  message: string;
}

function validate(body: Record<string, unknown>): { data?: PreferenceForm; errors: ValidationError[] } {
  const errors: ValidationError[] = [];

  const budgetMax = Number(body.budgetMax);
  if (!budgetMax || budgetMax <= 0 || !Number.isFinite(budgetMax)) {
    errors.push({ field: "budgetMax", message: "budgetMax is required and must be a positive number" });
  }

  if (body.budgetMin !== undefined && body.budgetMin !== "") {
    const min = Number(body.budgetMin);
    if (!Number.isFinite(min) || min < 0) {
      errors.push({ field: "budgetMin", message: "budgetMin must be a non-negative number" });
    }
  }

  if (body.fuelType !== undefined && body.fuelType !== "") {
    if (!VALID_FUELS.includes(body.fuelType as ValidFuel)) {
      errors.push({ field: "fuelType", message: `fuelType must be one of: ${VALID_FUELS.join(", ")}` });
    }
  }

  if (body.bodyType !== undefined && body.bodyType !== "") {
    if (!VALID_BODIES.includes(body.bodyType as ValidBody)) {
      errors.push({ field: "bodyType", message: `bodyType must be one of: ${VALID_BODIES.join(", ")}` });
    }
  }

  if (body.transmission !== undefined && body.transmission !== "") {
    if (!VALID_TRANSMISSIONS.includes(body.transmission as ValidTransmission)) {
      errors.push({ field: "transmission", message: `transmission must be one of: ${VALID_TRANSMISSIONS.join(", ")}` });
    }
  }

  if (!body.usage || !VALID_USAGES.includes(body.usage as ValidUsage)) {
    errors.push({ field: "usage", message: `usage is required and must be one of: ${VALID_USAGES.join(", ")}` });
  }

  if (!body.priority || !VALID_PRIORITIES.includes(body.priority as ValidPriority)) {
    errors.push({ field: "priority", message: `priority is required and must be one of: ${VALID_PRIORITIES.join(", ")}` });
  }

  if (body.seatingCapacity !== undefined && body.seatingCapacity !== "") {
    const sc = Number(body.seatingCapacity);
    if (!Number.isInteger(sc) || sc < 2 || sc > 10) {
      errors.push({ field: "seatingCapacity", message: "seatingCapacity must be an integer between 2 and 10" });
    }
  }

  if (errors.length > 0) return { errors };

  return {
    data: {
      budgetMax,
      budgetMin: body.budgetMin ? Number(body.budgetMin) : undefined,
      fuelType: (body.fuelType as ValidFuel) || undefined,
      bodyType: (body.bodyType as ValidBody) || undefined,
      transmission: (body.transmission as ValidTransmission) || undefined,
      usage: body.usage as ValidUsage,
      priority: body.priority as ValidPriority,
      seatingCapacity: body.seatingCapacity ? Number(body.seatingCapacity) : undefined,
    },
    errors: [],
  };
}

function buildQuery(preferences: PreferenceForm): Record<string, unknown> {
  const query: Record<string, unknown> = {};

  query.price = { $lte: preferences.budgetMax };
  if (preferences.budgetMin) {
    (query.price as Record<string, unknown>).$gte = preferences.budgetMin;
  }
  if (preferences.fuelType) query.fuelType = preferences.fuelType;
  if (preferences.bodyType) query.bodyType = preferences.bodyType;
  if (preferences.transmission) query.transmission = preferences.transmission;
  if (preferences.seatingCapacity) query.seatingCapacity = preferences.seatingCapacity;

  return query;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<RecommendResponse | { error: string; details?: ValidationError[] }>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { data: preferences, errors } = validate(req.body);

  if (errors.length > 0) {
    return res.status(400).json({ error: "Validation failed", details: errors });
  }

  try {
    await connectDB();

    const query = buildQuery(preferences!);
    const filtersApplied = Object.keys(query).map((k) => {
      if (k === "price") return `price ${JSON.stringify(query[k])}`;
      return `${k}: ${query[k]}`;
    });

    let cars = await Car.find(query).lean();

    if (cars.length === 0) {
      delete query.seatingCapacity;
      cars = await Car.find(query).lean();
    }
    if (cars.length === 0) {
      delete query.transmission;
      cars = await Car.find(query).lean();
    }
    if (cars.length === 0) {
      delete query.bodyType;
      cars = await Car.find(query).lean();
    }
    if (cars.length === 0) {
      delete query.fuelType;
      cars = await Car.find(query).lean();
    }
    if (cars.length === 0) {
      const priceQuery = query.price as Record<string, number>;
      const expandedMax = Math.round(priceQuery.$lte * 1.2);
      priceQuery.$lte = expandedMax;
      if (priceQuery.$gte) {
        priceQuery.$gte = Math.round(priceQuery.$gte * 0.8);
      }
      cars = await Car.find(query).lean();
    }

    const serialized = cars.map((c) => ({
      ...c,
      _id: c._id.toString(),
    })) as any;

    const recommendations = getRecommendations(serialized, preferences!);

    return res.status(200).json({
      recommendations,
      totalCarsConsidered: serialized.length,
      filtersApplied,
    });
  } catch (err) {
    console.error("Recommendation error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
