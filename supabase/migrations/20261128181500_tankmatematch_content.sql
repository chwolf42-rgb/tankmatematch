-- Published Tank Mate Match content.
-- Everything in this file stays inside schema tankmatematch.
-- It does not change the public schema, extensions, roles, auth, or project settings.
-- Additive and idempotent: no DROP. Safe to run more than once.
-- Apply in the Supabase SQL editor, then add tankmatematch to the Data API exposed schemas
-- so a build can read it. Until that is done, the site keeps using the TypeScript files.

create schema if not exists tankmatematch;

create table if not exists tankmatematch.species (
  slug text primary key,
  scientific_name text not null,
  family text not null,
  kind text not null,
  position integer not null,
  record jsonb not null,
  constraint species_slug_len check (char_length(slug) between 1 and 120),
  constraint species_kind_known check (
    kind in ('fish', 'shrimp', 'snail', 'crayfish', 'crab', 'other-invertebrate')
  )
);

create index if not exists species_position_idx on tankmatematch.species (position);
create index if not exists species_scientific_name_idx on tankmatematch.species (scientific_name);
create index if not exists species_family_idx on tankmatematch.species (family);
create index if not exists species_kind_idx on tankmatematch.species (kind);

create table if not exists tankmatematch.compatibility_rules (
  species_slug text not null references tankmatematch.species (slug),
  other_slug text not null,
  rule_kind text not null,
  verdict text,
  summary text,
  detail text,
  note text,
  primary key (species_slug, other_slug, rule_kind),
  constraint compatibility_rule_kind check (rule_kind in ('incompatible', 'caution', 'endorsed')),
  constraint compatibility_verdict_known check (
    verdict is null or verdict in ('caution', 'incompatible')
  )
);

create index if not exists compatibility_rules_other_idx on tankmatematch.compatibility_rules (other_slug);
create index if not exists compatibility_rules_kind_idx on tankmatematch.compatibility_rules (rule_kind);

create table if not exists tankmatematch.pairing_pages (
  slug text primary key,
  species_a text not null references tankmatematch.species (slug),
  species_b text not null references tankmatematch.species (slug),
  position integer not null,
  record jsonb not null,
  constraint pairing_pages_slug_len check (char_length(slug) between 1 and 160)
);

create index if not exists pairing_pages_position_idx on tankmatematch.pairing_pages (position);
create index if not exists pairing_pages_species_a_idx on tankmatematch.pairing_pages (species_a);
create index if not exists pairing_pages_species_b_idx on tankmatematch.pairing_pages (species_b);

create table if not exists tankmatematch.species_needs (
  slug text primary key references tankmatematch.species (slug),
  position integer not null,
  record jsonb not null
);

create index if not exists species_needs_position_idx on tankmatematch.species_needs (position);

alter table tankmatematch.species enable row level security;
alter table tankmatematch.compatibility_rules enable row level security;
alter table tankmatematch.pairing_pages enable row level security;
alter table tankmatematch.species_needs enable row level security;

-- Create the read policy only when it is missing. No DROP POLICY.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'tankmatematch' and tablename = 'species' and policyname = 'species_select_public'
  ) then
    create policy species_select_public on tankmatematch.species
      for select to anon, authenticated using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'tankmatematch' and tablename = 'compatibility_rules' and policyname = 'compatibility_rules_select_public'
  ) then
    create policy compatibility_rules_select_public on tankmatematch.compatibility_rules
      for select to anon, authenticated using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'tankmatematch' and tablename = 'pairing_pages' and policyname = 'pairing_pages_select_public'
  ) then
    create policy pairing_pages_select_public on tankmatematch.pairing_pages
      for select to anon, authenticated using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'tankmatematch' and tablename = 'species_needs' and policyname = 'species_needs_select_public'
  ) then
    create policy species_needs_select_public on tankmatematch.species_needs
      for select to anon, authenticated using (true);
  end if;
end $$;

grant usage on schema tankmatematch to anon, authenticated;
grant select on table tankmatematch.species to anon, authenticated;
grant select on table tankmatematch.compatibility_rules to anon, authenticated;
grant select on table tankmatematch.pairing_pages to anon, authenticated;
grant select on table tankmatematch.species_needs to anon, authenticated;

comment on schema tankmatematch is
  'Published species, compatibility rules, pairing pages, and care notes. Anon and authenticated may select. Writes stay off.';
