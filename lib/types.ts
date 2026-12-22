export type Strategy = "flip" | "rent";

/** Any number can be missing. Missing means "cannot judge", never zero. */
export interface Listing {
  id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  propertyType: string;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  yearBuilt: number | null;
  listPrice: number | null;
  arv: number | null;
  repairs: number | null;
  rent: number | null;
  daysListed: number | null;
  status: string;
  source: string;
}

export type Verdict = "keep" | "pass";

export interface Decision {
  listingId: string;
  verdict: Verdict;
  strategy: Strategy;
}

export const SHORTLIST_SIZE = 3;
