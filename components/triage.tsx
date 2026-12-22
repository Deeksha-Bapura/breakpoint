"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { explain } from "@/lib/explain";
import { usd } from "@/lib/format";
import { isAvailable, rankDeals } from "@/lib/rank";
import { SHORTLIST_SIZE } from "@/lib/types";
import { factsLine } from "./facts-line";
import { useApp } from "./state";
import { Tape } from "./tape";
import { Warnings } from "./warnings";

const LENGTH_MS = 10 * 60 * 1000;

const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export function Triage() {
  const { listings, assumptions, strategy, decisions, kept, decide } = useApp();
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(LENGTH_MS);
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => setLeft(Math.max(0, endsAt - Date.now())), 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  const queue = useMemo(() => {
    const decided = new Set(decisions.map((d) => d.listingId));
    return rankDeals(listings, assumptions, strategy, "safest")
      .filter(({ listing }) => isAvailable(listing) && !decided.has(listing.id));
  }, [listings, assumptions, strategy, decisions]);

  const passed = decisions.filter((d) => d.verdict === "pass");
  const full = kept.length >= SHORTLIST_SIZE;
  const deal = queue[0];

  const start = () => {
    setLeft(LENGTH_MS);
    setEndsAt(Date.now() + LENGTH_MS);
  };
  const choose = async (verdict: "keep" | "pass") => {
    const id = deal.listing.id;
    if (await decide(id, verdict)) setLast(id);
  };
  const undo = async () => {
    if (last && (await decide(last, null))) setLast(null);
  };
  const restorePassed = async () => {
    setLast(null);
    for (const d of passed) if (!(await decide(d.listingId, null))) return;
  };

  if (full || !deal) {
    return (
      <main className="wrap narrow">
        <h1>{full ? "You have your three" : "You have seen every listing"}</h1>
        <p>{full ? "Compare them side by side, then decide which to call about." : `You kept ${kept.length} and passed on ${passed.length}.`}</p>
        <div className="row">
          <Link href="/shortlist" className="button primary">Compare your shortlist</Link>
          {last && <button type="button" className="button" onClick={undo}>Undo last choice</button>}
          {!full && passed.length > 0 && <button type="button" className="button" onClick={restorePassed}>Bring back passed deals</button>}
        </div>
      </main>
    );
  }

  if (endsAt === null) {
    return (
      <main className="wrap narrow">
        <h1>Pick your three in 10 minutes</h1>
        <p>You will see one house at a time, safest first. Keep it or pass. Triage ends when you have kept three.</p>
        <p className="muted">{queue.length} left to review, {kept.length} kept, {passed.length} passed.</p>
        <div className="row">
          <button type="button" className="button primary" onClick={start}>Start the clock</button>
          {passed.length > 0 && <button type="button" className="button" onClick={restorePassed}>Bring back passed deals</button>}
        </div>
      </main>
    );
  }

  const { listing, outcome } = deal;
  return (
    <main className="wrap narrow triage">
      <div className="triage-bar">
        <span className="clock" role="timer" aria-label="Time left">{clock(left)}</span>
        <span>{kept.length} of {SHORTLIST_SIZE} kept, {queue.length} to go</span>
      </div>
      {left === 0 && <p className="notice">Time is up. The houses left are riskier than the ones you have seen, so it is fine to stop here.</p>}
      <article key={listing.id} className="triage-card">
        <h1>{listing.address}</h1>
        <p className="muted">{factsLine(listing)}</p>
        <p className="price">{listing.listPrice === null ? "No price" : usd(listing.listPrice)}</p>
        {outcome.known ? (
          <>
            <Tape evaluation={outcome.evaluation} />
            <p>{explain(outcome.evaluation)}</p>
          </>
        ) : <p className="notice">Cannot judge this one. It is missing: {outcome.missing.join(", ")}.</p>}
        <Warnings listing={listing} />
        <Link href={`/listing/${listing.id}`}>See the full math</Link>
      </article>
      <div className="triage-actions">
        <button type="button" className="button" onClick={() => choose("pass")}>Pass</button>
        <button type="button" className="button primary" onClick={() => choose("keep")}>Keep</button>
      </div>
      {last && <button type="button" className="link" onClick={undo}>Undo last choice</button>}
    </main>
  );
}
