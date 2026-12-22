"use client";

import Link from "next/link";
import { evaluate, readNumbers, type Evaluation } from "@/lib/calc";
import { highestOffer } from "@/lib/explain";
import { percent, usd } from "@/lib/format";
import type { Decision, Listing } from "@/lib/types";
import { dataWarnings } from "@/lib/warnings";
import { useApp } from "./state";
import { Tape } from "./tape";

interface Deal {
  listing: Listing;
  decision: Decision;
  results: { flip: Evaluation; rent: Evaluation } | null;
  missing: string[];
}

const signed = (value: number) => (value >= 0 ? `${percent(value)} to spare` : `Fails by ${percent(-value)}`);
const offer = (e: Evaluation) => (e.breaks.price > 0 ? usd(highestOffer(e)) : "None works");

export function Shortlist() {
  const { kept, listings, assumptions, decide } = useApp();
  const deals = kept.flatMap((decision): Deal[] => {
    const listing = listings.find((l) => l.id === decision.listingId);
    if (!listing) return [];
    const numbers = readNumbers(listing);
    if ("missing" in numbers) return [{ listing, decision, results: null, missing: numbers.missing }];
    return [{
      listing,
      decision,
      results: { flip: evaluate(numbers, assumptions, "flip"), rent: evaluate(numbers, assumptions, "rent") },
      missing: [],
    }];
  });

  if (deals.length === 0) {
    return (
      <main className="wrap narrow">
        <h1>Your shortlist is empty</h1>
        <p>Keep up to three houses and they will line up here for comparison.</p>
        <Link href="/triage" className="button primary">Start 10-minute triage</Link>
      </main>
    );
  }

  const row = (label: string, read: (flip: Evaluation, rent: Evaluation) => string) => (
    <tr key={label}>
      <th scope="row">{label}</th>
      {deals.map(({ listing, results }) => <td key={listing.id}>{results ? read(results.flip, results.rent) : "Unknown"}</td>)}
    </tr>
  );
  const group = (label: string) => <tr key={label} className="group"><th scope="rowgroup" colSpan={deals.length + 1}>{label}</th></tr>;

  return (
    <main className="wrap">
      <h1>Your shortlist</h1>
      <p>Saved in this browser&apos;s workspace. Each house is shown both ways, whichever plan you kept it for.</p>
      <div className="compare-scroll" tabIndex={0} role="region" aria-label="Side-by-side comparison">
        <table className="compare">
          <thead>
            <tr>
              <td />
              {deals.map(({ listing, decision, results }) => (
                <th scope="col" key={listing.id}>
                  <Link href={`/listing/${listing.id}`}>{listing.address}</Link>
                  <span className="muted">{listing.city}, kept to {decision.strategy}</span>
                  {results && <Tape evaluation={results[decision.strategy]} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {row("Asking price", (f) => usd(f.numbers.price))}
            {row("Repairs", (f) => usd(f.numbers.repairs))}
            {group("If you flip it")}
            {row("Room for error in value", (f) => signed(f.cushion))}
            {row("Profit after costs", (f) => usd(f.flip.netProfit))}
            {row("Highest offer", offer)}
            {group("If you rent it")}
            {row("Room for error in rent", (_, r) => signed(r.cushion))}
            {row("Cap rate", (_, r) => percent(r.rent.capRate))}
            {row("Cash flow a month", (_, r) => usd(r.rent.monthlyCash))}
            {row("Cash-on-cash return", (_, r) => (r.rent.cashOnCash === null ? "No cash in" : percent(r.rent.cashOnCash)))}
            {row("Highest rental offer", (_, r) => offer(r))}
            {group("Before you call")}
            <tr>
              <th scope="row">Check first</th>
              {deals.map(({ listing, missing }) => {
                const notes = [...missing.map((name) => `Missing ${name}.`), ...dataWarnings(listing)];
                return <td key={listing.id} className="notes">{notes.length ? notes.join(" ") : "Nothing unusual in the data"}</td>;
              })}
            </tr>
            <tr>
              <th scope="row"><span className="sr-only">Remove</span></th>
              {deals.map(({ listing }) => (
                <td key={listing.id}>
                  <button type="button" className="link" aria-label={`Remove ${listing.address}`} onClick={() => decide(listing.id, null)}>Remove</button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
