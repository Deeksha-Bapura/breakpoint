const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const usd = (value: number) => dollars.format(Math.round(value) || 0);

export const usdShort = (value: number) =>
  Math.abs(value) >= 10_000 ? `${value < 0 ? "-" : ""}$${Math.round(Math.abs(value) / 1000)}k` : usd(value);

export const percent = (value: number, digits = 1) => `${(value * 100 || 0).toFixed(digits)}%`;
