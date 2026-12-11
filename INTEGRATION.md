# Ghid de Integrare — Nucleu Criptografic (`src/core/`)

Acest document rezumă modulele criptografice implementate în `src/core/` și modul în care pot fi integrate de restul echipei (UI, Backend/API, Teste și Trello).

## 1. Module livrate

- **`src/types/crypto.types.ts`** — Tipurile comune (`AlgorithmResult<TState, TOutput>`, `CryptoStep<TState>`, `DataRepresentation`).
- **`src/core/utils/`** — `bitOperations.ts` (conversii text/hex/binar/state, diferențe pe biți), `entropyCollector.ts` (octeți aleatori securizați) și `benchmark.ts` (măsurare performanță).
- **`src/core/classical/`** — `caesar.ts`, `vigenere.ts`, `playfair.ts`, `enigma.ts`, `frequencyAnalysis.ts`.
- **`src/core/symmetric/`** — `sbox.ts`, `aes.ts` (AES-128 pe bloc de 16 octeți), `des.ts` (DES pe bloc de 8 octeți, 16 runde Feistel).
- **`src/core/hashing/`** — `sha256.ts` (FIPS 180-4) și `hmac.ts` (HMAC-SHA256 RFC 2104 + verificare în timp constant).
- **`src/core/asymmetric/`** — `rsa.ts` (generare chei, criptare/decriptare pe `bigint`) și `diffieHellman.ts` (schimb de chei, inclusiv RFC 3526 Group 14).
- **`src/core/cryptoService.ts` & `src/core/index.ts`** — Fațadă unificată (`cryptoService`) și punct unic de export.
- **`src/tests/`** — `cryptoVectors.test.ts`, `avalancheTest.ts`, `benchmarkRunner.ts` și `cliRunner.ts`.

## 2. Cum folosește UI-ul rezultatele

Fiecare funcție de execuție returnează un obiect de tip `AlgorithmResult`:

- `algorithm` — numele algoritmului.
- `steps` — array de `CryptoStep`, ideal pentru vizualizarea „pas cu pas” (fiecare pas are `stepNumber`, `title`, `description`, `state` specific algoritmului, `representation` cu `text`/`hex`/`binary` și `changedBitIndices` pentru evidențierea biților schimbați).
- `finalOutput` — rezultatul final (`string`, `Uint8Array` sau structura specifică analizei).
- `metadata` — informații suplimentare (lungimi, runde, hex final, număr total de pași).

Exemplu de import în UI sau backend:

```ts
import { cryptoService, bytesToHex } from "./src/core";

const encoder = new TextEncoder();
const { result, outputRepresentation } = cryptoService.hashing.sha256(
  encoder.encode("abc"),
);

console.log("Pași:", result.steps.length);
console.log("Hex final:", outputRepresentation.hex);
console.log("Bytes finali:", bytesToHex(result.finalOutput));
```
