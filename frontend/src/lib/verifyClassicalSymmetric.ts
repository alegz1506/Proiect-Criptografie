import {
  bruteForceCaesar,
  cryptoService,
  type AesStepState,
  type AlgorithmResult,
  type DesStepState,
} from "./cryptoClient";
import {
  CLASSICAL_AND_SYMMETRIC_CATALOG,
  rankCaesarCandidates,
  verifyAes128Roundtrip,
  verifyDesRoundtrip,
} from "./analysisHelpers";

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, "");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function showResult<TState, TOutput>(label: string, res: AlgorithmResult<TState, TOutput>, finalHex?: string) {
  console.log(`\n=== ${label} ===`);
  console.log("Pași:", res.steps.length, "| Final:", finalHex ?? res.finalOutput);
}

function main() {
  console.log("Catalog rute pregătit:", CLASSICAL_AND_SYMMETRIC_CATALOG.map((r) => r.id).join(", "));

  const caesar = cryptoService.classical.caesar("HELLO WORLD", 3, "encrypt");
  showResult("Cezar", caesar);
  console.log("Brute force (shift 3):", bruteForceCaesar(caesar.finalOutput).find((c) => c.shift === 3)?.decryptedText);

  const ranked = rankCaesarCandidates(caesar.finalOutput);
  console.log("Top 3 candidați analiză frecvență:");
  for (const c of ranked.slice(0, 3)) {
    console.log(`  shift ${c.shift}: "${c.decryptedText}" (scor: ${c.chiSquared.toFixed(2)})`);
  }

  showResult("Vigenère", cryptoService.classical.vigenere("HELLO WORLD", "SECRET", "encrypt"));
  showResult("Playfair", cryptoService.classical.playfair("HELLO WORLD", "SECRET", "encrypt"));
  showResult("Enigma", cryptoService.classical.enigma("HELLO", { rotors: ["I", "II", "III"], positions: "AAA" }));

  const aesReport = verifyAes128Roundtrip(
    hexToBytes("00112233445566778899aabbccddeeff"),
    hexToBytes("000102030405060708090a0b0c0d0e0f"),
  );
  console.log("\n=== AES-128 roundtrip ===", aesReport);

  const desReport = verifyDesRoundtrip(
    hexToBytes("0123456789abcdef"),
    hexToBytes("133457799bbcdff1"),
  );
  console.log("\n=== DES roundtrip ===", desReport);
}

main();