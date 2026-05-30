"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import type { ScoredCar, ICar } from "@/lib/types";
import CompareView from "@/components/CompareView";
import { generateReasons } from "@/components/generate-reasons";

const FUEL_TYPES = ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"] as const;

const IMPORTANCE_LABELS: Record<number, string> = {
  1: "Not Important",
  2: "Slightly Important",
  3: "Moderately Important",
  4: "Very Important",
  5: "Extremely Important",
};

interface FormErrors {
  budget?: string;
  fuelType?: string;
  familySize?: string;
  safetyImportance?: string;
  mileageImportance?: string;
}

function computePriority(safety: number, mileage: number): string {
  if (safety > mileage) return "safety";
  if (mileage > safety) return "mileage";
  return "balanced";
}

export default function OnboardingPage() {
  const [budget, setBudget] = useState("");
  const [fuelType, setFuelType] = useState("");
  const [familySize, setFamilySize] = useState("");
  const [safetyImportance, setSafetyImportance] = useState(0);
  const [mileageImportance, setMileageImportance] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [recommendations, setRecommendations] = useState<ScoredCar[]>([]);
  const [selectedCarIds, setSelectedCarIds] = useState<Set<string>>(new Set());
  const [shortlistedId, setShortlistedId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (recommendations.length > 0) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [recommendations]);

  useEffect(() => {
    if (selectedCarIds.size >= 2) {
      compareRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedCarIds.size]);

  useEffect(() => {
    if (shortlistedId) {
      summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [shortlistedId]);

  function validate(): FormErrors {
    const errs: FormErrors = {};

    const budgetNum = Number(budget);
    if (!budget || isNaN(budgetNum) || budgetNum < 100000) {
      errs.budget = "Enter a budget of at least ₹1,00,000";
    }

    if (!fuelType) {
      errs.fuelType = "Select your preferred fuel type";
    }

    const familyNum = Number(familySize);
    if (!familySize || isNaN(familyNum) || familyNum < 1 || familyNum > 10) {
      errs.familySize = "Enter a family size between 1 and 10";
    }

    if (safetyImportance < 1 || safetyImportance > 5) {
      errs.safetyImportance = "Rate safety importance (1-5)";
    }

    if (mileageImportance < 1 || mileageImportance > 5) {
      errs.mileageImportance = "Rate mileage importance (1-5)";
    }

    return errs;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setApiError("");
    setRecommendations([]);
    setSelectedCarIds(new Set());
    setShortlistedId(null);

    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    setSubmitted(true);
    setLoading(true);

    const priority = computePriority(safetyImportance, mileageImportance);
    const seatingCapacity = Math.min(Math.max(Number(familySize) + 1, 2), 10);

    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budgetMax: Number(budget),
          fuelType,
          seatingCapacity,
          priority,
          usage: "mixed",
        }),
      });

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error || "Something went wrong");
      }

      const data = await res.json();
      setRecommendations(data.recommendations ?? []);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to get recommendations");
    } finally {
      setLoading(false);
    }
  }

  function toggleCar(id: string) {
    setSelectedCarIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (next.size >= 3) return prev;
        next.add(id);
      }
      return next;
    });
  }

  const selectedCars: ICar[] = recommendations
    .filter((r) => selectedCarIds.has(r.car._id))
    .map((r) => r.car);

  function ImportanceSelector({
    label,
    value,
    onChange,
    error,
  }: {
    label: string;
    value: number;
    onChange: (v: number) => void;
    error?: string;
  }) {
    return (
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">{label}</label>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-all ${
                value === num
                  ? "bg-blue-600 text-white border-blue-600 shadow-md scale-105"
                  : "bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:bg-blue-50"
              }`}
            >
              {num}
            </button>
          ))}
        </div>
        {value > 0 && (
          <p className="text-xs text-slate-500 mt-1">{IMPORTANCE_LABELS[value]}</p>
        )}
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-800">
            Find Your Perfect Car
          </h1>
          <p className="text-slate-500 mt-2 text-sm sm:text-base">
            Tell us about your needs and we&apos;ll match you with the ideal vehicle.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8 space-y-6"
        >
          <div>
            <label
              htmlFor="budget"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Budget (₹)
            </label>
            <input
              id="budget"
              type="number"
              min={100000}
              step={50000}
              placeholder="e.g. 1500000"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className={`w-full px-4 py-2.5 rounded-lg border text-sm outline-none transition-colors ${
                errors.budget
                  ? "border-red-400 ring-2 ring-red-100"
                  : "border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              }`}
            />
            {errors.budget && (
              <p className="text-xs text-red-500 mt-1">{errors.budget}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="fuelType"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Preferred Fuel Type
            </label>
            <select
              id="fuelType"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              className={`w-full px-4 py-2.5 rounded-lg border text-sm outline-none bg-white transition-colors ${
                errors.fuelType
                  ? "border-red-400 ring-2 ring-red-100"
                  : "border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              }`}
            >
              <option value="">Select fuel type</option>
              {FUEL_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
            {errors.fuelType && (
              <p className="text-xs text-red-500 mt-1">{errors.fuelType}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="familySize"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Family Size
            </label>
            <input
              id="familySize"
              type="number"
              min={1}
              max={10}
              placeholder="e.g. 4"
              value={familySize}
              onChange={(e) => setFamilySize(e.target.value)}
              className={`w-full px-4 py-2.5 rounded-lg border text-sm outline-none transition-colors ${
                errors.familySize
                  ? "border-red-400 ring-2 ring-red-100"
                  : "border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              }`}
            />
            {errors.familySize && (
              <p className="text-xs text-red-500 mt-1">{errors.familySize}</p>
            )}
          </div>

          <ImportanceSelector
            label="How important is safety?"
            value={safetyImportance}
            onChange={setSafetyImportance}
            error={errors.safetyImportance}
          />

          <ImportanceSelector
            label="How important is mileage?"
            value={mileageImportance}
            onChange={setMileageImportance}
            error={errors.mileageImportance}
          />

          {apiError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600">
              {apiError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-all bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Finding your perfect car...
              </>
            ) : (
              "Find My Car"
            )}
          </button>
        </form>

        {submitted && (
          <div ref={resultsRef} className="mt-10 space-y-6">
            {recommendations.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-800">
                    Recommended Cars
                  </h2>
                  <span className="text-sm text-slate-500">
                    {selectedCarIds.size}/3 selected for comparison
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {recommendations.map(({ car, score }) => {
                    const selected = selectedCarIds.has(car._id);
                    const reasons = generateReasons(car, {
                      budget: Number(budget),
                      fuelType,
                      familySize: Number(familySize),
                      safetyImportance,
                      mileageImportance,
                    });
                    return (
                      <div
                        key={car._id}
                        className={`relative bg-white rounded-xl border-2 transition-all p-4 ${
                          selected
                            ? "border-blue-500 shadow-md"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {car.imageUrl && (
                          <img
                            src={car.imageUrl}
                            alt={`${car.make} ${car.model}`}
                            className="w-full h-36 object-contain rounded-lg bg-slate-50 mb-3"
                          />
                        )}
                        <h3 className="font-semibold text-slate-800">
                          {car.make} {car.model}
                        </h3>
                        <p className="text-xs text-slate-400 mb-2">{car.variant}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 mb-3">
                          <span>₹{car.price.toLocaleString("en-IN")}</span>
                          <span>{car.fuelType}</span>
                          <span>{car.bodyType}</span>
                          <span>{car.seatingCapacity} seats</span>
                        </div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs text-slate-400">
                            Score: {(score * 100).toFixed(0)}%
                          </span>
                          <button
                            onClick={() => toggleCar(car._id)}
                            disabled={!selected && selectedCarIds.size >= 3}
                            className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                              selected
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
                            }`}
                          >
                            {selected ? "Selected" : "Compare"}
                          </button>
                        </div>
                        {reasons.length > 0 && (
                          <div className="border-t border-slate-100 pt-3">
                            <p className="text-xs font-medium text-slate-500 mb-2">
                              Why this car?
                            </p>
                            <ul className="space-y-1.5">
                              {reasons.map((r, i) => (
                                <li
                                  key={i}
                                  className="text-xs text-slate-600 flex items-start gap-1.5"
                                >
                                  <span className="text-green-500 mt-0.5 shrink-0">
                                    ✓
                                  </span>
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {selectedCars.length >= 2 && (
                  <div ref={compareRef}>
                    <CompareView
                      cars={selectedCars}
                      onClear={() => { setSelectedCarIds(new Set()); setShortlistedId(null); }}
                      onRemove={(id) => toggleCar(id)}
                      shortlistedId={shortlistedId}
                      onShortlist={(id) => setShortlistedId(shortlistedId === id ? null : id)}
                    />
                  </div>
                )}

                {shortlistedId && (() => {
                  const entry = recommendations.find((r) => r.car._id === shortlistedId);
                  if (!entry) return null;
                  const { car, score } = entry;
                  const pct = (score * 100).toFixed(0);
                  const reasons = generateReasons(car, {
                    budget: Number(budget),
                    fuelType,
                    familySize: Number(familySize),
                    safetyImportance,
                    mileageImportance,
                  });
                  return (
                    <div ref={summaryRef} className="bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 rounded-xl p-6 space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                            Your Shortlist
                          </p>
                          <h3 className="text-xl font-bold text-slate-800 mt-1">
                            {car.make} {car.model}
                          </h3>
                          <p className="text-sm text-slate-500">{car.variant}</p>
                        </div>
                        <button
                          onClick={() => setShortlistedId(null)}
                          className="text-xs text-slate-400 hover:text-slate-600"
                        >
                          Change
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                        <span className="font-medium">₹{car.price.toLocaleString("en-IN")}</span>
                        <span>{car.fuelType}</span>
                        <span>{car.bodyType}</span>
                        <span>{car.seatingCapacity} seats</span>
                      </div>

                      {reasons.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-slate-600 mb-2">Key Strengths</p>
                          <ul className="space-y-1.5">
                            {reasons.map((r, i) => (
                              <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                                <span className="text-emerald-500 mt-0.5 shrink-0">&#10003;</span>
                                {r}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div>
                        <p className="text-xs font-medium text-slate-600 mb-2">Match Confidence</p>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-sm font-bold text-emerald-600">{pct}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}

            {recommendations.length === 0 && !loading && (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                <div className="text-4xl mb-3">🚗</div>
                <h3 className="text-lg font-semibold text-slate-700 mb-1">
                  No cars match your preferences
                </h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Try increasing your budget or adjusting your preferences — 
                  we could not find any cars that fit your current criteria.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
