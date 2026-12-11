import {
  runCaesar,
  runVigenere,
  runEnigma,
  runFrequencyAnalysis,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runClassicalAnalysisTests(): void {
  // 1. Shift mare / negativ la Caesar și păstrarea punctuației
  const sampleText = "Secret, 123! Test.";
  const encLargeShift = runCaesar(sampleText, 29, "encrypt"); // 29 mod 26 === 3
  const encShift3 = runCaesar(sampleText, 3, "encrypt");
  assertTrue(
    encLargeShift.finalOutput === encShift3.finalOutput,
    "Caesar normalizes shifts modulo 26 (29 === 3)",
  );
  const decLargeShift = runCaesar(encLargeShift.finalOutput, 29, "decrypt");
  assertTrue(
    decLargeShift.finalOutput === sampleText,
    "Caesar preserves punctuation and digits",
  );

  // 2. Vigenere cu cheie scurtă pe text cu spații și semne
  const vigMsg = "CRYPTOGRAPHY IN TYPESCRIPT 2026.";
  const vigEnc = runVigenere(vigMsg, "KEY", "encrypt");
  const vigDec = runVigenere(vigEnc.finalOutput, "KEY", "decrypt");
  assertTrue(
    vigDec.finalOutput === vigMsg,
    "Vigenere round-trip preserves non-letters",
  );

  // 3. Enigma sensibilă la poziția inițială a rotoarelor
  const enigmaA = runEnigma("ATTACKATDAWN", { positions: "AAA" });
  const enigmaB = runEnigma("ATTACKATDAWN", { positions: "AAB" });
  assertTrue(
    enigmaA.finalOutput !== enigmaB.finalOutput,
    "Enigma changes output when rotor initial position differs",
  );

  // 4. Frequency Analysis pe text lung
  const longEnglish =
    "THE ART OF CRYPTOGRAPHY BALANCES MATHEMATICAL RIGOR WITH PRACTICAL ENGINEERING IN MODERN SYSTEMS.";
  const freqRes = runFrequencyAnalysis(longEnglish);
  assertTrue(
    freqRes.finalOutput.totalLetters > 50 && freqRes.steps.length > 0,
    "Frequency analysis produces counts and intermediate steps",
  );

  console.log("\nTestele avansate pentru criptografia clasică au trecut!");
}

runClassicalAnalysisTests();
