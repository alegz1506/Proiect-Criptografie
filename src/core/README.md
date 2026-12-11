# Nucleu Criptografic (`src/core/`)

Acest modul conține implementările criptografice, utilitarele pe biți/entropie și structurile de pași intermediari (`CryptoStep<TState>`) folosite în aplicație.

## Structura modulelor

- `src/types/crypto.types.ts` — Tipurile comune (`AlgorithmResult`, `CryptoStep`, `DataRepresentation`).
- `src/core/utils/` — Operații pe biți (`bitOperations.ts`), colectare entropie (`entropyCollector.ts`) și măsurare performanță (`benchmark.ts`).
- `src/core/classical/` — `caesar.ts`, `vigenere.ts`, `playfair.ts`, `enigma.ts`, `frequencyAnalysis.ts`.
- `src/core/symmetric/` — `sbox.ts`, `aes.ts` (AES-128), `des.ts` (DES cu 16 runde Feistel).
- `src/core/hashing/` — `sha256.ts` (FIPS 180-4), `hmac.ts` (HMAC-SHA256, RFC 2104).
- `src/core/asymmetric/` — `rsa.ts`, `diffieHellman.ts`.
- `src/core/index.ts` — Punct unic de export pentru întreg nucleul.

## Exemplu de utilizare

```ts
import {
  runAes128Block,
  runSha256,
  runHmacSha256,
  generateRsaKeyPair,
  runRsaEncrypt,
  runRsaDecrypt,
  bytesToHex,
} from "./index";

const encoder = new TextEncoder();
const digest = runSha256(encoder.encode("abc"));
console.log("SHA-256:", bytesToHex(digest.finalOutput));
```
