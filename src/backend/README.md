# Backend (Supabase) — cont, progres, scoruri

## Configurare

1. Rulează `supabase/migrations/20261213000000_cont_progres_scoruri.sql` în Supabase Dashboard → SQL Editor.
2. În Authentication → Providers, lasă activ doar **Email** (email + parolă).
3. Completează `.env.local` (vezi `.env.example`) cu URL-ul proiectului și cheia `anon` din Project Settings → API.

## Tabele

- `profiles` — profilul contului (creat automat la înregistrare, `username` opțional).
- `algorithm_progress` — pentru fiecare utilizator × algoritm: `current_step` / `total_steps`, `percentage` (generat), `best_score` (0–100), `completions`.

RLS: fiecare utilizator citește și modifică doar propriile rânduri.

Algoritmi (din document): `caesar`, `vigenere`, `playfair`, `enigma` · `aes-128`, `des` · `sha-256`, `md5`, `hmac` · `rsa`, `diffie-hellman`.

## Utilizare în frontend

```ts
import { getBackend } from "@/backend";

const { auth, progress } = getBackend();

await auth.signUp("ana@example.com", "parola-sigura", "ana");
await auth.signIn("ana@example.com", "parola-sigura");

// din StepController, la fiecare pas (se păstrează pasul cel mai avansat)
await progress.saveStep("aes-128", 7, 12);

// la finalul parcurgerii, cu scorul obținut
await progress.recordScore("aes-128", 85, 12);

const summary = await progress.getModuleSummary(); // procent + scor pe cele 4 module
```
