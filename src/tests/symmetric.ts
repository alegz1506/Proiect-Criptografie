import {
  AES_SBOX,
  INV_AES_SBOX,
  runAes128Block,
  runDesBlock,
  bytesToHex,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function assertThrows(fn: () => void, label: string): void {
  let threw = false;
  try {
    fn();
  } catch {
    threw = true;
  }
  assertTrue(threw, label);
}

function runSymmetricTests(): void {
  // 1. AES S-box & Inverse S-box round-trip pe toți cei 256 de octeți
  for (let b = 0; b < 256; b++) {
    const sub = AES_SBOX[b];
    const inv = INV_AES_SBOX[sub];
    if (inv !== b) {
      throw new Error(
        `[FAIL] AES S-box inverse mismatch for byte 0x${b.toString(16)}`,
      );
    }
  }
  console.log(
    "[PASS] AES S-box and Inverse S-box are exact inverses across all 256 bytes",
  );

  // 2. AES-128 pași intermediari și validare dimensiuni
  const block16 = new Uint8Array(16).fill(0x11);
  const key16 = new Uint8Array(16).fill(0x22);
  const aesRes = runAes128Block(block16, key16, "encrypt");
  assertTrue(
    aesRes.steps.length > 5 && bytesToHex(aesRes.finalOutput).length === 32,
    "AES-128 returns steps and 16-byte cipher",
  );
  assertThrows(
    () => runAes128Block(new Uint8Array(8), key16, "encrypt"),
    "AES-128 rejects block smaller than 16 bytes",
  );

  // 3. DES 16 runde Feistel + IP/FP (18 pași totali) și validare dimensiuni
  const block8 = new Uint8Array(8).fill(0x33);
  const key8 = new Uint8Array(8).fill(0x44);
  const desRes = runDesBlock(block8, key8, "encrypt");
  assertTrue(
    desRes.steps.length === 18 && bytesToHex(desRes.finalOutput).length === 16,
    "DES returns 18 steps (IP + 16 rounds + FP) and 8-byte cipher",
  );
  assertThrows(
    () => runDesBlock(block8, new Uint8Array(16), "encrypt"),
    "DES rejects key longer than 8 bytes",
  );

  console.log("\nTestele pentru criptografia simetrică au trecut!");
}

runSymmetricTests();
