// Interest and amortization math.
// All functions are pure — they take numbers and return numbers.

/** Monthly interest on a balance at a given annual percentage rate */
export function monthlyInterest(principal: number, apr: number): number {
  if (principal <= 0 || apr <= 0) return 0;
  return (principal * (apr / 100)) / 12;
}

/**
 * Estimate months to payoff at constant monthly payment.
 * Returns Infinity if the payment doesn't cover even the interest
 * (negative amortization — debt grows forever).
 */
export function monthsToPayoff(
  principal: number,
  apr: number,
  payment: number
): number {
  if (principal <= 0) return 0;
  if (payment <= 0) return Infinity;
  const r = apr / 100 / 12;
  if (r === 0) return Math.ceil(principal / payment);
  if (payment <= principal * r) return Infinity;
  return Math.ceil(-Math.log(1 - (principal * r) / payment) / Math.log(1 + r));
}

/**
 * Format months as "Xy Ym" or "Y months" or "infinite".
 */
export function formatPayoffDuration(months: number): string {
  if (months === Infinity || months > 600) return "∞";
  if (months === 0) return "Done";
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m}m`;
  if (m === 0) return `${y}y`;
  return `${y}y ${m}m`;
}

/**
 * Detect negative amortization — when the minimum payment doesn't
 * even cover the monthly interest, so the debt grows over time.
 */
export function isNegativeAmortization(
  principal: number,
  apr: number,
  payment: number
): boolean {
  if (principal <= 0 || apr <= 0) return false;
  return payment < monthlyInterest(principal, apr);
}
