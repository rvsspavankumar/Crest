// Pure formatting helpers — no React, no DOM, just numbers in / strings out.

export function fmt(n: number): string {
  return (
    "$" +
    Number(n).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function fmtShort(n: number): string {
  return "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export function fmtPercent(n: number, decimals = 2): string {
  return n.toFixed(decimals) + "%";
}

export function getDaySuffix(d: number): string {
  if (d >= 11 && d <= 13) return "th";
  switch (d % 10) {
    case 1: return "st";
    case 2: return "nd";
    case 3: return "rd";
    default: return "th";
  }
}

/** "YYYY-MM" key for a Date */
export function ymKey(y: number, m: number): string {
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}

export function ymKeyFromDate(d: Date): string {
  return ymKey(d.getFullYear(), d.getMonth());
}

export const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
