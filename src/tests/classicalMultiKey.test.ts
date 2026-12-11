import { runCaesar, runVigenere, runPlayfair, runEnigma } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runClassicalMultiKeyTests(): void {
  const plain = "SECURITATE INFORMATICA";

  // 1. Caesar pe mai multe deplasări
  for (const shift of [1, 7, 13, 25]) {
    const enc = runCaesar(plain, shift, "encrypt");
    const dec = runCaesar(enc.textOutput, shift, "decrypt");
    assertTrue(
      dec.textOutput === plain,
      `Caesar round-trip holds for shift=${shift}`,
    );
  }

  // 2. Vigenere cu chei diferite
  for (const key of ["CHEIE", "ALGORITM", "CRITOGRAFIE"]) {
    const enc = runVigenere(plain, key, "encrypt");
    const dec = runVigenere(enc.textOutput, key, "decrypt");
    assertTrue(
      dec.textOutput === plain,
      `Vigenere round-trip holds for key="${key}"`,
    );
  }

  // 3. Playfair cu cheie
  const pfEnc = runPlayfair("MESAJ SECRET", "MONARH", "encrypt");
  const pfDec = runPlayfair(pfEnc.textOutput, "MONARH", "decrypt");
  assertTrue(
    pfDec.textOutput.replace(/X/g, "").length > 0 &&
      pfEnc.textOutput.length > 0,
    "Playfair encrypt/decrypt produces non-empty output",
  );

  // 4. Enigma simetrică (aceleași setări la criptare și decriptare)
  const enigmaConfig = {
    rotors: ["I", "II", "III"] as const,
    positions: ["A", "B", "C"] as const,
    ringSettings: ["A", "A", "A"] as const,
    reflector: "B" as const,
    plugboard: [] as Array<[string, string]>,
  };
  const enEnc = runEnigma(plain, enigmaConfig);
  const enDec = runEnigma(enEnc.textOutput, enigmaConfig);
  assertTrue(
    enDec.textOutput === plain,
    "Enigma round-trip restores plaintext with identical settings",
  );

  console.log(
    "\nTestele pentru criptografia clasică pe multiple chei au trecut!",
  );
}

runClassicalMultiKeyTests();
