// Data Encryption Key (DEK) management.
//
// The DEK is a random 256-bit AES key, generated once when the user
// signs up. It's used to encrypt all of the user's actual data (debts,
// payments, etc).
//
// The DEK itself is encrypted with a Key Encryption Key (KEK), which
// is derived from the user's password. This "wrapped DEK" is what the
// server stores.
//
// Why this two-layer scheme?
//   - Password changes only need to re-wrap the tiny DEK (~50 bytes)
//     instead of re-encrypting every debt in the database.
//   - The DEK is a uniform-strength AES key; the KEK is bounded by the
//     password strength + KDF cost.

import { encryptBytes, decryptBytes } from "./aes";
import { AES_KEY_BITS } from "./types";

/**
 * Generate a fresh DEK for a new user.
 * Returns the raw bytes (32 bytes) — caller is responsible for never
 * persisting these in plaintext.
 */
export async function generateDek(): Promise<Uint8Array> {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: AES_KEY_BITS },
    true, // extractable so we can encrypt it
    ["encrypt", "decrypt"]
  );
  const raw = await crypto.subtle.exportKey("raw", key);
  return new Uint8Array(raw);
}

/**
 * Import raw DEK bytes as a non-extractable CryptoKey for use with
 * encrypt/decrypt. Once imported this way, the raw key cannot be
 * read back out of memory.
 */
export async function importDek(rawDek: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    rawDek,
    { name: "AES-GCM" },
    false, // not extractable
    ["encrypt", "decrypt"]
  );
}

/**
 * Wrap (encrypt) the DEK with the KEK.
 * Returns a base64 blob suitable for storage on the server.
 */
export async function wrapDek(
  rawDek: Uint8Array,
  kek: CryptoKey
): Promise<string> {
  return encryptBytes(kek, rawDek);
}

/**
 * Unwrap (decrypt) the DEK using the KEK.
 * Throws if the password (KEK) is wrong.
 */
export async function unwrapDek(
  wrappedDekBase64: string,
  kek: CryptoKey
): Promise<Uint8Array> {
  return decryptBytes(kek, wrappedDekBase64);
}
