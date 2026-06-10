// AES-256-GCM encryption and decryption.
//
// AES-GCM is an authenticated encryption mode: every ciphertext includes
// a 16-byte tag that guarantees the data wasn't tampered with. Decryption
// fails if even a single byte is changed.
//
// Format of every encrypted blob (base64-encoded for storage):
//   [1 byte version] [12 byte IV] [N bytes ciphertext + 16 byte auth tag]
//
// Each encryption uses a fresh random IV. NEVER reuse an IV with the
// same key — doing so destroys the security of GCM. The IV doesn't need
// to be secret, just unique. Random 12-byte IVs from crypto.getRandomValues
// are safe.

import {
  bytesToBase64,
  base64ToBytes,
  randomBytes,
  concatBytes,
  stringToBytes,
  bytesToString,
} from "./bytes";
import { IV_BYTES, CRYPTO_VERSION } from "./types";

/**
 * Encrypt arbitrary plaintext bytes with an AES-GCM key.
 * Returns: base64(version || iv || ciphertext_with_tag)
 */
export async function encryptBytes(
  key: CryptoKey,
  plaintext: Uint8Array
): Promise<string> {
  const iv = randomBytes(IV_BYTES);

  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext)
  );

  // Prepend version + IV
  const blob = concatBytes(new Uint8Array([CRYPTO_VERSION]), iv, ciphertext);

  return bytesToBase64(blob);
}

/**
 * Decrypt a base64 blob produced by `encryptBytes`.
 * Throws if the data was tampered with, key is wrong, or format is invalid.
 */
export async function decryptBytes(
  key: CryptoKey,
  blobBase64: string
): Promise<Uint8Array> {
  const blob = base64ToBytes(blobBase64);

  if (blob.length < 1 + IV_BYTES + 16) {
    throw new Error("Encrypted blob too short to be valid");
  }

  const version = blob[0];
  if (version !== CRYPTO_VERSION) {
    throw new Error(`Unsupported crypto version: ${version}`);
  }

  const iv = blob.slice(1, 1 + IV_BYTES);
  const ciphertext = blob.slice(1 + IV_BYTES);

  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  return new Uint8Array(plaintext);
}

/** Convenience: encrypt a JSON-serializable value */
export async function encryptJson<T>(key: CryptoKey, value: T): Promise<string> {
  const json = JSON.stringify(value);
  return encryptBytes(key, stringToBytes(json));
}

/** Convenience: decrypt a JSON value */
export async function decryptJson<T>(
  key: CryptoKey,
  blobBase64: string
): Promise<T> {
  const bytes = await decryptBytes(key, blobBase64);
  return JSON.parse(bytesToString(bytes)) as T;
}
