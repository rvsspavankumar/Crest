// Crest encryption layer — public API.
//
// The crypto module exposes a small high-level API so the rest of the
// app doesn't deal with raw Web Crypto primitives.
//
// Usage example (signup):
//   const dekKey = await provisionNewUser(password);  // generates DEK, wraps with KEK
//   // sends { encryptedDek, kdfSalt } to server
//
// Usage example (unlock after login):
//   const dekKey = await unlockUser(password, encryptedDek, kdfSalt);
//
// Usage example (saving a debt):
//   const ciphertext = await encryptJson(dekKey, debt);
//
// Usage example (loading a debt):
//   const debt = await decryptJson(dekKey, ciphertext);

export { encryptJson, decryptJson, encryptBytes, decryptBytes } from "./aes";
export { deriveKeyFromPassword, generateSalt } from "./kdf";
export { generateDek, importDek, wrapDek, unwrapDek } from "./keys";
export * from "./types";

import { deriveKeyFromPassword, generateSalt } from "./kdf";
import { generateDek, importDek, wrapDek, unwrapDek } from "./keys";
import { bytesToBase64, base64ToBytes } from "./bytes";

/**
 * Provision a new user's encryption keys.
 *
 * Called during signup, in the browser. Generates a DEK, derives a KEK
 * from the password, wraps the DEK, and returns everything we need to:
 *   - send to the server (encryptedDek, kdfSalt)
 *   - keep in browser memory (the imported DEK CryptoKey)
 */
export async function provisionNewUser(password: string): Promise<{
  dekKey: CryptoKey;
  encryptedDek: string;
  kdfSalt: string;
}> {
  // 1. Generate a fresh random DEK
  const rawDek = await generateDek();

  // 2. Generate a unique salt for KDF
  const { salt, saltBase64 } = generateSalt();

  // 3. Derive the KEK from password + salt
  const kek = await deriveKeyFromPassword(password, salt);

  // 4. Wrap the DEK with the KEK
  const encryptedDek = await wrapDek(rawDek, kek);

  // 5. Import the DEK for use in this session
  const dekKey = await importDek(rawDek);

  // Wipe the raw DEK bytes (best-effort; JS doesn't guarantee zeroing)
  rawDek.fill(0);

  return { dekKey, encryptedDek, kdfSalt: saltBase64 };
}

/**
 * Unlock an existing user's DEK using their password + stored wrapped DEK.
 *
 * Called after login. The encryptedDek and kdfSalt come from the server.
 * Throws if the password is wrong (AES-GCM authentication will fail).
 */
export async function unlockUser(
  password: string,
  encryptedDek: string,
  kdfSaltBase64: string
): Promise<CryptoKey> {
  const salt = base64ToBytes(kdfSaltBase64);
  const kek = await deriveKeyFromPassword(password, salt);
  const rawDek = await unwrapDek(encryptedDek, kek);
  const dekKey = await importDek(rawDek);
  rawDek.fill(0);
  return dekKey;
}

/**
 * Re-wrap an existing DEK with a new password (used for password change).
 * The DEK itself is unchanged — only the wrapping is updated.
 */
export async function rewrapDek(
  dekKey: CryptoKey,
  newPassword: string
): Promise<{ encryptedDek: string; kdfSalt: string }> {
  // Export the DEK (it must be extractable for this — see note in keys.ts)
  // NOTE: For Phase 2, the imported DEK is non-extractable. Password change
  // would require keeping the raw DEK around, OR exporting via a different
  // approach. We'll defer the password-change flow to Phase 4 polish.
  throw new Error("rewrapDek: deferred to Phase 4 (password change feature)");
}

// Re-export byte helpers in case other modules need them
export { bytesToBase64, base64ToBytes };
