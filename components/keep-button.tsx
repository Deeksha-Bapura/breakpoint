"use client";

import { SHORTLIST_SIZE } from "@/lib/types";
import { useApp } from "./state";

export function KeepButton({ listingId }: { listingId: string }) {
  const { kept, decide } = useApp();
  const isKept = kept.some((d) => d.listingId === listingId);
  const isFull = kept.length >= SHORTLIST_SIZE;
  if (isKept) {
    return <button type="button" className="button kept" onClick={() => decide(listingId, null)}>Remove from shortlist</button>;
  }
  return (
    <button type="button" className="button primary" disabled={isFull} onClick={() => decide(listingId, "keep")}>
      {isFull ? "Shortlist is full" : "Add to shortlist"}
    </button>
  );
}
