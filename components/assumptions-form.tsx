"use client";

import { useState } from "react";
import { ASSUMPTION_FIELDS, assumptionsSchema, DEFAULT_ASSUMPTIONS, type AssumptionField, type Assumptions } from "@/lib/assumptions";
import { useApp } from "./state";

const GROUPS: { key: AssumptionField["group"]; title: string }[] = [
  { key: "Flip", title: "Flips" },
  { key: "Rent", title: "Rentals" },
  { key: "Both", title: "Both" },
];
const SUFFIX = { percent: "%", dollars: "$", months: "months", years: "years" };

type Draft = Record<keyof Assumptions, string>;

const toDraft = (a: Assumptions) =>
  Object.fromEntries(ASSUMPTION_FIELDS.map(({ key, unit }) =>
    [key, String(unit === "percent" ? Number((a[key] * 100).toFixed(4)) : a[key])])) as Draft;

const fromDraft = (draft: Draft) =>
  Object.fromEntries(ASSUMPTION_FIELDS.map(({ key, unit }) => {
    const number = draft[key].trim() === "" ? NaN : Number(draft[key]);
    return [key, unit === "percent" ? Number((number / 100).toFixed(6)) : number];
  }));

export function AssumptionsForm() {
  const { assumptions, saveAssumptions } = useApp();
  const [draft, setDraft] = useState(() => toDraft(assumptions));
  const [message, setMessage] = useState<string | null>(null);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = assumptionsSchema.safeParse(fromDraft(draft));
    if (!parsed.success) {
      const field = ASSUMPTION_FIELDS.find((f) => f.key === parsed.error.issues[0].path[0]);
      setMessage(`"${field?.label}" is outside the range this app accepts. Enter a different number.`);
      return;
    }
    setMessage(null);
    if (await saveAssumptions(parsed.data, parsed.data)) setMessage("Saved. Every deal now uses these numbers.");
  };

  const reset = async () => {
    setMessage(null);
    if (await saveAssumptions(null, DEFAULT_ASSUMPTIONS)) {
      setDraft(toDraft(DEFAULT_ASSUMPTIONS));
      setMessage("Back to the standard assumptions.");
    }
  };

  return (
    <main className="wrap narrow">
      <h1>Assumptions</h1>
      <p>Every result in this app comes from the listing plus these numbers. The starting values are common rules of thumb, not quotes. Replace them with your own.</p>
      <form onSubmit={save} noValidate>
        {GROUPS.map((group) => (
          <fieldset key={group.key}>
            <legend>{group.title}</legend>
            {ASSUMPTION_FIELDS.filter((f) => f.group === group.key).map((field) => (
              <div className="field" key={field.key}>
                <label htmlFor={field.key}>{field.label}</label>
                <p id={`${field.key}-help`} className="muted">{field.help}</p>
                <span className="input">
                  <input
                    id={field.key}
                    inputMode="decimal"
                    aria-describedby={`${field.key}-help`}
                    value={draft[field.key]}
                    onChange={(event) => setDraft((d) => ({ ...d, [field.key]: event.target.value }))}
                  />
                  <span>{SUFFIX[field.unit]}</span>
                </span>
              </div>
            ))}
          </fieldset>
        ))}
        <p aria-live="polite" className={message ? "notice" : undefined}>{message}</p>
        <div className="row">
          <button type="submit" className="button primary">Save assumptions</button>
          <button type="button" className="button" onClick={reset}>Use standard values</button>
        </div>
      </form>
    </main>
  );
}
