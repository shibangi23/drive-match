import { ICar, PreferenceForm, ScoredCar, ScoreBreakdown } from "./types";

function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0.5;
  return (value - min) / (max - min);
}

function getWeights(
  priority: PreferenceForm["priority"],
  usage: PreferenceForm["usage"]
): Record<keyof ScoreBreakdown, number> {
  const base: Record<string, Record<keyof ScoreBreakdown, number>> = {
    safety: { priceScore: 0.15, mileageScore: 0.15, safetyScore: 0.35, powerScore: 0.1, featureScore: 0.1, ratingScore: 0.15 },
    mileage: { priceScore: 0.15, mileageScore: 0.35, safetyScore: 0.15, powerScore: 0.1, featureScore: 0.1, ratingScore: 0.15 },
    performance: { priceScore: 0.1, mileageScore: 0.1, safetyScore: 0.15, powerScore: 0.35, featureScore: 0.1, ratingScore: 0.2 },
    features: { priceScore: 0.1, mileageScore: 0.1, safetyScore: 0.15, powerScore: 0.1, featureScore: 0.35, ratingScore: 0.2 },
    balanced: { priceScore: 0.2, mileageScore: 0.2, safetyScore: 0.2, powerScore: 0.15, featureScore: 0.1, ratingScore: 0.15 },
  };

  const weights = { ...base[priority] };

  if (usage === "city") {
    weights.mileageScore += 0.08;
    weights.powerScore -= 0.08;
  } else if (usage === "highway") {
    weights.powerScore += 0.08;
    weights.mileageScore -= 0.08;
  }

  return weights;
}

function calculatePriceScore(price: number, min: number, max: number): number {
  if (price < min) return Math.max(0, 1 - (min - price) / min);
  if (price > max) return Math.max(0, 1 - (price - max) / max);
  const mid = (min + max) / 2;
  const distFromMid = Math.abs(price - mid);
  const halfRange = (max - min) / 2;
  return 1 - distFromMid / (halfRange || 1);
}

export function getRecommendations(
  cars: ICar[],
  preferences: PreferenceForm
): ScoredCar[] {
  if (cars.length === 0) return [];

  const { budgetMin = 0, budgetMax } = preferences;

  const maxPrice = Math.max(...cars.map((c) => c.price));
  const minPrice = Math.min(...cars.map((c) => c.price));
  const maxMileage = Math.max(...cars.map((c) => c.mileage));
  const minMileage = Math.min(...cars.map((c) => c.mileage));
  const maxSafety = Math.max(...cars.map((c) => c.safetyRating));
  const minSafety = Math.min(...cars.map((c) => c.safetyRating));
  const maxPower = Math.max(...cars.map((c) => c.power ?? 0));
  const minPower = Math.min(...cars.map((c) => c.power ?? 0));
  const maxFeatures = Math.max(...cars.map((c) => c.features.length));
  const minFeatures = Math.min(...cars.map((c) => c.features.length));
  const maxRating = Math.max(...cars.map((c) => c.avgRating));
  const minRating = Math.min(...cars.map((c) => c.avgRating));

  const weights = getWeights(preferences.priority, preferences.usage);

  const scored = cars.map((car) => {
    const priceScore = calculatePriceScore(car.price, budgetMin, budgetMax);
    const mileageScore = normalize(car.mileage, minMileage, maxMileage);
    const safetyScore = normalize(car.safetyRating, minSafety, maxSafety);
    const powerScore = normalize(car.power ?? 0, minPower, maxPower);
    const featureScore = normalize(car.features.length, minFeatures, maxFeatures);
    const ratingScore = normalize(car.avgRating, minRating, maxRating);

    const breakdown: ScoreBreakdown = {
      priceScore,
      mileageScore,
      safetyScore,
      powerScore,
      featureScore,
      ratingScore,
    };

    const score =
      weights.priceScore * priceScore +
      weights.mileageScore * mileageScore +
      weights.safetyScore * safetyScore +
      weights.powerScore * powerScore +
      weights.featureScore * featureScore +
      weights.ratingScore * ratingScore;

    return { car, score, breakdown };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3);
}
