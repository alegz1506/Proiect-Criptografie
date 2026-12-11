import {
  pkcs7Pad,
  pkcs7Unpad,
  runBlockCipherCbc,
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

function runCbcAndPaddingTests(): void {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  // 1. PKCS#7 padding & unpadding
  const rawShort = encoder.encode("SALUT");
  const padded16 = pkcs7Pad(rawShort, 16);
  assertTrue(padded16.length === 16, "PKCS#7 pads short message to 16 bytes");
  const unpadded16 = pkcs7Unpad(padded16, 16);
  assertTrue(
    bytesToHex(unpadded16) === bytesToHex(rawShort),
    "PKCS#7 unpad restores original bytes",
  );

  const exactBlock = encoder.encode("1234567890123456"); // 16 bytes
  const paddedExact = pkcs7Pad(exactBlock, 16);
  assertTrue(
    paddedExact.length === 32,
    "PKCS#7 adds full extra block when input is exact multiple",
  );

  // 2. AES-128 CBC multi-block round-trip
  const aesKey = encoder.encode("0123456789abcdef"); // 16 bytes
  const aesIv = encoder.encode("fedcba9876543210"); // 16 bytes
  const longMessage = encoder.encode(
    "Mesaj mai lung de un bloc AES-128 pentru verificarea modului CBC si a padding-ului PKCS#7.",
  );

  const aesCipher = runBlockCipherCbc(
    longMessage,
    aesKey,
    aesIv,
    16,
    (block, key, mode) => runAes128Block(block, key, mode).finalOutput,
    "encrypt",
  );
  const aesDecrypted = runBlockCipherCbc(
    aesCipher,
    aesKey,
    aesIv,
    16,
    (block, key, mode) => runAes128Block(block, key, mode).finalOutput,
    "decrypt",
  );
  assertTrue(
    decoder.decode(aesDecrypted) === decoder.decode(longMessage),
    "AES-128 CBC encrypt/decrypt round-trip on multi-block message",
  );

  // 3. DES CBC round-trip (8-byte blocks)
  const desKey = encoder.encode("8byteKey"); // 8 bytes
  const desIv = encoder.encode("8byte_IV"); // 8 bytes
  const desCipher = runBlockCipherCbc(
    longMessage,
    desKey,
    desIv,
    8,
    (block, key, mode) => runDesBlock(block, key, mode).finalOutput,
    "encrypt",
  );
  const desDecrypted = runBlockCipherCbc(
    desCipher,
    desKey,
    desIv,
    8,
    (block, key, mode) => runDesBlock(block, key, mode).finalOutput,
    "decrypt",
  );
  assertTrue(
    decoder.decode(desDecrypted) === decoder.decode(longMessage),
    "DES CBC encrypt/decrypt round-trip on multi-block message",
  );

  console.log("\nTestele pentru PKCS#7 și CBC au trecut!");
}

runCbcAndPaddingTests();
