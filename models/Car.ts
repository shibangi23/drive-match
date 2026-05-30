import mongoose, { Schema, Document, Model } from "mongoose";

export interface IReview {
  rating: number;
  comment?: string;
  pros?: string[];
  cons?: string[];
  author?: string;
  date?: Date;
}

export interface ICarDoc extends Omit<Document, "model"> {
  make: string;
  model: string;
  variant: string;
  year: number;
  price: number;
  fuelType: string;
  transmission: string;
  bodyType: string;
  seatingCapacity: number;
  engineCC?: number;
  mileage: number;
  safetyRating: number;
  power?: number;
  torque?: number;
  bootSpace?: number;
  groundClearance?: number;
  fuelTankCapacity?: number;
  features: string[];
  avgRating: number;
  reviewCount: number;
  userReviews: IReview[];
  imageUrl: string;
}

const reviewSchema = new Schema<IReview>({
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  pros: { type: [String], default: [] },
  cons: { type: [String], default: [] },
  author: { type: String, default: "Anonymous" },
  date: { type: Date, default: Date.now },
});

const carSchema = new Schema<ICarDoc>(
  {
    make: { type: String, required: true, index: true },
    model: { type: String, required: true },
    variant: { type: String, required: true },
    year: { type: Number, required: true },
    price: { type: Number, required: true, index: true },
    fuelType: {
      type: String,
      required: true,
      enum: ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"],
    },
    transmission: {
      type: String,
      required: true,
      enum: ["Manual", "AMT", "Automatic", "CVT", "DCT"],
    },
    bodyType: {
      type: String,
      required: true,
      enum: ["Hatchback", "Sedan", "SUV", "MUV", "Coupe", "Convertible", "Pickup"],
    },
    seatingCapacity: { type: Number, required: true },
    engineCC: { type: Number },
    mileage: { type: Number, required: true },
    safetyRating: { type: Number, min: 0, max: 5, default: 0 },
    power: { type: Number },
    torque: { type: Number },
    bootSpace: { type: Number },
    groundClearance: { type: Number },
    fuelTankCapacity: { type: Number },
    features: { type: [String], default: [] },
    avgRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    userReviews: { type: [reviewSchema], default: [] },
    imageUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

carSchema.index({ fuelType: 1, bodyType: 1 });
carSchema.index({ make: 1, model: 1 });

const Car: Model<ICarDoc> =
  mongoose.models.Car || mongoose.model<ICarDoc>("Car", carSchema);

export default Car;
