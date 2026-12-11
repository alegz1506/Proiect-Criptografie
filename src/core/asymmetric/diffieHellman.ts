import type {
  AlgorithmResult,
  CryptoStep,
  DataRepresentation,
} from "../../types/crypto.types";
import {
  bytesToBinary,
  bytesToHex,
  bytesToText,
  getDifferingBitIndices,
} from "../utils/bitOperations";
import { getRandomBytes } from "../utils/entropyCollector";
import { bigIntToBytes, modPowBigInt } from "./rsa";

export interface DhGroupParams {
  p: bigint;
  g: bigint;
}

export interface DhPartyKeys {
  privateKey: bigint;
  publicKey: bigint;
}

export interface DhStepState {
  stage:
    | "Group Parameters"
    | "Private & Public Keys"
    | "Public Exchange"
    | "Shared Secret";
  primeHex: string;
  generatorHex: string;
  alicePublicHex: string;
  bobPublicHex: string;
  sharedSecretHex: string;
}

// RFC 3526, Section 3 — 2048-bit MODP Group (Group 14)
export const RFC3526_GROUP14_2048: DhGroupParams = {
  p: BigInt(
    "0x" +
      "FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD1" +
      "29024E088A67CC74020BBEA63B139B22514A08798E3404DD" +
      "EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245" +
      "E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED" +
      "EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3D" +
      "C2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F" +
      "83655D23DCA3AD961C62F356208552BB9ED529077096966D" +
      "670C354E4ABC9804F1746C08CA18217C32905E462E36CE3B" +
      "E39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9" +
      "DE2BCBF6955817183995497CEA956AE515D2261898FA0510" +
      "15728E5A8AACAA68FFFFFFFFFFFFFFFF",
  ),
  g: 2n,
};

function randomPrivateExponent(p: bigint, bits = 256): bigint {
  const maxBits = Math.max(16, Math.min(bits, p.toString(2).length - 2));
  const byteLen = Math.ceil(maxBits / 8);
  const buf = getRandomBytes(byteLen);
  let val = 0n;
  for (let i = 0; i < buf.length; i++) {
    val = (val << 8n) | BigInt(buf[i]);
  }
  const mask = (1n << BigInt(maxBits)) - 1n;
  val = (val & mask) | (1n << BigInt(maxBits - 1));
  // Asigură 2 <= x <= p - 2
  return 2n + (val % (p - 3n));
}

export function generateDhKeyPair(
  params: DhGroupParams = RFC3526_GROUP14_2048,
  privateBits = 256,
): DhPartyKeys {
  if (params.p <= 3n || params.g <= 1n || params.g >= params.p) {
    throw new Error("Parametrii de grup Diffie-Hellman (p, g) sunt invalizi.");
  }
  const privateKey = randomPrivateExponent(params.p, privateBits);
  const publicKey = modPowBigInt(params.g, privateKey, params.p);
  return { privateKey, publicKey };
}

export function computeDhSharedSecret(
  theirPublicKey: bigint,
  myPrivateKey: bigint,
  p: bigint,
): bigint {
  if (theirPublicKey <= 1n || theirPublicKey >= p - 1n) {
    throw new Error(
      "Cheia publică primită este în afara intervalului valid [2, p - 2].",
    );
  }
  return modPowBigInt(theirPublicKey, myPrivateKey, p);
}

function toDhRepresentation(bytes: Uint8Array): DataRepresentation {
  return {
    text: bytesToText(bytes),
    hex: bytesToHex(bytes),
    binary: bytesToBinary(bytes),
  };
}

export function runDiffieHellmanExchange(
  params: DhGroupParams = RFC3526_GROUP14_2048,
  alicePrivateKey?: bigint,
  bobPrivateKey?: bigint,
  privateBits = 256,
): AlgorithmResult<DhStepState, Uint8Array> {
  const alicePriv =
    alicePrivateKey ?? randomPrivateExponent(params.p, privateBits);
  const bobPriv = bobPrivateKey ?? randomPrivateExponent(params.p, privateBits);

  const alicePub = modPowBigInt(params.g, alicePriv, params.p);
  const bobPub = modPowBigInt(params.g, bobPriv, params.p);

  const aliceShared = computeDhSharedSecret(bobPub, alicePriv, params.p);
  const bobShared = computeDhSharedSecret(alicePub, bobPriv, params.p);

  if (aliceShared !== bobShared) {
    throw new Error(
      "Eroare internă: secretele partajate calculate de Alice și Bob nu coincid.",
    );
  }

  const alicePubBytes = bigIntToBytes(alicePub);
  const bobPubBytes = bigIntToBytes(bobPub);
  const sharedSecretBytes = bigIntToBytes(aliceShared);

  const steps: CryptoStep<DhStepState>[] = [];
  let stepCounter = 0;

  const primeHex = params.p.toString(16);
  const generatorHex = params.g.toString(16);

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 1 — Parametrii Comuni de Grup (p, g)",
    description:
      "Numărul prim p și generatorul g sunt agreate public între Alice și Bob.",
    state: {
      stage: "Group Parameters",
      primeHex,
      generatorHex,
      alicePublicHex: "",
      bobPublicHex: "",
      sharedSecretHex: "",
    },
    representation: toDhRepresentation(bigIntToBytes(params.g)),
    changedBitIndices: [],
  });

  steps.push({
    stepNumber: stepCounter++,
    title:
      "Pasul 2 — Chei Private și Chei Publice (A = g^a mod p, B = g^b mod p)",
    description:
      "Alice și Bob își aleg exponenții secreți a, b și calculează cheile publice A și B.",
    state: {
      stage: "Private & Public Keys",
      primeHex,
      generatorHex,
      alicePublicHex: alicePub.toString(16),
      bobPublicHex: bobPub.toString(16),
      sharedSecretHex: "",
    },
    representation: toDhRepresentation(alicePubBytes),
    changedBitIndices: getDifferingBitIndices(
      bigIntToBytes(params.g),
      alicePubBytes,
    ),
  });

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 3 — Schimb Public de Chei (A ↔ B)",
    description:
      "Alice trimite cheia publică A către Bob, iar Bob trimite cheia publică B către Alice peste canalul public.",
    state: {
      stage: "Public Exchange",
      primeHex,
      generatorHex,
      alicePublicHex: alicePub.toString(16),
      bobPublicHex: bobPub.toString(16),
      sharedSecretHex: "",
    },
    representation: toDhRepresentation(bobPubBytes),
    changedBitIndices: getDifferingBitIndices(alicePubBytes, bobPubBytes),
  });

  steps.push({
    stepNumber: stepCounter++,
    title: "Pasul 4 — Secret Comun Partajat (s = B^a mod p = A^b mod p)",
    description:
      "Ambii derivă același secret partajat fără a transmite exponentul privat.",
    state: {
      stage: "Shared Secret",
      primeHex,
      generatorHex,
      alicePublicHex: alicePub.toString(16),
      bobPublicHex: bobPub.toString(16),
      sharedSecretHex: aliceShared.toString(16),
    },
    representation: toDhRepresentation(sharedSecretBytes),
    changedBitIndices: getDifferingBitIndices(bobPubBytes, sharedSecretBytes),
  });

  return {
    algorithm: "Diffie-Hellman Key Exchange",
    steps,
    finalOutput: sharedSecretBytes,
    metadata: {
      modulusBits: params.p.toString(2).length,
      generator: params.g.toString(),
      alicePublicHex: alicePub.toString(16),
      bobPublicHex: bobPub.toString(16),
      sharedSecretHex: aliceShared.toString(16),
      totalSteps: steps.length,
    },
  };
}
