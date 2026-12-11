import type { BenchmarkResult } from "../../types/crypto.types";

export interface BenchmarkOptions {
  operation: string;
  inputSizeBytes: number;
  iterations?: number;
  warmupIterations?: number;
}

export interface BenchmarkFunctionOptions {
  iterations?: number;
  warmupIterations?: number;
  payloadBytes?: number;
}

export interface BenchmarkFunctionResult {
  label: string;
  iterations: number;
  avgMs: number;
  opsPerSec: number;
  throughputMBps?: number;
}

export function benchmarkFunction<T>(
  label: string,
  fn: () => T,
  options: BenchmarkFunctionOptions = {},
): BenchmarkFunctionResult {
  const iterations = Math.max(1, options.iterations ?? 100);
  const warmupIterations = Math.max(
    0,
    options.warmupIterations ?? Math.min(10, Math.floor(iterations / 5)),
  );

  for (let i = 0; i < warmupIterations; i++) {
    fn();
  }

  const startTime = performance.now();
  for (let i = 0; i < iterations; i++) {
    fn();
  }
  const totalTimeMs = Math.max(0, performance.now() - startTime);
  const avgMs = totalTimeMs / iterations;
  const opsPerSec = avgMs > 0 ? 1000 / avgMs : 0;
  const payloadBytes = options.payloadBytes ?? 0;
  const throughputMBps =
    payloadBytes > 0 && totalTimeMs > 0
      ? (payloadBytes * iterations) / (1024 * 1024) / (totalTimeMs / 1000)
      : undefined;

  return {
    label,
    iterations,
    avgMs,
    opsPerSec,
    throughputMBps,
  };
}

export function runBenchmark<T>(
  label: string,
  fn: () => T,
): { durationMs: number; lastValue: T };
export function runBenchmark<T>(
  fn: () => T,
  options: BenchmarkOptions,
): { result: BenchmarkResult; lastValue: T };
export function runBenchmark<T>(
  fnOrLabel: (() => T) | string,
  fnOrOptions: (() => T) | BenchmarkOptions,
): { durationMs: number; lastValue: T } | { result: BenchmarkResult; lastValue: T } {
  if (typeof fnOrLabel === "string" && typeof fnOrOptions === "function") {
    const startTime = performance.now();
    const lastValue = fnOrOptions();
    return {
      durationMs: Math.max(0, performance.now() - startTime),
      lastValue,
    };
  }

  if (typeof fnOrLabel !== "function") {
    throw new Error("Funcția de benchmark nu este validă.");
  }
  const fn = fnOrLabel;
  const options = fnOrOptions as BenchmarkOptions;
  const iterations = Math.max(1, options.iterations ?? 100);
  const warmupIterations = Math.max(
    0,
    options.warmupIterations ?? Math.min(10, Math.floor(iterations / 5)),
  );

  // Încălzire (warmup) pentru a stabiliza timpii JIT
  for (let i = 0; i < warmupIterations; i++) {
    fn();
  }

  let lastValue!: T;
  const startTime = performance.now();

  for (let i = 0; i < iterations; i++) {
    lastValue = fn();
  }

  const endTime = performance.now();
  const totalTimeMs = Math.max(0, endTime - startTime);
  const averageTimeMs = totalTimeMs / iterations;
  const opsPerSecond = averageTimeMs > 0 ? 1000 / averageTimeMs : 0;

  return {
    result: {
      operation: options.operation,
      inputSizeBytes: options.inputSizeBytes,
      iterations,
      totalTimeMs,
      averageTimeMs,
      opsPerSecond,
    },
    lastValue,
  };
}

export async function runAsyncBenchmark<T>(
  fn: () => Promise<T>,
  options: BenchmarkOptions,
): Promise<{ result: BenchmarkResult; lastValue: T }> {
  const iterations = Math.max(1, options.iterations ?? 50);
  const warmupIterations = Math.max(
    0,
    options.warmupIterations ?? Math.min(5, Math.floor(iterations / 5)),
  );

  for (let i = 0; i < warmupIterations; i++) {
    await fn();
  }

  let lastValue!: T;
  const startTime = performance.now();

  for (let i = 0; i < iterations; i++) {
    lastValue = await fn();
  }

  const endTime = performance.now();
  const totalTimeMs = Math.max(0, endTime - startTime);
  const averageTimeMs = totalTimeMs / iterations;
  const opsPerSecond = averageTimeMs > 0 ? 1000 / averageTimeMs : 0;

  return {
    result: {
      operation: options.operation,
      inputSizeBytes: options.inputSizeBytes,
      iterations,
      totalTimeMs,
      averageTimeMs,
      opsPerSecond,
    },
    lastValue,
  };
}
