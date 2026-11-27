-- Acorn schema: per-user memories with pgvector semantic search. Row Level Security isolates every user's data.
create extension if not exists vector;

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  description text not null default '',
  content text not null default '',           -- original or extracted text
  source text not null check (source in ('Instagram','LinkedIn','WhatsApp','Web','PDF','Screenshot','YouTube','Note')),
  type text not null check (type in ('link','note','text','image','pdf','video','article')),
  url text,
  storage_path text,                           -- private bucket "memory-files"
  tags text[] not null default '{}',
  topics text[] not null default '{}',
  companies text[] not null default '{}',
  deadline timestamptz,
  points text[] not null default '{}',
  requirements text[],
  status text not null default 'saved' check (status in ('saved','applied')),
  embedding vector(1024),                      -- fill with your embedding model's dimension
  fts tsvector generated always as (to_tsvector('simple', coalesce(title,'')||' '||coalesce(content,''))) stored,
  saved_at timestamptz not null default now()
);
create index memories_user_idx on public.memories(user_id, saved_at desc);
create index memories_fts_idx on public.memories using gin(fts);
create index memories_embedding_idx on public.memories using hnsw (embedding vector_cosine_ops);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  memory_id uuid references public.memories(id) on delete cascade,
  title text not null,
  due timestamptz not null,
  done boolean not null default false,
  auto boolean not null default false
);
create index reminders_user_idx on public.reminders(user_id, due);

create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  lang text not null default 'en-IN', speak boolean not null default true, rate real not null default 1, auto_listen boolean not null default false
);

alter table public.memories enable row level security;
alter table public.reminders enable row level security;
alter table public.user_settings enable row level security;
create policy "own memories" on public.memories for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own reminders" on public.reminders for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own settings" on public.user_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Semantic search, scoped to the caller by RLS (security invoker)
create or replace function public.match_memories(query_embedding vector(1024), match_count int default 8)
returns setof public.memories language sql stable security invoker as $$
  select * from public.memories where embedding is not null order by embedding <=> query_embedding limit match_count;
$$;

-- Private file storage
insert into storage.buckets (id, name, public) values ('memory-files', 'memory-files', false) on conflict do nothing;
create policy "own files read" on storage.objects for select using (bucket_id = 'memory-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files write" on storage.objects for insert with check (bucket_id = 'memory-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files delete" on storage.objects for delete using (bucket_id = 'memory-files' and (storage.foldername(name))[1] = auth.uid()::text);
