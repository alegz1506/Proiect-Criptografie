export type RepresentationFormat = "text" | "hex" | "binary";

export interface DataRepresentation {
  text: string;
  hex: string;
  binary: string;
}

export interface CryptoStep<TState = unknown> {
  stepNumber: number;
  title: string;
  description: string;
  state: TState;
  representation?: DataRepresentation;
  changedBitIndices?: number[];
  highlightCells?: Array<[number, number]>;
}

export interface AlgorithmResult<TState = unknown, TOutput = unknown> {
  algorithm: string;
  steps: CryptoStep<TState>[];
  finalOutput: TOutput;
  textOutput?: TOutput;
  metadata?: Record<string, string | number | boolean | string[]>;
}

export type TextAlgorithmResult<TState = unknown> =
  AlgorithmResult<TState, string> & { textOutput: string };

export interface FrequencyEntry {
  char: string;
  count: number;
  percentage: number;
}

export interface AvalancheResult {
  inputA: DataRepresentation;
  inputB: DataRepresentation;
  outputA: DataRepresentation;
  outputB: DataRepresentation;
  differingBits: number;
  totalBits: number;
  avalanchePercentage: number;
}

export interface BenchmarkResult {
  operation: string;
  inputSizeBytes: number;
  iterations: number;
  totalTimeMs: number;
  averageTimeMs: number;
  opsPerSecond: number;
}
