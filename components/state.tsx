"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { Assumptions } from "@/lib/assumptions";
import type { Decision, Listing, Strategy, Verdict } from "@/lib/types";

interface AppState {
  listings: Listing[];
  assumptions: Assumptions;
  decisions: Decision[];
  kept: Decision[];
  strategy: Strategy;
  error: string | null;
  setStrategy: (strategy: Strategy) => void;
  decide: (listingId: string, verdict: Verdict | null) => Promise<boolean>;
  saveAssumptions: (next: Assumptions | null, applied: Assumptions) => Promise<boolean>;
  dismissError: () => void;
}

const Context = createContext<AppState | null>(null);

export function useApp(): AppState {
  const value = useContext(Context);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}

async function put(url: string, payload: unknown) {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (response.ok) return;
  const data = await response.json().catch(() => null);
  throw new Error(data?.error ?? "That was not saved. Check your connection and try again.");
}

const messageFrom = (error: unknown) =>
  error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : "That was not saved. Check your connection and try again.";

interface Props {
  listings: Listing[];
  initialAssumptions: Assumptions;
  initialDecisions: Decision[];
  initialStrategy: Strategy;
  children: React.ReactNode;
}

export function AppProvider({ listings, initialAssumptions, initialDecisions, initialStrategy, children }: Props) {
  const [assumptions, setAssumptions] = useState(initialAssumptions);
  const [decisions, setDecisions] = useState(initialDecisions);
  const [strategy, setStrategyState] = useState(initialStrategy);
  const [error, setError] = useState<string | null>(null);

  // Saves run one at a time. The first one creates the workspace cookie that the rest rely on.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback((save: () => Promise<void>) => {
    const run = queue.current.then(save);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const setStrategy = useCallback((next: Strategy) => {
    setStrategyState(next);
    document.cookie = `strategy=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const decide = useCallback(async (listingId: string, verdict: Verdict | null) => {
    const previous = decisions.find((d) => d.listingId === listingId);
    const replace = (entry: Decision | undefined) =>
      setDecisions((all) => [...all.filter((d) => d.listingId !== listingId), ...(entry ? [entry] : [])]);

    setError(null);
    replace(verdict ? { listingId, verdict, strategy } : undefined);
    try {
      await enqueue(() => put("/api/decisions", { listingId, verdict, strategy }));
      return true;
    } catch (failure) {
      replace(previous);
      setError(messageFrom(failure));
      return false;
    }
  }, [decisions, enqueue, strategy]);

  const saveAssumptions = useCallback(async (next: Assumptions | null, applied: Assumptions) => {
    setError(null);
    try {
      await enqueue(() => put("/api/assumptions", { assumptions: next }));
      setAssumptions(applied);
      return true;
    } catch (failure) {
      setError(messageFrom(failure));
      return false;
    }
  }, [enqueue]);

  const value = useMemo<AppState>(() => ({
    listings,
    assumptions,
    decisions,
    kept: decisions.filter((d) => d.verdict === "keep"),
    strategy,
    error,
    setStrategy,
    decide,
    saveAssumptions,
    dismissError: () => setError(null),
  }), [listings, assumptions, decisions, strategy, error, setStrategy, decide, saveAssumptions]);

  return <Context value={value}>{children}</Context>;
}
