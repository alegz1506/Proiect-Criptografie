import {
  runCaesar,
  runVigenere,
  runPlayfair,
  runEnigma,
  analyzeLetterFrequency,
  runAes128Block,
  runDesBlock,
  runSha256,
  runHmacSha256,
  generateRsaKeyPair,
  runRsaEncrypt,
  runRsaDecrypt,
  RFC3526_GROUP14_2048,
  runDiffieHellmanExchange,
  bytesToHex,
  bytesToText,
} from '../core';

const cliProcess = (
  globalThis as typeof globalThis & {
    process?: {
      argv: string[];
      exitCode?: number;
    };
  }
).process;

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length === 0 || clean.length % 2 !== 0) {
    throw new Error(`String hex invalid: "${hex}"`);
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function printUsage(): void {
  console.log(`
Utilizare:
  npx tsx src/tests/cliRunner.ts <algoritm> [argumente...]

Exemple:
  npx tsx src/tests/cliRunner.ts caesar "SALUT LUME" 3 encrypt
  npx tsx src/tests/cliRunner.ts vigenere "ATAC IN ZORI" CHEIE encrypt
  npx tsx src/tests/cliRunner.ts playfair "HELLOWORLD" MONARCHY encrypt
  npx tsx src/tests/cliRunner.ts enigma "HELLO" AAB
  npx tsx src/tests/cliRunner.ts freq "TO BE OR NOT TO BE THAT IS THE QUESTION"
  npx tsx src/tests/cliRunner.ts aes 00112233445566778899aabbccddeeff 000102030405060708090a0b0c0d0e0f encrypt
  npx tsx src/tests/cliRunner.ts des 0123456789abcdef 133457799bbcdff1 encrypt
  npx tsx src/tests/cliRunner.ts sha256 "abc"
  npx tsx src/tests/cliRunner.ts hmac "message-payload" "secret-key"
  npx tsx src/tests/cliRunner.ts rsa "SALUT" 256
  npx tsx src/tests/cliRunner.ts dh
`);
}

function main(): void {
  const [, , algo, ...args] = cliProcess?.argv ?? [];
  const encoder = new TextEncoder();

  if (!algo) {
    printUsage();
    return;
  }

  switch (algo.toLowerCase()) {
    case 'caesar': {
      const text = args[0] ?? 'HELLO WORLD';
      const shift = Number(args[1] ?? 3);
      const mode = (args[2] as 'encrypt' | 'decrypt') ?? 'encrypt';
      const res = runCaesar(text, shift, mode);
      console.log(res);
      break;
    }

    case 'vigenere': {
      const text = args[0] ?? 'ATTACK AT DAWN';
      const key = args[1] ?? 'KEY';
      const mode = (args[2] as 'encrypt' | 'decrypt') ?? 'encrypt';
      const res = runVigenere(text, key, mode);
      console.log(res);
      break;
    }

    case 'playfair': {
      const text = args[0] ?? 'INSTRUMENTS';
      const key = args[1] ?? 'MONARCHY';
      const mode = (args[2] as 'encrypt' | 'decrypt') ?? 'encrypt';
      const res = runPlayfair(text, key, mode);
      console.log(res);
      break;
    }

    case 'enigma': {
      const text = args[0] ?? 'HELLO';
      const positionLetters = (args[1] ?? 'AAA').toUpperCase();
      const positions: [number, number, number] = [
        positionLetters.charCodeAt(0) - 65,
        positionLetters.charCodeAt(1) - 65,
        positionLetters.charCodeAt(2) - 65,
      ];
      const res = runEnigma(text, { positions });
      console.log(res);
      break;
    }

    case 'freq': {
      const text = args[0] ?? 'TO BE OR NOT TO BE THAT IS THE QUESTION';
      const res = analyzeLetterFrequency(text);
      console.log(res);
      break;
    }

    case 'aes': {
      const block = hexToBytes(args[0] ?? '00112233445566778899aabbccddeeff');
      const key = hexToBytes(args[1] ?? '000102030405060708090a0b0c0d0e0f');
      const mode = (args[2] as 'encrypt' | 'decrypt') ?? 'encrypt';
      const res = runAes128Block(block, key, mode);
      console.log({
        algorithm: res.algorithm,
        totalSteps: res.steps.length,
        finalHex: bytesToHex(res.finalOutput),
        metadata: res.metadata,
      });
      break;
    }

    case 'des': {
      const block = hexToBytes(args[0] ?? '0123456789abcdef');
      const key = hexToBytes(args[1] ?? '133457799bbcdff1');
      const mode = (args[2] as 'encrypt' | 'decrypt') ?? 'encrypt';
      const res = runDesBlock(block, key, mode);
      console.log({
        algorithm: res.algorithm,
        totalSteps: res.steps.length,
        finalHex: bytesToHex(res.finalOutput),
        metadata: res.metadata,
      });
      break;
    }

    case 'sha256': {
      const msg = encoder.encode(args[0] ?? 'abc');
      const res = runSha256(msg);
      console.log({
        algorithm: res.algorithm,
        totalSteps: res.steps.length,
        digestHex: bytesToHex(res.finalOutput),
        metadata: res.metadata,
      });
      break;
    }

    case 'hmac': {
      const msg = encoder.encode(args[0] ?? 'message-payload');
      const key = encoder.encode(args[1] ?? 'secret-key');
      const res = runHmacSha256(msg, key);
      console.log({
        algorithm: res.algorithm,
        totalSteps: res.steps.length,
        hmacHex: bytesToHex(res.finalOutput),
        metadata: res.metadata,
      });
      break;
    }

    case 'rsa': {
      const msg = encoder.encode(args[0] ?? 'HELLO');
      const bits = Number(args[1] ?? 256);
      const keys = generateRsaKeyPair(bits);
      const enc = runRsaEncrypt(msg, keys.publicKey);
      const dec = runRsaDecrypt(enc.finalOutput, keys.privateKey);
      console.log({
        modulusBits: bits,
        cipherHex: bytesToHex(enc.finalOutput),
        decryptedText: bytesToText(dec.finalOutput),
      });
      break;
    }

    case 'dh': {
      const res = runDiffieHellmanExchange(RFC3526_GROUP14_2048, undefined, undefined, 128);
      console.log({
        algorithm: res.algorithm,
        totalSteps: res.steps.length,
        sharedSecretHex: bytesToHex(res.finalOutput),
        metadata: res.metadata,
      });
      break;
    }

    default:
      console.error(`Algoritm necunoscut: "${algo}"`);
      printUsage();
      if (cliProcess) {
        cliProcess.exitCode = 1;
      }
  }
}

main();