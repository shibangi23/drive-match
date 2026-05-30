import type { ICar } from "@/lib/types";

interface UserPrefs {
  budget: number;
  fuelType: string;
  familySize: number;
  safetyImportance: number;
  mileageImportance: number;
}

export function generateReasons(car: ICar, prefs: UserPrefs): string[] {
  const reasons: string[] = [];

  if (car.price <= prefs.budget) {
    const savings = prefs.budget - car.price;
    if (savings >= 100000) {
      reasons.push(
        `₹${savings.toLocaleString("en-IN")} under your budget`
      );
    } else {
      reasons.push("Fits within your budget");
    }
  }

  if (
    prefs.fuelType &&
    car.fuelType.toLowerCase() === prefs.fuelType.toLowerCase()
  ) {
    reasons.push(`Matches your preferred fuel type (${car.fuelType})`);
  }

  const neededSeats = Math.min(Math.max(prefs.familySize + 1, 2), 10);
  if (car.seatingCapacity >= neededSeats) {
    reasons.push(
      `Seats ${car.seatingCapacity} — comfortable for your family of ${prefs.familySize}`
    );
  }

  if (prefs.safetyImportance >= 3) {
    if (car.safetyRating >= 4) {
      reasons.push(
        `${car.safetyRating}/5 Safety Rating — top-tier protection`
      );
    } else if (car.safetyRating >= 3) {
      reasons.push(`${car.safetyRating}/5 Safety Rating`);
    }
  }

  if (prefs.mileageImportance >= 3) {
    if (car.mileage >= 18) {
      reasons.push(`${car.mileage} kmpl — excellent mileage`);
    } else if (car.mileage >= 14) {
      reasons.push(`${car.mileage} kmpl — good mileage`);
    } else {
      reasons.push(`${car.mileage} kmpl mileage`);
    }
  }

  if (
    prefs.familySize >= 4 &&
    (car.bodyType === "SUV" || car.bodyType === "MUV")
  ) {
    reasons.push(`${car.bodyType} body type — spacious for the whole family`);
  }

  if (car.avgRating >= 4) {
    reasons.push(`Loved by owners — ${car.avgRating}/5 user rating`);
  }

  return reasons;
}
