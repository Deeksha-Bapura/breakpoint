"use client";

import { useState } from "react";
import type { Critique } from "@/lib/skeptic";
import type { Strategy } from "@/lib/types";

type State = { step: "idle" } | { step: "loading" } | { step: "failed"; message: string } | { step: "done"; critique: Critique };

export function Skeptic({ listingId, strategy }: { listingId: string; strategy: Strategy }) {
  const [state, setState] = useState<State>({ step: "idle" });

  const ask = async () => {
    setState({ step: "loading" });
    try {
      const response = await fetch("/api/skeptic", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ listingId, strategy }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setState({ step: "done", critique: data });
    } catch {
      setState({ step: "failed", message: "The skeptic did not answer. Try again in a moment." });
    }
  };

  return (
    <section className="skeptic" aria-labelledby="skeptic">
      <h2 id="skeptic">Reasons to walk away</h2>
      <p>The skeptic argues against the deal. A reason is shown only if every number in it matches the calculator. It uses the standard assumptions and the original estimates.</p>
      {(state.step === "idle" || state.step === "loading") && (
        <button type="button" className="button" onClick={ask} disabled={state.step === "loading"}>
          {state.step === "loading" ? "Building the case…" : "Argue against this deal"}
        </button>
      )}
      <div aria-live="polite">
        {state.step === "failed" && (
          <>
            <p className="notice">{state.message}</p>
            <button type="button" className="button" onClick={ask}>Try again</button>
          </>
        )}
        {state.step === "done" && <Result critique={state.critique} />}
      </div>
    </section>
  );
}

function Result({ critique }: { critique: Critique }) {
  const shown = critique.claims.filter((claim) => claim.problem === null);
  const blocked = critique.claims.filter((claim) => claim.problem !== null);
  return (
    <>
      {shown.length > 0
        ? <ul className="claims">{shown.map((claim) => <li key={claim.text}>{claim.text}</li>)}</ul>
        : <p className="notice">Every reason failed the number check, so none is shown.</p>}
      <p className="muted">
        {critique.source === "ai" ? "Written by AI. Numbers checked against the calculator; the reasoning is not, so use your judgment." : "Written by fixed rules, because the AI is not available right now."}
      </p>
      {blocked.length > 0 && (
        <details>
          <summary>{blocked.length} blocked by the number check</summary>
          <ul className="blocked">{blocked.map((claim) => <li key={claim.text}><s>{claim.text}</s> {claim.problem}</li>)}</ul>
        </details>
      )}
    </>
  );
}
