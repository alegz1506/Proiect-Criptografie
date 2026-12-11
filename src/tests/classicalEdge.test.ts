import {
  runCaesar,
  runVigenere,
  runPlayfair,
  runEnigma,
  runFrequencyAnalysis,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runClassicalEdgeTests(): void {
  assertTrue(
    runCaesar("", 3, "encrypt").finalOutput === "",
    "Caesar handles empty string",
  );
  assertTrue(
    runVigenere("", "KEY", "encrypt").finalOutput === "",
    "Vigenere handles empty string",
  );
  assertTrue(
    runEnigma("", { positions: "AAA" }).finalOutput === "",
    "Enigma handles empty string",
  );

  const emptyFreq = runFrequencyAnalysis("12345 !@#");
  assertTrue(
    emptyFreq.finalOutput.totalLetters === 0,
    "Frequency analysis reports 0 letters when none are present",
  );

  const pfOdd = runPlayfair("LETTER", "KEY", "encrypt");
  assertTrue(
    pfOdd.finalOutput.length > 0 && pfOdd.finalOutput.length % 2 === 0,
    "Playfair outputs even-length digraph cipher text",
  );

  console.log(
    "\nTestele pentru cazurile limită ale criptografiei clasice au trecut!",
  );
}

runClassicalEdgeTests();
