import { runSboxLookup } from "../core";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function runSboxExtendedTests(): void {
  for (const val of [0x00, 0x52, 0xff]) {
    const enc = runSboxLookup(val, "encrypt");
    assertTrue(
      enc.finalOutput.length === 1 && enc.steps.length > 0,
      `S-box encrypt returns 1-byte output and steps for 0x${val.toString(16).padStart(2, "0")}`,
    );

    const dec = runSboxLookup(enc.finalOutput[0], "decrypt");
    assertTrue(
      dec.finalOutput.length === 1 && dec.finalOutput[0] === val,
      `S-box decrypt restores 0x${val.toString(16).padStart(2, "0")}`,
    );
  }

  console.log("\nTestele extinse pentru S-box au trecut!");
}

runSboxExtendedTests();
