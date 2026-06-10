// Crypto layer unit tests.
//
// Run with: npm test
//
// These tests use the Node 20+ Web Crypto implementation, which is
// API-identical to the browser's. If they pass here, they pass in browser.

import { describe, it, expect } from "vitest";
import {
  provisionNewUser,
  unlockUser,
  encryptJson,
  decryptJson,
} from "../src/lib/crypto";

describe("zero-knowledge encryption", () => {
  it("provisions keys for a new user and stores DEK encrypted", async () => {
    const { dekKey, encryptedDek, kdfSalt } =
      await provisionNewUser("correct horse battery staple");

    expect(dekKey).toBeDefined();
    expect(encryptedDek).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(kdfSalt).toMatch(/^[A-Za-z0-9+/=]+$/);
    // Wrapped DEK is ~80 chars base64 (1 byte version + 12 IV + 32 DEK + 16 tag)
    expect(encryptedDek.length).toBeGreaterThan(70);
  });

  it("unlocks with the correct password", async () => {
    const password = "very-secure-password-1234";
    const provisioned = await provisionNewUser(password);

    const unlocked = await unlockUser(
      password,
      provisioned.encryptedDek,
      provisioned.kdfSalt
    );

    expect(unlocked).toBeDefined();
  });

  it("fails to unlock with the wrong password", async () => {
    const provisioned = await provisionNewUser("right-password");
    await expect(
      unlockUser("wrong-password", provisioned.encryptedDek, provisioned.kdfSalt)
    ).rejects.toThrow();
  });

  it("roundtrips arbitrary JSON data through the DEK", async () => {
    const password = "test-roundtrip";
    const { dekKey, encryptedDek, kdfSalt } = await provisionNewUser(password);

    const original = {
      name: "Chase Freedom",
      principal: 598,
      apr: 27.49,
      minPayment: 45,
      type: "card" as const,
      dueDay: 13,
    };

    // Encrypt with DEK from provisioning
    const ciphertext = await encryptJson(dekKey, original);
    expect(ciphertext).not.toContain("Chase Freedom"); // truly encrypted

    // Simulate fresh session: derive new DEK from password
    const reUnlockedKey = await unlockUser(password, encryptedDek, kdfSalt);
    const decoded = await decryptJson<typeof original>(reUnlockedKey, ciphertext);

    expect(decoded).toEqual(original);
  });

  it("produces different ciphertexts for the same plaintext (IV randomness)", async () => {
    const { dekKey } = await provisionNewUser("test");
    const data = { foo: "bar" };
    const a = await encryptJson(dekKey, data);
    const b = await encryptJson(dekKey, data);
    expect(a).not.toEqual(b); // different IVs each time
    // Both decrypt to the same plaintext
    expect(await decryptJson(dekKey, a)).toEqual(data);
    expect(await decryptJson(dekKey, b)).toEqual(data);
  });

  it("detects tampered ciphertext (AES-GCM auth tag)", async () => {
    const { dekKey } = await provisionNewUser("test");
    const ct = await encryptJson(dekKey, { value: 100 });

    // Flip a byte in the middle of the ciphertext
    const bytes = atob(ct).split("");
    bytes[bytes.length - 5] = String.fromCharCode(
      bytes[bytes.length - 5].charCodeAt(0) ^ 0xff
    );
    const tampered = btoa(bytes.join(""));

    await expect(decryptJson(dekKey, tampered)).rejects.toThrow();
  });

  it("two users with the same password get different DEKs (salt isolation)", async () => {
    const password = "same-password-different-users";
    const userA = await provisionNewUser(password);
    const userB = await provisionNewUser(password);

    // Different salts → different wrapped DEKs
    expect(userA.kdfSalt).not.toEqual(userB.kdfSalt);
    expect(userA.encryptedDek).not.toEqual(userB.encryptedDek);

    // userB's DEK cannot decrypt userA's data
    const aCiphertext = await encryptJson(userA.dekKey, { secret: 42 });
    await expect(decryptJson(userB.dekKey, aCiphertext)).rejects.toThrow();
  });
});
