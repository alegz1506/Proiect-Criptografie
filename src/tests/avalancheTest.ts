import { runAes128Block } from "../core/symmetric/aes";
import { runDesBlock } from "../core/symmetric/des";
import { runSha256 } from "../core/hashing/sha256";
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

function measureAvalanche(
  label: string,
  outA: Uint8Array,
  outB: Uint8Array,
): void {
  const diffIndices = getDifferingBitIndices(outA, outB);
  const totalBits = Math.max(outA.length, outB.length) * 8;
  const pct = totalBits > 0 ? (diffIndices.length / totalBits) * 100 : 0;

  console.log(
    `${label}: ${diffIndices.length}/${totalBits} biți modificați (${pct.toFixed(2)}%)`,
  );
}

function runAvalancheSuite(): void {
  const encoder = new TextEncoder();

  // 1. AES-128 (128 biți)
  const aesPlainA = getRandomBytes(16);
  const aesPlainB = flipSingleBit(aesPlainA, 0, 0);
  const aesKey = getRandomBytes(16);

  const aesCipherA = runAes128Block(aesPlainA, aesKey, "encrypt").finalOutput;
  const aesCipherB = runAes128Block(aesPlainB, aesKey, "encrypt").finalOutput;
  measureAvalanche("AES-128 (1 bit flip în plaintext)", aesCipherA, aesCipherB);

  // 2. DES (64 biți)
  const desPlainA = getRandomBytes(8);
  const desPlainB = flipSingleBit(desPlainA, 0, 0);
  const desKey = getRandomBytes(8);

  const desCipherA = runDesBlock(desPlainA, desKey, "encrypt").finalOutput;
  const desCipherB = runDesBlock(desPlainB, desKey, "encrypt").finalOutput;
  measureAvalanche("DES (1 bit flip în plaintext)", desCipherA, desCipherB);

  // 3. SHA-256 (256 biți)
  const shaMsgA = encoder.encode("nucleu-criptografic-test-mesaj");
  const shaMsgB = flipSingleBit(shaMsgA, 0, 0);

  const shaDigestA = runSha256(shaMsgA).finalOutput;
  const shaDigestB = runSha256(shaMsgB).finalOutput;
  measureAvalanche("SHA-256 (1 bit flip în mesaj)", shaDigestA, shaDigestB);
}

runAvalancheSuite();
