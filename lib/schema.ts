/** Safe to run again and again: it never drops or overwrites Maya's saved work. */
export const SCHEMA = `
create table if not exists listings (
  id text primary key,
  address text not null,
  city text not null,
  state text not null,
  zip text not null,
  property_type text not null,
  beds double precision,
  baths double precision,
  sqft double precision,
  year_built integer,
  list_price double precision,
  arv double precision,
  repairs double precision,
  rent double precision,
  days_listed integer,
  status text not null,
  source text not null
);

create table if not exists workspaces (
  id uuid primary key,
  assumptions jsonb,
  created_at timestamptz not null default now()
);

create table if not exists decisions (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  listing_id text not null references listings(id) on delete cascade,
  verdict text not null check (verdict in ('keep', 'pass')),
  strategy text not null check (strategy in ('flip', 'rent')),
  decided_at timestamptz not null default now(),
  primary key (workspace_id, listing_id)
);

create table if not exists critiques (
  listing_id text not null references listings(id) on delete cascade,
  strategy text not null check (strategy in ('flip', 'rent')),
  facts_key text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (listing_id, strategy, facts_key)
);
`;
