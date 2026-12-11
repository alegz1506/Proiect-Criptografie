import { runAes128Block, runDesBlock, bytesToHex } from "../core";
import { getRandomBytes } from "../core/utils/entropyCollector";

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

function runSymmetricRoundtripTests(): void {
  for (let i = 0; i < 5; i++) {
    const desBlock = getRandomBytes(8);
    const desKey = getRandomBytes(8);
    const desEnc = runDesBlock(desBlock, desKey, "encrypt");
    const desDec = runDesBlock(desEnc.finalOutput, desKey, "decrypt");
    assertTrue(
      bytesToHex(desDec.finalOutput) === bytesToHex(desBlock),
      `DES random block round-trip #${i + 1}`,
    );

    const aesBlock = getRandomBytes(16);
    const aesKey = getRandomBytes(16);
    const aesEnc = runAes128Block(aesBlock, aesKey, "encrypt");
    const aesDec = runAes128Block(aesEnc.finalOutput, aesKey, "decrypt");
    assertTrue(
      bytesToHex(aesDec.finalOutput) === bytesToHex(aesBlock),
      `AES-128 random block round-trip #${i + 1}`,
    );
  }

  assertThrows(
    () => runAes128Block(new Uint8Array(16), new Uint8Array(8), "encrypt"),
    "AES-128 rejects key with length != 16 bytes",
  );

  console.log(
    "\nTestele de round-trip simetric pe blocuri aleatorii au trecut!",
  );
}

runSymmetricRoundtripTests();
