import type { Listing } from "@/lib/types";
import { dataWarnings } from "@/lib/warnings";

export function Warnings({ listing }: { listing: Listing }) {
  const warnings = dataWarnings(listing);
  if (warnings.length === 0) return null;
  return (
    <div className="warnings">
      <strong>Check first</strong>
      <ul>{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
    </div>
  );
}
