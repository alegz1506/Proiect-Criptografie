import { runAes128Block } from "../core/symmetric/aes";
import { runDesBlock } from "../core/symmetric/des";
import { runSha256 } from "../core/hashing/sha256";
import { runHmacSha256, verifyHmacSha256 } from "../core/hashing/hmac";
import {
  generateRsaKeyPair,
  runRsaDecrypt,
  runRsaEncrypt,
} from "../core/asymmetric/rsa";
import {
  RFC3526_GROUP14_2048,
  runDiffieHellmanExchange,
} from "../core/asymmetric/diffieHellman";
import { bytesToHex } from "../core/utils/bitOperations";

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, "");
  if (clean.length % 2 !== 0) {
    throw new Error(`Lungime hex impară: ${clean}`);
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function assertEqualHex(actual: string, expected: string, label: string): void {
  const a = actual.toLowerCase();
  const e = expected.toLowerCase();
  if (a !== e) {
    throw new Error(`[FAIL] ${label}\n  Așteptat: ${e}\n  Primit:  ${a}`);
  }
  console.log(`[PASS] ${label}`);
}

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runAllTests(): void {
  const encoder = new TextEncoder();

  // 1. FIPS 197 Appendix B — AES-128 test vector
  const aesPlain = hexToBytes("00112233445566778899aabbccddeeff");
  const aesKey = hexToBytes("000102030405060708090a0b0c0d0e0f");
  const expectedAesCipher = "69c4e0d86a7b0430d8cdb78070b4c55a";

  const aesEnc = runAes128Block(aesPlain, aesKey, "encrypt");
  assertEqualHex(
    bytesToHex(aesEnc.finalOutput),
    expectedAesCipher,
    "AES-128 Encrypt (FIPS 197)",
  );

  const aesDec = runAes128Block(aesEnc.finalOutput, aesKey, "decrypt");
  assertEqualHex(
    bytesToHex(aesDec.finalOutput),
    bytesToHex(aesPlain),
    "AES-128 Decrypt round-trip",
  );

  // 2. DES encrypt + decrypt round-trip
  const desPlain = hexToBytes("0123456789abcdef");
  const desKey = hexToBytes("133457799bbcdff1");
  const desEnc = runDesBlock(desPlain, desKey, "encrypt");
  assertEqualHex(
    bytesToHex(desEnc.finalOutput),
    "85e813540f0ab405",
    "DES Encrypt (FIPS 46)",
  );
  const desDec = runDesBlock(desEnc.finalOutput, desKey, "decrypt");
  assertEqualHex(
    bytesToHex(desDec.finalOutput),
    bytesToHex(desPlain),
    "DES Encrypt/Decrypt round-trip",
  );

  // 3. FIPS 180-4 — SHA-256 test vectors
  const shaEmpty = runSha256(new Uint8Array(0));
  assertEqualHex(
    bytesToHex(shaEmpty.finalOutput),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "SHA-256 empty message",
  );

  const shaAbc = runSha256(encoder.encode("abc"));
  assertEqualHex(
    bytesToHex(shaAbc.finalOutput),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    'SHA-256 "abc"',
  );

  // 4. HMAC-SHA256
  const hmacKey = encoder.encode("secret-key");
  const hmacMsg = encoder.encode("message-payload");
  const hmacRes = runHmacSha256(hmacMsg, hmacKey);
  assertTrue(
    verifyHmacSha256(hmacMsg, hmacKey, hmacRes.finalOutput),
    "HMAC-SHA256 sign & verify",
  );
  assertTrue(
    !verifyHmacSha256(
      encoder.encode("tampered-payload"),
      hmacKey,
      hmacRes.finalOutput,
    ),
    "HMAC-SHA256 detects tampered message",
  );

  // 5. RSA keygen + encrypt + decrypt
  const rsaKeys = generateRsaKeyPair(256);
  const rsaMsg = encoder.encode("RSA-OK");
  const rsaEnc = runRsaEncrypt(rsaMsg, rsaKeys.publicKey);
  const rsaDec = runRsaDecrypt(rsaEnc.finalOutput, rsaKeys.privateKey);
  assertEqualHex(
    bytesToHex(rsaDec.finalOutput),
    bytesToHex(rsaMsg),
    "RSA Encrypt/Decrypt round-trip",
  );

  // 6. Diffie-Hellman exchange
  const dhRes = runDiffieHellmanExchange(RFC3526_GROUP14_2048);
  assertTrue(
    dhRes.finalOutput.length > 0,
    "Diffie-Hellman shared secret derived",
  );

  console.log("\nToate testele criptografice au trecut cu succes!");
}

runAllTests();
