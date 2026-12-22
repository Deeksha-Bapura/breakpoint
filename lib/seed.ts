import type { Listing } from "./types";

export interface SeedRow {
  id: string; address: string; city: string; state: string; zip: string; property_type: string;
  beds: number | null; baths: number | null; sqft: number | null; year_built: number | null;
  list_price: number | null; arv_estimate: number | null; repair_estimate: number | null;
  rent_estimate_monthly: number | null; days_listed: number | null; status: string; source: string;
}

export const toListing = (row: SeedRow): Listing => ({
  id: row.id,
  address: row.address,
  city: row.city,
  state: row.state,
  zip: row.zip,
  propertyType: row.property_type,
  beds: row.beds,
  baths: row.baths,
  sqft: row.sqft,
  yearBuilt: row.year_built,
  listPrice: row.list_price,
  arv: row.arv_estimate,
  repairs: row.repair_estimate,
  rent: row.rent_estimate_monthly,
  daysListed: row.days_listed,
  status: row.status,
  source: row.source,
});
