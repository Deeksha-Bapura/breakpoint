import type { Listing } from "./types";

/** Reasons to doubt a listing's data. They are shown to Maya and never change the ranking silently. */
export function dataWarnings(listing: Listing): string[] {
  const warnings: string[] = [];
  if (listing.status === "New" && (listing.daysListed ?? 0) >= 30) {
    warnings.push(`Marked "New" but listed ${listing.daysListed} days ago. Confirm it is still available.`);
  }
  if (listing.listPrice && listing.arv && listing.arv / listing.listPrice >= 1.75) {
    const above = Math.round((listing.arv / listing.listPrice - 1) * 100);
    warnings.push(`Repaired value is ${above}% above the asking price, which is unusually high. Check recent sales nearby.`);
  }
  if (listing.beds !== null && listing.baths !== null && listing.baths > listing.beds) {
    warnings.push(`Lists more baths (${listing.baths}) than beds (${listing.beds}). Check the record.`);
  }
  if (listing.sqft !== null && listing.sqft < 300) {
    warnings.push(`Lists only ${listing.sqft} square feet. Check the record.`);
  }
  return warnings;
}
