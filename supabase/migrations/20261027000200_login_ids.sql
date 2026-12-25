alter table public.profiles
  add column if not exists login_id text;

alter table public.profiles
  drop constraint if exists profiles_login_id_format_check;
alter table public.profiles
  add constraint profiles_login_id_format_check
  check (login_id is null or login_id ~ '^[a-z0-9][a-z0-9_-]{2,31}$');

create unique index if not exists profiles_login_id_lower_unique_idx
  on public.profiles (lower(login_id))
  where login_id is not null;