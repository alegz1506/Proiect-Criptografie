import {
  runAes128Block,
  runDesBlock,
  runSha256,
  runDiffieHellmanExchange,
} from "../core";
import type { AlgorithmResult, CryptoStep } from "../types/crypto.types";

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}`);
  }
  console.log(`[PASS] ${label}`);
}

function assertValidSteps<TState, TOutput>(
  res: AlgorithmResult<TState, TOutput>,
  label: string,
): void {
  assertTrue(
    res.steps.length > 0 && Boolean(res.metadata),
    `${label} has steps and metadata`,
  );

  res.steps.forEach((step: CryptoStep<TState>, idx: number) => {
    const validOrder = step.stepNumber === idx;
    const hasLabels = Boolean(step.title) && Boolean(step.description);
    const hasRep =
      step.representation !== undefined &&
      typeof step.representation.hex === "string" &&
      typeof step.representation.binary === "string";
    const hasDiffs = Array.isArray(step.changedBitIndices);

    if (!validOrder || !hasLabels || !hasRep || !hasDiffs) {
      throw new Error(`[FAIL] ${label} invalid step at index ${idx}`);
    }
  });

  console.log(
    `[PASS] ${label} step schema is valid across ${res.steps.length} step(s)`,
  );
}

function runStepsSchemaTests(): void {
  const encoder = new TextEncoder();

  const aes = runAes128Block(
    new Uint8Array(16).fill(1),
    new Uint8Array(16).fill(2),
    "encrypt",
  );
  assertValidSteps(aes, "AES-128");

  const des = runDesBlock(
    new Uint8Array(8).fill(3),
    new Uint8Array(8).fill(4),
    "encrypt",
  );
  assertValidSteps(des, "DES");

  const sha = runSha256(encoder.encode("schema-check"));
  assertValidSteps(sha, "SHA-256");

  const dh = runDiffieHellmanExchange(undefined, 55n, 77n);
  assertValidSteps(dh, "Diffie-Hellman");

  console.log(
    "\nTestele pentru schema pașilor intermediari (CryptoStep) au trecut!",
  );
}

runStepsSchemaTests();
