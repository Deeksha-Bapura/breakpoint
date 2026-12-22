import type { Listing } from "@/lib/types";

const show = (value: number | null, unit: string) => (value === null ? `unknown ${unit}` : `${value.toLocaleString("en-US")} ${unit}`);

export const factsLine = (l: Listing) =>
  [l.city, l.propertyType, show(l.beds, "bed"), show(l.baths, "bath"), show(l.sqft, "sq ft")].join(", ");
