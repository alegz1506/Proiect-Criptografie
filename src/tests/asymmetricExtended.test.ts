import {
  generateRsaKeyPair,
  runRsaEncrypt,
  runRsaDecrypt,
  RFC3526_GROUP14_2048,
  runDiffieHellmanExchange,
  bytesToHex,
  bytesToText,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runAsymmetricExtendedTests(): void {
  const encoder = new TextEncoder();

  // 1. RSA-512 pe mesaj mai lung
  const keys512 = generateRsaKeyPair(512);
  const message = "Mesaj de test RSA-512 pentru nucleul criptografic";
  const enc = runRsaEncrypt(encoder.encode(message), keys512.publicKey);
  const dec = runRsaDecrypt(enc.finalOutput, keys512.privateKey);
  assertTrue(
    bytesToText(dec.finalOutput) === message,
    "RSA-512 encrypt/decrypt preserves longer message",
  );

  // 2. Diffie-Hellman cu chei private diferite produce secrete diferite
  const exchangeA = runDiffieHellmanExchange(
    RFC3526_GROUP14_2048,
    1001n,
    2002n,
  );
  const exchangeB = runDiffieHellmanExchange(
    RFC3526_GROUP14_2048,
    3003n,
    4004n,
  );
  assertTrue(
    bytesToHex(exchangeA.finalOutput) !== bytesToHex(exchangeB.finalOutput),
    "Diffie-Hellman produces distinct shared secrets for distinct private keys",
  );

  console.log("\nTestele extinse pentru criptografia asimetrică au trecut!");
}

runAsymmetricExtendedTests();
