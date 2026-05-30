"use client";

import type { ICar } from "@/lib/types";

interface Props {
  cars: ICar[];
  onClear: () => void;
  onRemove: (id: string) => void;
  shortlistedId: string | null;
  onShortlist: (id: string) => void;
}

type RowKey = "price" | "safetyRating" | "mileage" | "seatingCapacity" | "avgRating";

const ROWS: { key: RowKey; label: string; suffix?: string; higherBetter: boolean }[] = [
  { key: "price", label: "Price", suffix: "", higherBetter: false },
  { key: "safetyRating", label: "Safety Rating", suffix: "/5", higherBetter: true },
  { key: "mileage", label: "Mileage", suffix: " kmpl", higherBetter: true },
  { key: "seatingCapacity", label: "Seating", suffix: " seats", higherBetter: false },
  { key: "avgRating", label: "User Rating", suffix: "/5", higherBetter: true },
];

function formatValue(car: ICar, key: RowKey): string {
  const val = car[key];
  if (key === "price") return `₹${(val as number).toLocaleString("en-IN")}`;
  return `${val}`;
}

function isBest(car: ICar, key: RowKey, cars: ICar[]): boolean {
  const val = car[key] as number;
  const row = ROWS.find((r) => r.key === key)!;
  return row.higherBetter
    ? val === Math.max(...cars.map((c) => c[key] as number))
    : val === Math.min(...cars.map((c) => c[key] as number));
}

export default function CompareView({ cars, onClear, onRemove, shortlistedId, onShortlist }: Props) {
  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-slate-800">
          Comparing {cars.length} {cars.length === 1 ? "car" : "cars"}
        </h2>
        <button
          onClick={onClear}
          className="text-sm text-red-500 hover:text-red-700 font-medium"
        >
          Clear all
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse bg-white rounded-xl shadow-sm border border-slate-200">
          <thead>
            <tr>
              <th className="p-3 text-left text-sm font-medium text-slate-500 border-b border-slate-200 bg-slate-50 w-36">
                Attribute
              </th>
              {cars.map((car) => (
                <th
                  key={car._id}
                  className="p-3 text-center border-b border-slate-200 bg-slate-50 min-w-[160px]"
                >
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {car.make} {car.model}
                    </span>
                    <button
                      onClick={() => onRemove(car._id)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                      title="Remove"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{car.variant}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key}>
                <td className="p-3 text-sm font-medium text-slate-600 border-b border-slate-100 bg-slate-50/50">
                  {row.label}
                </td>
                {cars.map((car) => {
                  const best = isBest(car, row.key, cars);
                  return (
                    <td
                      key={car._id}
                      className={`p-3 text-center text-sm border-b border-slate-100 ${
                        best ? "text-green-600 font-semibold" : "text-slate-700"
                      }`}
                    >
                      {formatValue(car, row.key)}{row.suffix}
                      {best && (
                        <span className="ml-1 text-xs text-green-500">★</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <td className="p-3 border-b border-slate-100 bg-slate-50/50" />
              {cars.map((car) => {
                const isShortlisted = shortlistedId === car._id;
                return (
                  <td
                    key={car._id}
                    className="p-3 text-center border-b border-slate-100"
                  >
                    <button
                      onClick={() => onShortlist(car._id)}
                      className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                        isShortlisted
                          ? "bg-emerald-600 text-white cursor-default"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                      }`}
                    >
                      {isShortlisted ? "Shortlisted \u2713" : "Shortlist this car"}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
