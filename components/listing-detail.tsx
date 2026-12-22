"use client";

import Link from "next/link";
import { useState } from "react";
import { applyStress, evaluate, readNumbers, type Evaluation, type Numbers, type Stress } from "@/lib/calc";
import { explain, highestOffer, keyEstimate } from "@/lib/explain";
import { percent, usd } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { factsLine } from "./facts-line";
import { KeepButton } from "./keep-button";
import { MathTable } from "./math-table";
import { Skeptic } from "./skeptic";
import { useApp } from "./state";
import { Tape } from "./tape";
import { Warnings } from "./warnings";

export function ListingDetail({ id }: { id: string }) {
  const { listings, strategy } = useApp();
  const listing = listings.find((l) => l.id === id);
  if (!listing) {
    return (
      <main className="wrap narrow">
        <h1>Listing not found</h1>
        <p>It may have been removed. <Link href="/">Go back to all deals</Link>.</p>
      </main>
    );
  }
  const numbers = readNumbers(listing);
  return (
    <main className="wrap">
      <div className="detail-head">
        <div>
          <h1>{listing.address}</h1>
          <p className="muted">
            {factsLine(listing)}, built {listing.yearBuilt ?? "unknown"}. {listing.status}, {listing.daysListed ?? "unknown"} days listed. Source: {listing.source}.
          </p>
        </div>
        <KeepButton listingId={listing.id} />
      </div>
      {listing.status === "Pending" && <p className="notice">This house already has a sale pending, so it is left out of the top deals and triage.</p>}
      <Warnings listing={listing} />
      {"missing" in numbers
        ? <p className="notice">This deal cannot be judged. It is missing: {numbers.missing.join(", ")}.</p>
        : <StressTest key={`${id}-${strategy}`} listing={listing} numbers={numbers} />}
    </main>
  );
}

const CALM: Stress = { arv: 0, repairs: 0, rent: 0, price: 0 };

function StressTest({ listing, numbers }: { listing: Listing; numbers: Numbers }) {
  const { assumptions, strategy } = useApp();
  const [stress, setStress] = useState<Stress>(CALM);
  const original = evaluate(numbers, assumptions, strategy);
  const tested = evaluate(applyStress(numbers, stress), assumptions, strategy);
  const isStressed = Object.values(stress).some((change) => change !== 0);
  const isFlip = strategy === "flip";
  const set = (key: keyof Stress) => (value: number) => setStress((s) => ({ ...s, [key]: value }));
  const badDay: Stress = isFlip ? { ...CALM, arv: -0.1, repairs: 0.2 } : { ...CALM, rent: -0.1, repairs: 0.2 };

  return (
    <>
      <section className="bench" aria-labelledby="bench">
        <div className="bench-result">
          <h2 id="bench" className={tested.holds ? "verdict holds" : "verdict fails"} aria-live="polite">
            {tested.holds ? "This deal works" : "This deal breaks"}
          </h2>
          <Tape evaluation={tested} base={keyEstimate(original)} />
          <p>{isStressed ? reason(tested) : explain(original)}</p>
          <dl className="limits">
            <div><dt>Highest offer</dt><dd>{tested.breaks.price > 0 ? usd(highestOffer(tested)) : "None works"}</dd></div>
            <div><dt>Highest repair bill</dt><dd>{repairLimit(tested)}</dd></div>
            <div><dt>{isFlip ? "Profit after costs" : "Cash flow a month"}</dt><dd>{usd(isFlip ? tested.flip.netProfit : tested.rent.monthlyCash)}</dd></div>
          </dl>
        </div>
        <div className="bench-controls">
          <h3>What if the estimates are wrong?</h3>
          {isFlip
            ? <Slider label="Repaired value" amount={numbers.arv} change={stress.arv ?? 0} min={-0.4} max={0.2} onChange={set("arv")} />
            : <Slider label="Monthly rent" amount={numbers.rent} change={stress.rent ?? 0} min={-0.4} max={0.2} onChange={set("rent")} />}
          <Slider label="Repair cost" amount={numbers.repairs} change={stress.repairs ?? 0} min={-0.5} max={2} onChange={set("repairs")} />
          <Slider label="Your offer" amount={numbers.price} change={stress.price ?? 0} min={-0.4} max={0.1} onChange={set("price")} />
          <div className="row">
            <button type="button" className="button" onClick={() => setStress({ ...CALM, repairs: 0.2 })}>Repairs +20%</button>
            <button type="button" className="button" onClick={() => setStress(badDay)}>{isFlip ? "Value" : "Rent"} −10%, repairs +20%</button>
            <button type="button" className="link" disabled={!isStressed} onClick={() => setStress(CALM)}>Reset</button>
          </div>
        </div>
      </section>
      <Skeptic key={strategy} listingId={listing.id} strategy={strategy} />
      <MathTable evaluation={tested} assumptions={assumptions} isStressed={isStressed} />
    </>
  );
}

function repairLimit(e: Evaluation) {
  if (e.breaks.repairs === Infinity) return "No limit";
  return e.breaks.repairs >= 0 ? usd(Math.floor(e.breaks.repairs + 1e-6)) : "None works";
}

function reason(e: Evaluation) {
  const failed = e.checks.filter((check) => !check.passes);
  if (failed.length === 0) return "It still passes both checks with these numbers.";
  return failed.map((check) => {
    const show = check.unit === "dollars" ? usd : percent;
    return `${check.label} is ${show(check.actual)}, and your limit is ${show(check.limit)}.`;
  }).join(" ");
}

interface SliderProps {
  label: string;
  amount: number;
  change: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Slider({ label, amount, change, min, max, onChange }: SliderProps) {
  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  const text = `${usd(amount * (1 + change))} (${change === 0 ? "as listed" : sign + percent(Math.abs(change), 0)})`;
  return (
    <label className="slider">
      <span>{label}<output>{text}</output></span>
      <input
        type="range"
        min={Math.round(min * 100)}
        max={Math.round(max * 100)}
        step={1}
        value={Math.round(change * 100)}
        aria-valuetext={text}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
      />
    </label>
  );
}
