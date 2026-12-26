/**
 * Decimal-safe math and INR formatting utilities.
 *
 * Floating-point arithmetic in JavaScript can turn exact ratios like
 * 210 / (100 * 0.7) into 3.0000000000000004, causing Math.ceil to wrongly
 * return 4 instead of 3. These helpers avoid that entire class of bugs.
 */

/** Round a number to 2 decimal places using epsilon stabilization */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Round a percentage value to 1 decimal place */
export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/**
 * Decimal-safe ceiling division for elasticity calculations.
 * Example: safeCeilDiv(140, 200 * 0.7) === 1 (NOT 2!)
 */
export function safeCeilDiv(numerator: number, denominator: number): number {
  if (denominator <= 0) {
    throw new Error("Denominator must be greater than zero");
  }
  if (numerator <= 0) {
    return 0;
  }
  // Scale by 1e9 to eliminate binary floating-point jitter before ceiling
  const exactRatio = numerator / denominator;
  const stabilized = Math.round(exactRatio * 1e9) / 1e9;
  return Math.ceil(stabilized);
}

/**
 * Format an INR amount cleanly in Indian numbering format (e.g., ₹2,40,000.00)
 */
export function formatINR(amount: number, showDecimals = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

/** Format compact INR for chart axes (e.g., ₹12k, ₹2.4L) */
export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 100_000) {
    return `${sign}₹${round1(abs / 100_000)}L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${round1(abs / 1_000)}k`;
  }
  return `${sign}₹${round2(abs)}`;
}
