export function getRandomBytes(length: number): Uint8Array {
  if (!Number.isInteger(length) || length < 0) {
    throw new Error("Lungimea octeților aleatori trebuie să fie un număr întreg pozitiv.");
  }

  const bytes = new Uint8Array(length);
  const cryptoApi = globalThis.crypto;

  if (!cryptoApi || typeof cryptoApi.getRandomValues !== "function") {
    throw new Error("Generatorul criptografic de numere aleatoare nu este disponibil.");
  }

  cryptoApi.getRandomValues(bytes);
  return bytes;
}
