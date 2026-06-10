// Domain types — what debts and payments look like AFTER decryption.

export type DebtType = "card" | "loan";

export interface Debt {
  id: string;
  name: string;
  type: DebtType;
  principal: number;
  apr: number;
  minPayment: number;
  limit?: number; // cards only
  dueDay: number;
  billingCycleDay?: number | null;
  promoEndsAt?: string | null; // ISO date for 0% APR end
  postPromoApr?: number | null;
  payoffPriority?: number;
  /** "YYYY-MM" key of the last month interest was applied — prevents double-applying */
  lastInterestMonth?: string | null;
  notes?: string;
  /** Server-side metadata */
  createdAt?: string;
  updatedAt?: string;
}

export interface Payment {
  id: string;
  debtId: string;
  amount: number;
  interest: number;
  principalReduction: number;
  balanceAfter: number;
  date: string; // ISO timestamp
  isInterestOnly?: boolean;
  notes?: string;
  createdAt?: string;
}
