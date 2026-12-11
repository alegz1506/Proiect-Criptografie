import { runAes128Block } from "../core/symmetric/aes";
import { runDesBlock } from "../core/symmetric/des";
import { runHmacSha256 } from "../core/hashing/hmac";
import { getDifferingBitIndices } from "../core/utils/bitOperations";
import { getRandomBytes } from "../core/utils/entropyCollector";

function flipSingleBit(
  bytes: Uint8Array,
  byteIndex = 0,
  bitIndex = 0,
): Uint8Array {
  const copy = new Uint8Array(bytes);
  copy[byteIndex] ^= 1 << bitIndex;
  return copy;
}

function assertKeyAvalanche(
  label: string,
  outA: Uint8Array,
  outB: Uint8Array,
): void {
  const diffs = getDifferingBitIndices(outA, outB);
  const totalBits = Math.max(outA.length, outB.length) * 8;
  const pct = totalBits > 0 ? (diffs.length / totalBits) * 100 : 0;

  if (diffs.length === 0) {
    throw new Error(`[FAIL] ${label}: 0 bits changed`);
  }

  console.log(
    `[PASS] ${label}: ${diffs.length}/${totalBits} biți modificați (${pct.toFixed(2)}%)`,
  );
}

function runKeyAvalancheTests(): void {
  const encoder = new TextEncoder();

  // 1. AES-128 key bit flip
  const aesBlock = getRandomBytes(16);
  const aesKeyA = getRandomBytes(16);
  const aesKeyB = flipSingleBit(aesKeyA, 0, 0);
  const aesOutA = runAes128Block(aesBlock, aesKeyA, "encrypt").finalOutput;
  const aesOutB = runAes128Block(aesBlock, aesKeyB, "encrypt").finalOutput;
  assertKeyAvalanche("AES-128 (1 bit flip în cheie)", aesOutA, aesOutB);

  // 2. DES key bit flip
  const desBlock = getRandomBytes(8);
  const desKeyA = getRandomBytes(8);
  const desKeyB = flipSingleBit(desKeyA, 0, 0);
  const desOutA = runDesBlock(desBlock, desKeyA, "encrypt").finalOutput;
  const desOutB = runDesBlock(desBlock, desKeyB, "encrypt").finalOutput;
  assertKeyAvalanche("DES (1 bit flip în cheie)", desOutA, desOutB);

  // 3. HMAC-SHA256 key bit flip
  const msg = encoder.encode("mesaj-pentru-test-avalanche-cheie");
  const hmacKeyA = encoder.encode("cheie-secreta-test-2026");
  const hmacKeyB = flipSingleBit(hmacKeyA, 0, 0);
  const hmacOutA = runHmacSha256(msg, hmacKeyA).finalOutput;
  const hmacOutB = runHmacSha256(msg, hmacKeyB).finalOutput;
  assertKeyAvalanche("HMAC-SHA256 (1 bit flip în cheie)", hmacOutA, hmacOutB);

  console.log("\nTestele pentru efectul avalanșă pe cheie au trecut!");
}

runKeyAvalancheTests();
