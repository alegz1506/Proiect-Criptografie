import { benchmarkFunction } from "../core/utils/benchmark";
import { getRandomBytes } from "../core/utils/entropyCollector";
import { bytesToHex } from "../core/utils/bitOperations";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runBenchmarkAndEntropyTests(): void {
  const zeroBuf = getRandomBytes(0);
  assertTrue(
    zeroBuf.length === 0,
    "getRandomBytes(0) returns empty Uint8Array",
  );

  const sampleA = getRandomBytes(64);
  const sampleB = getRandomBytes(64);
  assertTrue(
    sampleA.length === 64 &&
      sampleB.length === 64 &&
      bytesToHex(sampleA) !== bytesToHex(sampleB),
    "getRandomBytes(64) produces distinct 64-byte buffers",
  );

  let sink = 0;
  const benchWithPayload = benchmarkFunction(
    "Synthetic loop with payload",
    () => {
      for (let i = 0; i < 64; i++) {
        sink = (sink + i) & 0xff;
      }
      return sink;
    },
    { iterations: 25, payloadBytes: 1024 },
  );

  assertTrue(
    benchWithPayload.iterations === 25 &&
      typeof benchWithPayload.throughputMBps === "number" &&
      benchWithPayload.throughputMBps >= 0,
    "benchmarkFunction computes throughputMBps when payloadBytes is provided",
  );

  console.log("\nTestele pentru benchmark și entropie au trecut!");
}

runBenchmarkAndEntropyTests();
