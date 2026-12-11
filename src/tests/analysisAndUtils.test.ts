import { runFrequencyAnalysis, getRandomBytes, runBenchmark } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runAnalysisAndUtilsTests(): void {
  // 1. Analiza de frecvență pe un text clar
  const freq = runFrequencyAnalysis("ANALIZA DE FRECVENTA PENTRU TEXT CLAR");
  assertTrue(
    freq.steps.length > 0,
    "runFrequencyAnalysis returns intermediate steps",
  );
  assertTrue(
    freq.finalOutput.length > 0,
    "runFrequencyAnalysis returns non-empty output",
  );

  // 2. Generare octeți aleatori de lungime exactă
  const random32 = getRandomBytes(32);
  assertTrue(
    random32 instanceof Uint8Array && random32.length === 32,
    "getRandomBytes returns exact byte length",
  );

  // 3. Benchmark pe o operație simplă
  const bench = runBenchmark("sample-loop", () => {
    let acc = 0;
    for (let i = 0; i < 1000; i++) {
      acc += i;
    }
    return acc;
  });
  assertTrue(
    typeof bench.durationMs === "number" && bench.durationMs >= 0,
    "runBenchmark measures non-negative durationMs",
  );

  console.log("\nTestele pentru analiza de frecvență și utilitare au trecut!");
}

runAnalysisAndUtilsTests();
