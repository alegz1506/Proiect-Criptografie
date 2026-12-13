-- =====================================================================
-- Backend (Supabase): cont, progres, scoruri
-- Rulare: Supabase Dashboard -> SQL Editor (sau `supabase db push`).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Cont: profil asociat fiecărui utilizator din auth.users
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text unique check (username is null or char_length(username) between 3 and 32),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Profilul se creează automat la înregistrare (email + parolă).
-- `username` poate fi trimis în options.data la signUp.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, nullif(new.raw_user_meta_data ->> 'username', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 2. Progres + scor per algoritm
--    Algoritmii și modulele sunt cei din documentul de proiect (secțiunea 2).
-- ---------------------------------------------------------------------
create table if not exists public.algorithm_progress (
  user_id       uuid not null references public.profiles (id) on delete cascade,
  module        text not null check (module in ('classical', 'symmetric', 'hashing', 'asymmetric')),
  algorithm     text not null check (algorithm in (
                  'caesar', 'vigenere', 'playfair', 'enigma',      -- classical
                  'aes-128', 'des',                                -- symmetric
                  'sha-256', 'md5', 'hmac',                        -- hashing
                  'rsa', 'diffie-hellman'                          -- asymmetric
                )),
  current_step  integer not null default 0 check (current_step >= 0),
  total_steps   integer not null check (total_steps > 0),
  percentage    numeric(5, 2) generated always as
                  (round(current_step::numeric * 100 / total_steps, 2)) stored,
  best_score    integer not null default 0 check (best_score between 0 and 100),
  completions   integer not null default 0 check (completions >= 0),
  updated_at    timestamptz not null default now(),
  primary key (user_id, algorithm),
  check (current_step <= total_steps),
  -- fiecare algoritm aparține unui singur modul
  check (
    (module = 'classical'  and algorithm in ('caesar', 'vigenere', 'playfair', 'enigma')) or
    (module = 'symmetric'  and algorithm in ('aes-128', 'des')) or
    (module = 'hashing'    and algorithm in ('sha-256', 'md5', 'hmac')) or
    (module = 'asymmetric' and algorithm in ('rsa', 'diffie-hellman'))
  )
);

-- ---------------------------------------------------------------------
-- 3. updated_at automat
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists algorithm_progress_updated_at on public.algorithm_progress;
create trigger algorithm_progress_updated_at
  before update on public.algorithm_progress
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 4. Row Level Security: fiecare utilizator vede/modifică doar datele lui
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.algorithm_progress enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "progress_select_own" on public.algorithm_progress;
create policy "progress_select_own" on public.algorithm_progress
  for select using (auth.uid() = user_id);

drop policy if exists "progress_insert_own" on public.algorithm_progress;
create policy "progress_insert_own" on public.algorithm_progress
  for insert with check (auth.uid() = user_id);

drop policy if exists "progress_update_own" on public.algorithm_progress;
create policy "progress_update_own" on public.algorithm_progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "progress_delete_own" on public.algorithm_progress;
create policy "progress_delete_own" on public.algorithm_progress
  for delete using (auth.uid() = user_id);
