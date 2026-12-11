import type {
  AlgorithmResult,
  DataRepresentation,
} from "../types/crypto.types";
import { bytesToBinary, bytesToHex, bytesToText } from "./utils/bitOperations";
import { runCaesar, type CaesarMode } from "./classical/caesar";
import { runVigenere, type VigenereMode } from "./classical/vigenere";
import { runPlayfair, type PlayfairMode } from "./classical/playfair";
import { runEnigma, type EnigmaConfig } from "./classical/enigma";
import { runFrequencyAnalysis } from "./classical/frequencyAnalysis";
import { runAes128Block, type AesStepState } from "./symmetric/aes";
import { runDesBlock, type DesStepState } from "./symmetric/des";
import { runSha256, type Sha256StepState } from "./hashing/sha256";
import {
  runHmacSha256,
  verifyHmacSha256,
  type HmacStepState,
} from "./hashing/hmac";
import {
  generateRsaKeyPair,
  runRsaDecrypt,
  runRsaEncrypt,
  type RsaKeyPair,
  type RsaStepState,
} from "./asymmetric/rsa";
import {
  RFC3526_GROUP14_2048,
  runDiffieHellmanExchange,
  type DhGroupParams,
  type DhStepState,
} from "./asymmetric/diffieHellman";

export interface ByteAlgorithmOutput<TStepState> {
  result: AlgorithmResult<TStepState, Uint8Array>;
  outputRepresentation: DataRepresentation;
}

export type CryptoExecutionConfig =
  | {
      algorithm: "caesar";
      mode?: CaesarMode;
      input: Uint8Array;
      shift: number;
    }
  | {
      algorithm: "aes-128";
      mode?: "encrypt" | "decrypt";
      input: Uint8Array;
      key: Uint8Array;
    }
  | {
      algorithm: "sha-256";
      input: Uint8Array;
    }
  | {
      algorithm: "diffie-hellman";
      group: DhGroupParams;
      privateKeyA: bigint;
      privateKeyB: bigint;
    };

function textBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function toRepresentation(bytes: Uint8Array): DataRepresentation {
  return {
    text: bytesToText(bytes),
    hex: bytesToHex(bytes),
    binary: bytesToBinary(bytes),
  };
}

export const cryptoService = {
  classical: {
    caesar: (text: string, shift: number, mode: CaesarMode = "encrypt") =>
      runCaesar(text, shift, mode),
    vigenere: (text: string, key: string, mode: VigenereMode = "encrypt") =>
      runVigenere(text, key, mode),
    playfair: (text: string, key: string, mode: PlayfairMode = "encrypt") =>
      runPlayfair(text, key, mode),
    enigma: (text: string, config: EnigmaConfig = {}) =>
      runEnigma(text, config),
    frequencyAnalysis: (text: string) => runFrequencyAnalysis(text),
  },

  symmetric: {
    aes128Block: (
      block: Uint8Array,
      key: Uint8Array,
      mode: "encrypt" | "decrypt" = "encrypt",
    ): ByteAlgorithmOutput<AesStepState> => {
      const result = runAes128Block(block, key, mode);
      return {
        result,
        outputRepresentation: toRepresentation(result.finalOutput),
      };
    },

    desBlock: (
      block: Uint8Array,
      key: Uint8Array,
      mode: "encrypt" | "decrypt" = "encrypt",
    ): ByteAlgorithmOutput<DesStepState> => {
      const result = runDesBlock(block, key, mode);
      return {
        result,
        outputRepresentation: toRepresentation(result.finalOutput),
      };
    },
  },

  hashing: {
    sha256: (message: Uint8Array): ByteAlgorithmOutput<Sha256StepState> => {
      const result = runSha256(message);
      return {
        result,
        outputRepresentation: toRepresentation(result.finalOutput),
      };
    },

    hmacSha256: (
      message: Uint8Array,
      key: Uint8Array,
    ): ByteAlgorithmOutput<HmacStepState> => {
      const result = runHmacSha256(message, key);
      return {
        result,
        outputRepresentation: toRepresentation(result.finalOutput),
      };
    },

    verifyHmacSha256: (
      message: Uint8Array,
      key: Uint8Array,
      expectedMac: Uint8Array,
    ): boolean => verifyHmacSha256(message, key, expectedMac),
  },

  asymmetric: {
    generateRsaKeyPair: (modulusBits = 512, e: bigint = 65537n): RsaKeyPair =>
      generateRsaKeyPair(modulusBits, e),

    rsaEncrypt: (
      message: Uint8Array,
      publicKey: RsaKeyPair["publicKey"],
    ): ByteAlgorithmOutput<RsaStepState> => {
      const result = runRsaEncrypt(message, publicKey);
      return {
        result,
        outputRepresentation: toRepresentation(result.finalOutput),
      };
    },

    rsaDecrypt: (
      ciphertext: Uint8Array,
      privateKey: RsaKeyPair["privateKey"],
    ): ByteAlgorithmOutput<RsaStepState> => {
      const result = runRsaDecrypt(ciphertext, privateKey);
      return {
        result,
        outputRepresentation: toRepresentation(result.finalOutput),
      };
    },

    diffieHellman: (
      params: DhGroupParams = RFC3526_GROUP14_2048,
      alicePrivateKey?: bigint,
      bobPrivateKey?: bigint,
      privateBits = 256,
    ): ByteAlgorithmOutput<DhStepState> => {
      const result = runDiffieHellmanExchange(
        params,
        alicePrivateKey,
        bobPrivateKey,
        privateBits,
      );
      return {
        result,
        outputRepresentation: toRepresentation(result.finalOutput),
      };
    },
  },

  execute: (
    config: CryptoExecutionConfig,
  ): AlgorithmResult<unknown, Uint8Array> => {
    switch (config.algorithm) {
      case "caesar": {
        const result = runCaesar(
          bytesToText(config.input),
          config.shift,
          config.mode ?? "encrypt",
        );
        return {
          algorithm: result.algorithm,
          steps: result.steps,
          finalOutput: textBytes(result.finalOutput),
          metadata: result.metadata,
        };
      }
      case "aes-128": {
        const result = runAes128Block(
          config.input,
          config.key,
          config.mode ?? "encrypt",
        );
        return result;
      }
      case "sha-256": {
        const result = runSha256(config.input);
        return result;
      }
      case "diffie-hellman": {
        const result = runDiffieHellmanExchange(
          config.group,
          config.privateKeyA,
          config.privateKeyB,
        );
        return result;
      }
      default: {
        const exhaustive: never = config;
        throw new Error(`Algoritm necunoscut: ${String(exhaustive)}`);
      }
    }
  },
};
