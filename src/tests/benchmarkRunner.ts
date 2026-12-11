import { benchmarkFunction } from "../core/utils/benchmark";
import { runAes128Block } from "../core/symmetric/aes";
import { runDesBlock } from "../core/symmetric/des";
import { runSha256 } from "../core/hashing/sha256";
import { runHmacSha256 } from "../core/hashing/hmac";
import {
  generateRsaKeyPair,
  runRsaDecrypt,
  runRsaEncrypt,
} from "../core/asymmetric/rsa";
import {
  RFC3526_GROUP14_2048,
  runDiffieHellmanExchange,
} from "../core/asymmetric/diffieHellman";
import { getRandomBytes } from "../core/utils/entropyCollector";

function runBenchmarks(): void {
  const aesBlock = getRandomBytes(16);
  const aesKey = getRandomBytes(16);

  const desBlock = getRandomBytes(8);
  const desKey = getRandomBytes(8);

  const msg1kb = getRandomBytes(1024);
  const hmacKey = getRandomBytes(32);

  const rsaKeys = generateRsaKeyPair(256);
  const rsaMsg = getRandomBytes(16);

  const results = [
    benchmarkFunction(
      "AES-128 Block Encrypt",
      () => runAes128Block(aesBlock, aesKey, "encrypt"),
      {
        iterations: 200,
        payloadBytes: aesBlock.length,
      },
    ),
    benchmarkFunction(
      "DES Block Encrypt",
      () => runDesBlock(desBlock, desKey, "encrypt"),
      {
        iterations: 200,
        payloadBytes: desBlock.length,
      },
    ),
    benchmarkFunction("SHA-256 (1 KB)", () => runSha256(msg1kb), {
      iterations: 200,
      payloadBytes: msg1kb.length,
    }),
    benchmarkFunction(
      "HMAC-SHA256 (1 KB)",
      () => runHmacSha256(msg1kb, hmacKey),
      {
        iterations: 200,
        payloadBytes: msg1kb.length,
      },
    ),
    benchmarkFunction(
      "RSA-256 Encrypt",
      () => runRsaEncrypt(rsaMsg, rsaKeys.publicKey),
      {
        iterations: 50,
        payloadBytes: rsaMsg.length,
      },
    ),
    benchmarkFunction(
      "RSA-256 Decrypt",
      () => runRsaDecrypt(rsaMsg, rsaKeys.privateKey),
      {
        iterations: 50,
        payloadBytes: rsaMsg.length,
      },
    ),
    benchmarkFunction(
      "Diffie-Hellman (Group 14)",
      () =>
        runDiffieHellmanExchange(
          RFC3526_GROUP14_2048,
          undefined,
          undefined,
          128,
        ),
      {
        iterations: 20,
      },
    ),
  ];

  console.table(
    results.map((r) => ({
      Algorithm: r.label,
      Iterations: r.iterations,
      AvgMs: Number(r.avgMs.toFixed(4)),
      OpsPerSec: Math.round(r.opsPerSec),
      ThroughputMBps: r.throughputMBps
        ? Number(r.throughputMBps.toFixed(2))
        : "-",
    })),
  );
}

runBenchmarks();
