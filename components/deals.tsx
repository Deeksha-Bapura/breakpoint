"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { explain } from "@/lib/explain";
import { percent, usd, usdShort } from "@/lib/format";
import { isAvailable, rankDeals, topPicks, type RankBy, type RankedDeal } from "@/lib/rank";
import { dataWarnings } from "@/lib/warnings";
import { factsLine } from "./facts-line";
import { KeepButton } from "./keep-button";
import { useApp } from "./state";
import { Tape } from "./tape";
import { Warnings } from "./warnings";

const COUNT_WORDS = ["No deals pass", "One deal to look at first", "Two deals to look at first", "Three deals to look at first"];

export function Deals() {
  const { listings, assumptions, strategy, kept } = useApp();
  const [rankBy, setRankBy] = useState<RankBy>("safest");
  const [city, setCity] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [passingOnly, setPassingOnly] = useState(false);
  const [showPending, setShowPending] = useState(false);

  const ranked = useMemo(() => rankDeals(listings, assumptions, strategy, rankBy), [listings, assumptions, strategy, rankBy]);
  const picks = topPicks(ranked);
  const cities = [...new Set(listings.map((l) => l.city))].sort();
  const limit = Number(maxPrice);
  const visible = ranked.filter(({ listing, outcome }) =>
    (!city || listing.city === city) &&
    (!limit || (listing.listPrice !== null && listing.listPrice <= limit)) &&
    (showPending || isAvailable(listing)) &&
    (!passingOnly || (outcome.known && outcome.evaluation.holds)));
  const rewardLabel = strategy === "flip" ? "Most profit" : "Most cash flow";

  return (
    <main className="wrap">
      <section className="intro">
        <h1>{COUNT_WORDS[picks.length]}</h1>
        <p>
          {picks.length === 0
            ? "Nothing available meets your limits. Loosen them under Assumptions, or look at the closest misses below."
            : rankBy === "safest"
              ? `Of ${listings.length} listings, these can absorb the biggest mistake in the ${strategy === "flip" ? "repaired value" : "rent"} and still work.`
              : `Of ${listings.length} listings, these pass your limits and make the most money if every estimate is right.`}
        </p>
        <div className="intro-actions">
          <div className="switch" role="group" aria-label="Rank by">
            <button type="button" aria-pressed={rankBy === "safest"} onClick={() => setRankBy("safest")}>Safest</button>
            <button type="button" aria-pressed={rankBy === "reward"} onClick={() => setRankBy("reward")}>{rewardLabel}</button>
          </div>
          <Link href="/triage" className="button">Start 10-minute triage</Link>
        </div>
      </section>

      {picks.length > 0 && (
        <>
          <p className="legend"><i className="legend-tape" /> Marker on the yellow tape: the deal works. The tape starts where it breaks.</p>
          <ol className="picks">
            {picks.map(({ listing, outcome }) => outcome.known && (
              <li key={listing.id}>
                <h2><Link href={`/listing/${listing.id}`}>{listing.address}</Link></h2>
                <p className="muted">{factsLine(listing)}, asking {usd(outcome.evaluation.numbers.price)}</p>
                <Tape evaluation={outcome.evaluation} />
                <p>{explain(outcome.evaluation)}</p>
                <Warnings listing={listing} />
                <div className="row">
                  <Link href={`/listing/${listing.id}`} className="button">Test this deal</Link>
                  <KeepButton listingId={listing.id} />
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      <section aria-labelledby="all">
        <h2 id="all">All listings</h2>
        <div className="filters">
          <label>City
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>Highest price
            <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}>
              <option value="">Any price</option>
              {[125_000, 175_000, 225_000, 300_000].map((n) => <option key={n} value={n}>{usd(n)}</option>)}
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={passingOnly} onChange={(e) => setPassingOnly(e.target.checked)} /> Only deals that work</label>
          <label className="check"><input type="checkbox" checked={showPending} onChange={(e) => setShowPending(e.target.checked)} /> Include pending sales</label>
        </div>
        <p className="muted" aria-live="polite">Showing {visible.length} of {listings.length}</p>
        {visible.length === 0
          ? <p className="empty">No listings match. Remove a filter to see more.</p>
          : <ul className="listings">{visible.map((deal) => (
              <ListingRow key={deal.listing.id} deal={deal} kept={kept.some((d) => d.listingId === deal.listing.id)} />
            ))}</ul>}
      </section>
    </main>
  );
}

function ListingRow({ deal: { listing, outcome }, kept }: { deal: RankedDeal; kept: boolean }) {
  const warnings = dataWarnings(listing).length;
  const notes = [
    kept && "On your shortlist",
    !isAvailable(listing) && "Sale pending",
    warnings > 0 && `${warnings} ${warnings === 1 ? "thing" : "things"} to check`,
  ].filter(Boolean);
  return (
    <li>
      <Link href={`/listing/${listing.id}`}>
        <span className="listing-name"><b>{listing.address}</b><span className="muted">{listing.city}{notes.length > 0 && `. ${notes.join(". ")}`}</span></span>
        <span className="listing-price">{listing.listPrice === null ? "No price" : usdShort(listing.listPrice)}</span>
        {outcome.known
          ? <Status holds={outcome.evaluation.holds} cushion={outcome.evaluation.cushion} />
          : <span className="status unknown">Missing {outcome.missing.join(", ")}</span>}
      </Link>
    </li>
  );
}

function Status({ holds, cushion }: { holds: boolean; cushion: number }) {
  const gap = percent(Math.abs(cushion), Math.abs(cushion) < 0.02 ? 1 : 0);
  return <span className={holds ? "status holds" : "status fails"}>{holds ? `Works, ${gap} to spare` : `Fails by ${gap}`}</span>;
}
