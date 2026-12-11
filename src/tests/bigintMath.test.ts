import {
  gcdBigInt,
  modInverseBigInt,
  modPowBigInt,
  bytesToBigInt,
  bigIntToBytes,
} from "../core/asymmetric/rsa";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runBigIntMathTests(): void {
  assertTrue(gcdBigInt(48n, 18n) === 6n, "gcdBigInt(48, 18) === 6");
  assertTrue(gcdBigInt(17n, 31n) === 1n, "gcdBigInt(17, 31) === 1");

  const e = 65537n;
  const phi = (61n - 1n) * (53n - 1n); // 3120
  const inv = modInverseBigInt(e, phi);
  assertTrue(
    (e * inv) % phi === 1n,
    "modInverseBigInt satisfies (e * d) mod phi === 1",
  );

  assertTrue(
    modPowBigInt(2n, 10n, 1000n) === 24n,
    "modPowBigInt(2, 10, 1000) === 24",
  );
  assertTrue(
    modPowBigInt(12345n, 0n, 97n) === 1n,
    "modPowBigInt with exponent 0 returns 1",
  );

  const original = 0x010203040506070809n;
  const roundTrip = bytesToBigInt(bigIntToBytes(original));
  assertTrue(
    roundTrip === original,
    "bigIntToBytes and bytesToBigInt preserve large integers",
  );

  console.log("\nTestele pentru aritmetica modulară BigInt au trecut!");
}

runBigIntMathTests();
