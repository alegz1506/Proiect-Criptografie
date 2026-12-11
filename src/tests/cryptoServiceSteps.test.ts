import { cryptoService, RFC3526_GROUP14_2048 } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runCryptoServiceStepsTests(): void {
  const encoder = new TextEncoder();

  // 1. Clasic: Caesar
  const caesarRes = cryptoService.execute({
    algorithm: "caesar",
    mode: "encrypt",
    input: encoder.encode("SALUT ECHIPA"),
    shift: 5,
  });
  assertTrue(
    caesarRes.finalOutput.length > 0,
    "cryptoService caesar produces output",
  );
  assertTrue(
    caesarRes.steps.length > 0 &&
      caesarRes.steps.every(
        (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
      ),
    "cryptoService caesar returns valid steps",
  );

  // 2. Simetric: AES-128 block
  const aesRes = cryptoService.execute({
    algorithm: "aes-128",
    mode: "encrypt",
    input: new Uint8Array(16).fill(0x11),
    key: new Uint8Array(16).fill(0x22),
  });
  assertTrue(
    aesRes.finalOutput.length === 16,
    "cryptoService aes-128 produces 16-byte output",
  );
  assertTrue(
    aesRes.steps.length > 0 &&
      aesRes.steps.every(
        (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
      ),
    "cryptoService aes-128 returns valid steps",
  );

  // 3. Hash: SHA-256
  const shaRes = cryptoService.execute({
    algorithm: "sha-256",
    input: encoder.encode("verificare-crypto-service"),
  });
  assertTrue(
    shaRes.finalOutput.length === 32,
    "cryptoService sha-256 produces 32-byte digest",
  );
  assertTrue(
    shaRes.steps.length > 0 &&
      shaRes.steps.every(
        (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
      ),
    "cryptoService sha-256 returns valid steps",
  );

  // 4. Asimetric: Diffie-Hellman
  const dhRes = cryptoService.execute({
    algorithm: "diffie-hellman",
    group: RFC3526_GROUP14_2048,
    privateKeyA: 123456789n,
    privateKeyB: 987654321n,
  });
  assertTrue(
    dhRes.finalOutput.length > 0,
    "cryptoService diffie-hellman produces shared secret bytes",
  );
  assertTrue(
    dhRes.steps.length > 0 &&
      dhRes.steps.every(
        (s) => s.title.trim().length > 0 && s.description.trim().length > 0,
      ),
    "cryptoService diffie-hellman returns valid steps",
  );

  console.log(
    "\nTestele pentru pașii și execuția prin cryptoService au trecut!",
  );
}

runCryptoServiceStepsTests();
