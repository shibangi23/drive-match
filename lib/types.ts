export interface IReview {
  rating: number;
  comment?: string;
  pros?: string[];
  cons?: string[];
  author?: string;
  date?: Date;
}

export interface ICar {
  _id: string;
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

export interface PreferenceForm {
  budgetMax: number;
  budgetMin?: number;
  fuelType?: string;
  bodyType?: string;
  transmission?: string;
  usage: "city" | "highway" | "mixed";
  priority: "safety" | "mileage" | "performance" | "features" | "balanced";
  seatingCapacity?: number;
}

export interface ScoreBreakdown {
  priceScore: number;
  mileageScore: number;
  safetyScore: number;
  powerScore: number;
  featureScore: number;
  ratingScore: number;
}

export interface ScoredCar {
  car: ICar;
  score: number;
  breakdown: ScoreBreakdown;
}

export interface RecommendResponse {
  recommendations: ScoredCar[];
  totalCarsConsidered: number;
  filtersApplied: string[];
}
