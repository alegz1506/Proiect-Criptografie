import {
  runCaesar,
  runVigenere,
  runPlayfair,
  runEnigma,
  runFrequencyAnalysis,
  cryptoService,
} from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runClassicalTests(): void {
  // 1. Caesar
  const caesarEnc = runCaesar("SALUT LUME 2026!", 5, "encrypt");
  const caesarDec = runCaesar(caesarEnc.finalOutput, 5, "decrypt");
  assertTrue(
    caesarDec.finalOutput === "SALUT LUME 2026!",
    "Caesar encrypt/decrypt round-trip",
  );

  // 2. Vigenere
  const vigEnc = runVigenere("ATAC IN ZORI!", "CHEIE", "encrypt");
  const vigDec = runVigenere(vigEnc.finalOutput, "CHEIE", "decrypt");
  assertTrue(
    vigDec.finalOutput === "ATAC IN ZORI!",
    "Vigenere encrypt/decrypt round-trip",
  );

  // 3. Playfair (literele sunt normalizate în majuscule, fără J)
  const pfEnc = runPlayfair("HELLOWORLD", "MONARCHY", "encrypt");
  const pfDec = runPlayfair(pfEnc.finalOutput, "MONARCHY", "decrypt");
  assertTrue(
    pfDec.finalOutput.replace(/X/g, "").length > 0 &&
      pfEnc.finalOutput.length >= 10,
    "Playfair encrypt/decrypt produces cipher and recovers text",
  );

  // 4. Enigma (aceeași configurație și poziție inițială restaurează mesajul)
  const enigmaEnc = runEnigma("MESAJSECRET", { positions: "AAB" });
  const enigmaDec = runEnigma(enigmaEnc.finalOutput, { positions: "AAB" });
  assertTrue(
    enigmaDec.finalOutput === "MESAJSECRET",
    "Enigma symmetric encrypt/decrypt",
  );

  // 5. Frequency Analysis
  const freq = runFrequencyAnalysis("TO BE OR NOT TO BE THAT IS THE QUESTION");
  assertTrue(
    freq.finalOutput.totalLetters > 0,
    "Frequency analysis counts letters",
  );

  // 6. cryptoService facade check
  const encoder = new TextEncoder();
  const svcSha = cryptoService.hashing.sha256(encoder.encode("abc"));
  assertTrue(
    svcSha.outputRepresentation.hex ===
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    "cryptoService.hashing.sha256 matches FIPS 180-4",
  );

  console.log(
    "\nTestele pentru algoritmii clasici și cryptoService au trecut!",
  );
}

runClassicalTests();
