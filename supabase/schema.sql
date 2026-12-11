create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  room_name text not null unique,
  title text not null,
  host_name text not null,
  scheduled_at timestamptz,
  status text not null default 'created',
  max_participants integer not null default 500,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  identity text not null,
  display_name text not null,
  role text not null default 'participant',
  joined_at timestamptz not null default now(),
  meeting_id uuid not null references public.meetings(id) on delete cascade
);
create index if not exists participants_meeting_id_idx on public.participants(meeting_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender text not null,
  body text not null,
  created_at timestamptz not null default now(),
  meeting_id uuid not null references public.meetings(id) on delete cascade
);

create table if not exists public.recordings (
  id uuid primary key default gen_random_uuid(),
  egress_id text not null unique,
  status text not null default 'recording',
  file_url text,
  started_at timestamptz not null default now(),
  stopped_at timestamptz,
  meeting_id uuid not null references public.meetings(id) on delete cascade
);

create table if not exists public.breakout_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  room_name text not null unique,
  meeting_id uuid not null references public.meetings(id) on delete cascade
);

alter table public.meetings enable row level security;
alter table public.participants enable row level security;
alter table public.messages enable row level security;
alter table public.recordings enable row level security;
alter table public.breakout_rooms enable row level security;

grant usage on schema public to service_role;
grant all on public.meetings, public.participants, public.messages, public.recordings, public.breakout_rooms to service_role;
