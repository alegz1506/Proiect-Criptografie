import { runAes128Block, runDesBlock, bytesToHex } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runSymmetricDeterminismTests(): void {
  // 1. Determinism AES-128 & DES
  const aesBlock = new Uint8Array(16).fill(0x5a);
  const aesKey = new Uint8Array(16).fill(0xa5);
  const aesA = runAes128Block(aesBlock, aesKey, "encrypt");
  const aesB = runAes128Block(aesBlock, aesKey, "encrypt");
  assertTrue(
    bytesToHex(aesA.finalOutput) === bytesToHex(aesB.finalOutput),
    "AES-128 encryption is deterministic for identical block and key",
  );

  const desBlock = new Uint8Array(8).fill(0x3c);
  const desKey = new Uint8Array(8).fill(0xc3);
  const desA = runDesBlock(desBlock, desKey, "encrypt");
  const desB = runDesBlock(desBlock, desKey, "encrypt");
  assertTrue(
    bytesToHex(desA.finalOutput) === bytesToHex(desB.finalOutput),
    "DES encryption is deterministic for identical block and key",
  );

  // 2. Cazuri extreme (0x00 și 0xff)
  for (const fillVal of [0x00, 0xff]) {
    const b16 = new Uint8Array(16).fill(fillVal);
    const k16 = new Uint8Array(16).fill(fillVal ^ 0xaa);
    const dec16 = runAes128Block(
      runAes128Block(b16, k16, "encrypt").finalOutput,
      k16,
      "decrypt",
    );
    assertTrue(
      bytesToHex(dec16.finalOutput) === bytesToHex(b16),
      `AES-128 round-trip holds for 0x${fillVal.toString(16).padStart(2, "0")} blocks`,
    );

    const b8 = new Uint8Array(8).fill(fillVal);
    const k8 = new Uint8Array(8).fill(fillVal ^ 0x55);
    const dec8 = runDesBlock(
      runDesBlock(b8, k8, "encrypt").finalOutput,
      k8,
      "decrypt",
    );
    assertTrue(
      bytesToHex(dec8.finalOutput) === bytesToHex(b8),
      `DES round-trip holds for 0x${fillVal.toString(16).padStart(2, "0")} blocks`,
    );
  }

  console.log(
    "\nTestele pentru determinismul și cazurile extreme simetrice au trecut!",
  );
}

runSymmetricDeterminismTests();
