import type { Evaluation } from "@/lib/calc";
import { keyEstimate, keyName } from "@/lib/explain";
import { usd, usdShort } from "@/lib/format";

const LOW = 0.6;
const HIGH = 1.2;
const TICKS = Array.from({ length: 13 }, (_, i) => LOW + i * 0.05);

const position = (ratio: number) =>
  ((Math.min(HIGH, Math.max(LOW, ratio)) - LOW) / (HIGH - LOW)) * 100;

/**
 * One rule to read it: if the marker sits on the yellow tape, the deal works.
 * The tape starts at the breaking point. Pass `base` (the original estimate)
 * to keep the scale still while a stress test moves the marker.
 */
export function Tape({ evaluation, base }: { evaluation: Evaluation; base?: number }) {
  const estimate = keyEstimate(evaluation);
  const scale = base ?? estimate;
  const start = position(evaluation.breaks.key / scale);
  const marker = position(estimate / scale);
  const money = evaluation.strategy === "flip" ? usdShort : usd;
  const moved = base !== undefined && Math.abs(estimate - base) > 0.5;

  return (
    <figure className="tape" data-holds={evaluation.holds}>
      <div
        className="tape-track"
        role="img"
        aria-label={`The ${keyName(evaluation)} is ${money(estimate)}. The deal needs at least ${money(evaluation.breaks.key)}.`}
      >
        <div className="tape-strip" style={{ left: `${start}%` }} />
        {TICKS.map((tick, i) => (
          <i key={tick} className={i % 2 ? "tick" : "tick tick-long"} style={{ left: `${position(tick)}%` }} />
        ))}
        <div className="tape-marker" style={{ left: `${marker}%` }} />
      </div>
      <figcaption>
        <span>Needs {money(evaluation.breaks.key)}</span>
        <span>{moved ? "Tested at" : "Estimate"} <b>{money(estimate)}</b></span>
      </figcaption>
    </figure>
  );
}
