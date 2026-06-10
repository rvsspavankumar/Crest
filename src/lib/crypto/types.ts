// Type definitions for the encryption layer.
// All cryptographic primitives operate in the browser via Web Crypto API.

/** Length of PBKDF2 salt in bytes (128 bits — well above NIST minimum) */
export const SALT_BYTES = 16;

/** Length of AES-GCM initialization vector in bytes (96 bits, GCM standard) */
export const IV_BYTES = 12;

/** Length of AES key in bits */
export const AES_KEY_BITS = 256;

/**
 * PBKDF2 iteration count.
 * OWASP 2023 recommends 600,000 for PBKDF2-SHA256 with passwords.
 * We use 210,000 as a balance between security and UX (~200-500ms on
 * modern devices). Adjust higher if profiling shows you have headroom.
 */
export const PBKDF2_ITERATIONS = 210_000;

/** Marker version embedded in encrypted blobs for future schema migrations */
export const CRYPTO_VERSION = 1;

/**
 * A wrapped DEK as stored on the server.
 * Server can store this freely — without the user's password, it's useless.
 */
export interface WrappedKeyMaterial {
  encryptedDek: string; // base64(version || iv || ciphertext || authTag)
  kdfSalt: string; // base64 salt
}

/**
 * A piece of user data encrypted with the DEK, ready for transit/storage.
 * Server stores this; only the user's browser can decrypt it.
 */
export interface EncryptedPayload {
  ciphertext: string; // base64(version || iv || ciphertext || authTag)
}

/**
 * Shape of debt data BEFORE encryption.
 * This is what lives in the user's browser memory after unlock.
 */
export interface DebtPlaintext {
  name: string;
  type: "card" | "loan";
  principal: number;
  apr: number;
  minPayment: number;
  limit?: number;
  dueDay: number;
  billingCycleDay?: number | null;
  promoEndsAt?: string | null; // ISO date
  postPromoApr?: number | null;
  payoffPriority?: number;
  lastInterestMonth?: string | null; // "YYYY-MM"
  notes?: string;
}

/**
 * Shape of payment data BEFORE encryption.
 */
export interface PaymentPlaintext {
  amount: number;
  interest: number;
  principalReduction: number;
  balanceAfter: number;
  date: string; // ISO timestamp
  isInterestOnly?: boolean;
  notes?: string;
}
