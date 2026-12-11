import { cryptoService, bytesToHex } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runServiceIntegrationTests(): void {
  const encoder = new TextEncoder();

  // 1. Symmetric via cryptoService
  const aesKey = new Uint8Array(16).fill(0x05);
  const aesBlock = new Uint8Array(16).fill(0x0a);
  const aesEnc = cryptoService.symmetric.aes128Block(
    aesBlock,
    aesKey,
    "encrypt",
  );
  const aesDec = cryptoService.symmetric.aes128Block(
    aesEnc.result.finalOutput,
    aesKey,
    "decrypt",
  );
  assertTrue(
    bytesToHex(aesDec.result.finalOutput) === bytesToHex(aesBlock) &&
      aesEnc.outputRepresentation.hex.length === 32,
    "cryptoService AES-128 round-trip and representation",
  );

  const desKey = new Uint8Array(8).fill(0x12);
  const desBlock = new Uint8Array(8).fill(0x34);
  const desEnc = cryptoService.symmetric.desBlock(desBlock, desKey, "encrypt");
  const desDec = cryptoService.symmetric.desBlock(
    desEnc.result.finalOutput,
    desKey,
    "decrypt",
  );
  assertTrue(
    bytesToHex(desDec.result.finalOutput) === bytesToHex(desBlock) &&
      desEnc.outputRepresentation.hex.length === 16,
    "cryptoService DES round-trip and representation",
  );

  // 2. Hashing & HMAC via cryptoService
  const msg = encoder.encode("service-check");
  const secret = encoder.encode("service-key");
  const hmacOut = cryptoService.hashing.hmacSha256(msg, secret);
  assertTrue(
    cryptoService.hashing.verifyHmacSha256(
      msg,
      secret,
      hmacOut.result.finalOutput,
    ) && hmacOut.outputRepresentation.hex.length === 64,
    "cryptoService HMAC-SHA256 sign & verify",
  );

  // 3. Asymmetric via cryptoService
  const rsaKeys = cryptoService.asymmetric.generateRsaKeyPair(256);
  const rsaEnc = cryptoService.asymmetric.rsaEncrypt(
    encoder.encode("OK"),
    rsaKeys.publicKey,
  );
  const rsaDec = cryptoService.asymmetric.rsaDecrypt(
    rsaEnc.result.finalOutput,
    rsaKeys.privateKey,
  );
  assertTrue(
    rsaDec.outputRepresentation.text === "OK",
    "cryptoService RSA encrypt/decrypt round-trip",
  );

  const dhOut = cryptoService.asymmetric.diffieHellman(undefined, 111n, 222n);
  assertTrue(
    dhOut.result.finalOutput.length > 0 &&
      dhOut.outputRepresentation.hex.length > 0,
    "cryptoService Diffie-Hellman exchange",
  );

  console.log("\nTestele de integrare prin cryptoService au trecut!");
}

runServiceIntegrationTests();
