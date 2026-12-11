export function pkcs7Pad(data: Uint8Array, blockSize: number): Uint8Array {
  if (blockSize <= 0 || blockSize > 255) {
    throw new Error(`blockSize invalid pentru PKCS#7: ${blockSize}`);
  }
  const padLen = blockSize - (data.length % blockSize);
  const out = new Uint8Array(data.length + padLen);
  out.set(data, 0);
  out.fill(padLen, data.length);
  return out;
}

export function pkcs7Unpad(
  paddedData: Uint8Array,
  blockSize: number,
): Uint8Array {
  if (blockSize <= 0 || blockSize > 255) {
    throw new Error(`blockSize invalid pentru PKCS#7: ${blockSize}`);
  }
  if (paddedData.length === 0 || paddedData.length % blockSize !== 0) {
    throw new Error("Datele cu padding PKCS#7 au lungime invalidă.");
  }

  const padLen = paddedData[paddedData.length - 1];
  if (padLen < 1 || padLen > blockSize) {
    throw new Error("Valoare de padding PKCS#7 invalidă.");
  }

  const startPadIdx = paddedData.length - padLen;
  for (let i = startPadIdx; i < paddedData.length; i++) {
    if (paddedData[i] !== padLen) {
      throw new Error("Octeții de padding PKCS#7 nu sunt consistenți.");
    }
  }

  return paddedData.slice(0, startPadIdx);
}

function xorBlocks(a: Uint8Array, b: Uint8Array): Uint8Array {
  if (a.length !== b.length) {
    throw new Error("Blocurile XOR trebuie să aibă aceeași lungime.");
  }
  const out = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) {
    out[i] = a[i] ^ b[i];
  }
  return out;
}

export type BlockCipherFn = (
  block: Uint8Array,
  key: Uint8Array,
  mode: "encrypt" | "decrypt",
) => Uint8Array;

export function runBlockCipherCbc(
  data: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array,
  blockSize: number,
  cipherBlockFn: BlockCipherFn,
  mode: "encrypt" | "decrypt",
): Uint8Array {
  if (iv.length !== blockSize) {
    throw new Error(`IV-ul trebuie să aibă exact ${blockSize} octeți.`);
  }

  if (mode === "encrypt") {
    const padded = pkcs7Pad(data, blockSize);
    const out = new Uint8Array(padded.length);
    let prev = iv;

    for (let offset = 0; offset < padded.length; offset += blockSize) {
      const plainBlock = padded.subarray(offset, offset + blockSize);
      const xored = xorBlocks(plainBlock, prev);
      const encBlock = cipherBlockFn(xored, key, "encrypt");
      out.set(encBlock, offset);
      prev = encBlock;
    }

    return out;
  }

  if (data.length === 0 || data.length % blockSize !== 0) {
    throw new Error(
      "Criptograma CBC trebuie să fie multiplu nenul de dimensiunea blocului.",
    );
  }

  const decryptedPadded = new Uint8Array(data.length);
  let prev = iv;

  for (let offset = 0; offset < data.length; offset += blockSize) {
    const cipherBlock = data.subarray(offset, offset + blockSize);
    const decBlock = cipherBlockFn(cipherBlock, key, "decrypt");
    const plainBlock = xorBlocks(decBlock, prev);
    decryptedPadded.set(plainBlock, offset);
    prev = cipherBlock;
  }

  return pkcs7Unpad(decryptedPadded, blockSize);
}

export const applyPkcs7Padding = pkcs7Pad;
export const removePkcs7Padding = pkcs7Unpad;

export interface CbcCipherStep {
  stepNumber: number;
  title: string;
  description: string;
  state: unknown;
}

export interface CbcAlgorithmOutput {
  algorithm: "CBC";
  steps: CbcCipherStep[];
  finalOutput: Uint8Array;
  metadata: {
    mode: "encrypt" | "decrypt";
    blockSize: number;
  };
}

export type CbcBlockCipherFn = (
  block: Uint8Array,
  key: Uint8Array,
) => Uint8Array;

function runNamedCbc(
  data: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array,
  blockSize: number,
  cipherBlockFn: CbcBlockCipherFn,
  mode: "encrypt" | "decrypt",
): CbcAlgorithmOutput {
  const wrappedCipher: BlockCipherFn = (block, cipherKey, cipherMode) =>
    cipherBlockFn(block, cipherKey);

  const finalOutput = runBlockCipherCbc(
    data,
    key,
    iv,
    blockSize,
    wrappedCipher,
    mode,
  );

  return {
    algorithm: "CBC",
    steps: [],
    finalOutput,
    metadata: {
      mode,
      blockSize,
    },
  };
}

export function encryptCbc(
  data: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array,
  blockSize: number,
  cipherBlockFn: CbcBlockCipherFn,
): CbcAlgorithmOutput {
  return runNamedCbc(
    data,
    key,
    iv,
    blockSize,
    cipherBlockFn,
    "encrypt",
  );
}

export function decryptCbc(
  data: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array,
  blockSize: number,
  cipherBlockFn: CbcBlockCipherFn,
): CbcAlgorithmOutput {
  return runNamedCbc(
    data,
    key,
    iv,
    blockSize,
    cipherBlockFn,
    "decrypt",
  );
}
