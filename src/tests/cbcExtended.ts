import {
  applyPkcs7Padding,
  removePkcs7Padding,
  encryptCbc,
  decryptCbc,
  runAes128Block,
  runDesBlock,
  bytesToText,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runCbcExtendedTests(): void {
  const encoder = new TextEncoder();

  // 1. Padding PKCS#7 pe diverse lungimi de bloc (8 și 16)
  for (const blockSize of [8, 16]) {
    for (const len of [0, 1, blockSize - 1, blockSize, blockSize * 2 + 1]) {
      const raw = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        raw[i] = (i * 13 + 7) & 0xff;
      }
      const padded = applyPkcs7Padding(raw, blockSize);
      assertTrue(
        padded.length % blockSize === 0 && padded.length > raw.length,
        `PKCS#7 pads ${len} bytes to multiple of ${blockSize}`,
      );
      const unpadded = removePkcs7Padding(padded, blockSize);
      assertTrue(
        unpadded.length === raw.length &&
          unpadded.every((v, idx) => v === raw[idx]),
        `PKCS#7 unpads back to exact ${len} bytes (blockSize=${blockSize})`,
      );
    }
  }

  // 2. CBC round-trip pe AES-128 și DES cu mesaj multi-bloc
  const message =
    "Acesta este un mesaj mai lung pentru testarea modului CBC pe mai multe blocuri!";
  const plainBytes = encoder.encode(message);

  const aesKey = new Uint8Array(16).fill(0x2b);
  const aesIv = new Uint8Array(16).fill(0x01);
  const aesEnc = encryptCbc(
    plainBytes,
    aesKey,
    aesIv,
    16,
    (b, k) => runAes128Block(b, k, "encrypt").finalOutput,
  );
  const aesDec = decryptCbc(
    aesEnc.finalOutput,
    aesKey,
    aesIv,
    16,
    (b, k) => runAes128Block(b, k, "decrypt").finalOutput,
  );
  assertTrue(
    bytesToText(aesDec.finalOutput) === message,
    "AES-128 CBC decrypts multi-block message",
  );

  const desKey = new Uint8Array(8).fill(0x13);
  const desIv = new Uint8Array(8).fill(0x04);
  const desEnc = encryptCbc(
    plainBytes,
    desKey,
    desIv,
    8,
    (b, k) => runDesBlock(b, k, "encrypt").finalOutput,
  );
  const desDec = decryptCbc(
    desEnc.finalOutput,
    desKey,
    desIv,
    8,
    (b, k) => runDesBlock(b, k, "decrypt").finalOutput,
  );
  assertTrue(
    bytesToText(desDec.finalOutput) === message,
    "DES CBC decrypts multi-block message",
  );

  console.log("\nTestele extinse pentru PKCS#7 și modul CBC au trecut!");
}

runCbcExtendedTests();
