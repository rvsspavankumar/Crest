// PBKDF2 key derivation — converts a user password into a CryptoKey
// usable for AES-256-GCM. The salt MUST be unique per user (stored on
// server, sent to client at unlock time).

import { stringToBytes, randomBytes, bytesToBase64 } from "./bytes";
import { PBKDF2_ITERATIONS, SALT_BYTES, AES_KEY_BITS } from "./types";

/**
 * Derive an AES-256-GCM key from a password using PBKDF2-HMAC-SHA256.
 *
 * This is intentionally slow (~200-500ms on modern devices) to make
 * brute-force attacks prohibitively expensive even with the wrapped
 * DEK exposed.
 *
 * @param password   The user's password (UTF-8 string)
 * @param salt       Unique per-user salt (16 bytes)
 * @returns          AES key suitable for wrapping the DEK
 */
export async function deriveKeyFromPassword(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  // First, import the password as a "raw" key material
  const baseKey = await crypto.subtle.importKey(
    "raw",
    stringToBytes(password),
    { name: "PBKDF2" },
    false, // not extractable
    ["deriveKey"]
  );

  // Then derive an AES-GCM key from it
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: AES_KEY_BITS },
    false, // not extractable — KEK never leaves memory in raw form
    ["wrapKey", "unwrapKey", "encrypt", "decrypt"]
  );
}

/** Generate a fresh random salt for a new user */
export function generateSalt(): { salt: Uint8Array; saltBase64: string } {
  const salt = randomBytes(SALT_BYTES);
  return { salt, saltBase64: bytesToBase64(salt) };
}
