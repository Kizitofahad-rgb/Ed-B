-- ============================================================================
-- Ed-Bridge Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Paste and run this entire script in: Supabase Dashboard → SQL Editor → Run
-- ============================================================================

-- 1. Admins table & helper (bootstrap admin: kizitofahad665@gmail.com)
create table if not exists public.admins (
  uid uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and (
      exists (select 1 from public.admins a where a.uid = auth.uid())
      or exists (
        select 1
        from auth.users u
        where u.id = auth.uid()
          and u.email_confirmed_at is not null
          and lower(coalesce(u.email, '')) = 'kizitofahad665@gmail.com'
      )
    );
$$;

drop policy if exists "admins_read_self_or_admin" on public.admins;
create policy "admins_read_self_or_admin"
  on public.admins for select
  using (auth.uid() = uid or public.is_admin());

-- 2. Public campus profiles (non-PII directory)
create table if not exists public.profiles (
  uid uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) <= 80),
  username text not null default '' check (char_length(username) <= 32),
  alias_label text not null check (char_length(alias_label) <= 120),
  role text not null default 'student'
    check (role in ('student', 'supporter', 'mentor', 'alumni', 'organization')),
  university_id text not null default '' check (char_length(university_id) <= 64),
  university_name text not null default '' check (char_length(university_name) <= 120),
  college text not null default '' check (char_length(college) <= 120),
  education_level text not null default '' check (char_length(education_level) <= 48),
  course text not null default '' check (char_length(course) <= 120),
  course_normalized text not null default '' check (char_length(course_normalized) <= 80),
  study_field text not null default '' check (char_length(study_field) <= 64),
  year text not null default '' check (char_length(year) <= 40),
  headline text not null default '' check (char_length(headline) <= 160),
  bio text not null default '' check (char_length(bio) <= 240),
  circles text[] not null default '{}',
  profile_completed boolean not null default false,
  verified_supporter_tick boolean not null default false,
  total_donated_ugx integer not null default 0 check (total_donated_ugx >= 0),
  repost_count integer not null default 0 check (repost_count >= 0),
  photo_url text check (photo_url is null or char_length(photo_url) <= 512),
  avatar_data_url text check (
    avatar_data_url is null
    or avatar_data_url = ''
    or (
      char_length(avatar_data_url) <= 90000
      and avatar_data_url ~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_public_read" on public.profiles;
create policy "profiles_public_read"
  on public.profiles for select
  using (true);

drop policy if exists "profiles_owner_insert" on public.profiles;
create policy "profiles_owner_insert"
  on public.profiles for insert
  with check (
    auth.uid() = uid
    and verified_supporter_tick = false
    and total_donated_ugx = 0
    and repost_count = 0
  );

drop policy if exists "profiles_owner_update" on public.profiles;
create policy "profiles_owner_update"
  on public.profiles for update
  using (auth.uid() = uid)
  with check (auth.uid() = uid);

create or replace function public.protect_profile_counters()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('app.allow_profile_counter_update', true) is distinct from 'on' then
    new.verified_supporter_tick := old.verified_supporter_tick;
    new.total_donated_ugx := old.total_donated_ugx;
    new.repost_count := old.repost_count;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_counters on public.profiles;
create trigger trg_protect_profile_counters
  before update on public.profiles
  for each row execute function public.protect_profile_counters();

revoke execute on function public.protect_profile_counters() from public, anon, authenticated;

-- 3. Strictly private user PII & consent record
create table if not exists public.user_private_info (
  uid uuid primary key references auth.users (id) on delete cascade,
  email text not null default '' check (char_length(email) <= 180),
  default_disclosure text not null default 'shielded-alias'
    check (default_disclosure in ('shielded-alias', 'circle-trusted', 'opt-in-public', 'public')),
  consent_accepted_at text not null default '',
  non_guarantee_acknowledged boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.user_private_info enable row level security;

drop policy if exists "private_info_owner_or_admin_select" on public.user_private_info;
create policy "private_info_owner_or_admin_select"
  on public.user_private_info for select
  using (auth.uid() = uid or public.is_admin());

drop policy if exists "private_info_owner_upsert" on public.user_private_info;
create policy "private_info_owner_upsert"
  on public.user_private_info for insert
  with check (auth.uid() = uid);

drop policy if exists "private_info_owner_update" on public.user_private_info;
create policy "private_info_owner_update"
  on public.user_private_info for update
  using (auth.uid() = uid)
  with check (auth.uid() = uid);

-- 4. Private per-user saved/joined lists
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  joined_communities text[] not null default '{}',
  saved_opportunities text[] not null default '{}',
  applied_opportunities text[] not null default '{}',
  mentorships text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

drop policy if exists "user_state_owner_all" on public.user_state;
create policy "user_state_owner_all"
  on public.user_state for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Meta / seed sentinel
create table if not exists public.meta (
  key text primary key,
  seeded boolean not null default false,
  seeded_by uuid references auth.users (id) on delete set null,
  seeded_at timestamptz not null default now()
);

alter table public.meta enable row level security;

drop policy if exists "meta_public_read" on public.meta;
create policy "meta_public_read"
  on public.meta for select
  using (true);

drop policy if exists "meta_admin_write" on public.meta;
create policy "meta_admin_write"
  on public.meta for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Support & Tuition Appeals
create table if not exists public.support_requests (
  id text primary key check (char_length(id) <= 120),
  owner_id uuid not null references auth.users (id) on delete cascade,
  person_id text not null check (char_length(person_id) <= 128),
  alias_label text not null check (char_length(alias_label) <= 120),
  title text not null check (char_length(title) <= 140),
  category text not null default 'Tuition',
  need text not null default '' check (char_length(need) <= 800),
  why text not null default '' check (char_length(why) <= 1200),
  year_of_study text check (year_of_study is null or char_length(year_of_study) <= 32),
  disclosure_level text not null default 'shielded-alias',
  audience_scope text not null default 'full-network',
  disbursement_mode text not null default 'direct-bursar',
  payout_recipient text not null default 'institution',
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected', 'draft', 'needs_info')),
  funding_status text not null default 'open',
  goal_ugx integer not null default 0 check (goal_ugx >= 0 and goal_ugx <= 50000000),
  raised_ugx integer not null default 0 check (raised_ugx >= 0),
  supporters integer not null default 0 check (supporters >= 0),
  deadline_days integer not null default 14 check (deadline_days >= 1 and deadline_days <= 365),
  boost_count integer not null default 0 check (boost_count >= 0),
  repost_count integer not null default 0 check (repost_count >= 0),
  prn_provided boolean not null default false,
  support_types text[] not null default '{financial}',
  verification_gate jsonb not null default '{"enrolmentVerified":false,"needDocumented":false,"recipientDetailsVerified":false}'::jsonb,
  consent_record jsonb,
  display_photo_url text check (display_photo_url is null or char_length(display_photo_url) <= 512),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_requests_status_updated
  on public.support_requests (status, updated_at desc);
create index if not exists idx_support_requests_owner
  on public.support_requests (owner_id);

alter table public.support_requests enable row level security;

drop policy if exists "support_requests_read_verified_owner_or_admin" on public.support_requests;
create policy "support_requests_read_verified_owner_or_admin"
  on public.support_requests for select
  using (status = 'verified' or auth.uid() = owner_id or public.is_admin());

drop policy if exists "support_requests_owner_insert_pending" on public.support_requests;
create policy "support_requests_owner_insert_pending"
  on public.support_requests for insert
  with check (
    auth.uid() = owner_id
    and (status = 'pending' or public.is_admin())
  );

drop policy if exists "support_requests_admin_update" on public.support_requests;
create policy "support_requests_admin_update"
  on public.support_requests for update
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Strictly restricted evidence metadata (owner & admin only; never raw ID/slip images)
create table if not exists public.support_request_evidence (
  request_id text primary key references public.support_requests (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  real_name text not null default '' check (char_length(real_name) <= 120),
  student_number text not null default '' check (char_length(student_number) <= 40),
  portal_prn text not null default '' check (char_length(portal_prn) <= 40),
  evidence_note text not null default '' check (char_length(evidence_note) <= 500),
  file_label text not null default '' check (char_length(file_label) <= 120),
  verification_code text not null default '',
  submitted_at timestamptz not null default now()
);

alter table public.support_request_evidence enable row level security;

drop policy if exists "evidence_owner_or_admin_select" on public.support_request_evidence;
create policy "evidence_owner_or_admin_select"
  on public.support_request_evidence for select
  using (auth.uid() = owner_id or public.is_admin());

drop policy if exists "evidence_owner_insert" on public.support_request_evidence;
create policy "evidence_owner_insert"
  on public.support_request_evidence for insert
  with check (auth.uid() = owner_id);

-- 8. Updates & comments
create table if not exists public.request_updates (
  id text primary key check (char_length(id) <= 120),
  request_id text not null references public.support_requests (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  author_label text not null check (char_length(author_label) <= 100),
  author_verified_tick boolean not null default false,
  milestone_tag text not null default 'Update' check (char_length(milestone_tag) <= 48),
  message text not null check (char_length(message) <= 600),
  is_gratitude boolean not null default false,
  is_comment boolean not null default false,
  date_label text not null default '' check (char_length(date_label) <= 40),
  created_at timestamptz not null default now()
);

create index if not exists idx_request_updates_req
  on public.request_updates (request_id, created_at desc);

alter table public.request_updates enable row level security;

drop policy if exists "request_updates_read" on public.request_updates;
create policy "request_updates_read"
  on public.request_updates for select
  using (
    exists (
      select 1 from public.support_requests r
      where r.id = request_id
        and (r.status = 'verified' or r.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "request_updates_auth_insert" on public.request_updates;
create policy "request_updates_auth_insert"
  on public.request_updates for insert
  with check (auth.uid() = author_id);

-- 9. Sandboxed / demo gift ledger (writes go through record_demo_gift RPC)
-- Publicly readable ledger fields only; private receipt metadata lives in request_gift_receipts.
create table if not exists public.request_gifts (
  id text primary key check (char_length(id) <= 120),
  request_id text not null references public.support_requests (id) on delete cascade,
  donor_id uuid not null references auth.users (id) on delete cascade,
  simulated boolean not null default true check (simulated = true),
  donor_name text not null default 'Supporter' check (char_length(donor_name) <= 100),
  donor_verified_tick boolean not null default false,
  channel text not null default 'MTN MoMo',
  amount integer not null check (amount >= 500 and amount <= 50000000),
  platform_tip_ugx integer not null default 0 check (platform_tip_ugx >= 0 and platform_tip_ugx <= 500000),
  reference text not null check (char_length(reference) <= 64),
  visibility text not null default 'recognized',
  time_label text not null default '' check (char_length(time_label) <= 40),
  encouragement_note text check (encouragement_note is null or char_length(encouragement_note) <= 400),
  created_at timestamptz not null default now()
);

create index if not exists idx_request_gifts_req
  on public.request_gifts (request_id, created_at desc);

alter table public.request_gifts enable row level security;

drop policy if exists "request_gifts_read" on public.request_gifts;
create policy "request_gifts_read"
  on public.request_gifts for select
  using (
    exists (
      select 1 from public.support_requests r
      where r.id = request_id
        and (r.status = 'verified' or r.owner_id = auth.uid() or public.is_admin())
    )
  );

-- 9b. Strictly restricted gift receipt metadata (donor, appeal owner, and admin only)
create table if not exists public.request_gift_receipts (
  gift_id text primary key references public.request_gifts (id) on delete cascade,
  request_id text not null references public.support_requests (id) on delete cascade,
  donor_id uuid not null references auth.users (id) on delete cascade,
  prn text check (prn is null or char_length(prn) <= 32),
  masked_phone text check (masked_phone is null or char_length(masked_phone) <= 32),
  otp_receipt text check (otp_receipt is null or char_length(otp_receipt) <= 16),
  created_at timestamptz not null default now()
);

create index if not exists idx_request_gift_receipts_request
  on public.request_gift_receipts (request_id, created_at desc);

create index if not exists idx_request_gift_receipts_donor
  on public.request_gift_receipts (donor_id);

alter table public.request_gift_receipts enable row level security;

revoke insert, update, delete on table public.request_gift_receipts from public, anon, authenticated;
revoke select on table public.request_gift_receipts from public, anon;
grant select on table public.request_gift_receipts to authenticated;

drop policy if exists "request_gift_receipts_private_read" on public.request_gift_receipts;
create policy "request_gift_receipts_private_read"
  on public.request_gift_receipts for select
  using (
    auth.uid() = donor_id
    or public.is_admin()
    or exists (
      select 1
      from public.support_requests r
      where r.id = request_id
        and r.owner_id = auth.uid()
    )
  );

-- 10. Per-user reactions (boost / repost)
create table if not exists public.request_reactions (
  request_id text not null references public.support_requests (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  boosted boolean not null default false,
  reposted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

alter table public.request_reactions enable row level security;

drop policy if exists "request_reactions_owner_all" on public.request_reactions;
create policy "request_reactions_owner_all"
  on public.request_reactions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 11. Opportunities & student businesses
create table if not exists public.opportunities (
  id text primary key check (char_length(id) <= 120),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 140),
  org text not null check (char_length(org) <= 120),
  kind text not null default 'Scholarship',
  location text not null default 'Makerere Campus' check (char_length(location) <= 120),
  compensation text not null default '' check (char_length(compensation) <= 120),
  closes_in_days integer not null default 30 check (closes_in_days >= 0 and closes_in_days <= 365),
  deadline_date text check (deadline_date is null or char_length(deadline_date) <= 24),
  summary text not null default '' check (char_length(summary) <= 1000),
  match_reason text not null default '' check (char_length(match_reason) <= 300),
  communities text[] not null default '{}',
  funding_partner text check (funding_partner is null or char_length(funding_partner) <= 120),
  business_category text check (business_category is null or char_length(business_category) <= 64),
  founder_label text check (founder_label is null or char_length(founder_label) <= 100),
  patrons_count integer not null default 0 check (patrons_count >= 0),
  boosted_count integer not null default 0 check (boosted_count >= 0),
  hiring_students boolean not null default false,
  hiring_note text check (hiring_note is null or char_length(hiring_note) <= 240),
  products_or_services text[] default '{}',
  image_url text check (image_url is null or char_length(image_url) <= 512),
  eligibility_criteria text[] default '{}',
  application_steps text[] default '{}',
  fair_access_notice text check (fair_access_notice is null or char_length(fair_access_notice) <= 400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.opportunities enable row level security;

drop policy if exists "opportunities_public_read" on public.opportunities;
create policy "opportunities_public_read"
  on public.opportunities for select
  using (true);

drop policy if exists "opportunities_owner_insert" on public.opportunities;
create policy "opportunities_owner_insert"
  on public.opportunities for insert
  with check (auth.uid() = owner_id);

-- 12. Peer connection invitations
create table if not exists public.connections (
  id text primary key check (char_length(id) <= 260),
  owner_id uuid not null references auth.users (id) on delete cascade,
  target_id text not null check (char_length(target_id) <= 128),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_connections_owner on public.connections (owner_id);
create index if not exists idx_connections_target on public.connections (target_id);

alter table public.connections enable row level security;

drop policy if exists "connections_participant_select" on public.connections;
create policy "connections_participant_select"
  on public.connections for select
  using (
    auth.uid() = owner_id
    or target_id = auth.uid()::text
    or public.is_admin()
  );

drop policy if exists "connections_owner_insert" on public.connections;
create policy "connections_owner_insert"
  on public.connections for insert
  with check (
    auth.uid() = owner_id
    and target_id <> auth.uid()::text
    and status = 'pending'
  );

drop policy if exists "connections_recipient_respond" on public.connections;
create policy "connections_recipient_respond"
  on public.connections for update
  using (target_id = auth.uid()::text or public.is_admin())
  with check (status in ('accepted', 'declined'));

drop policy if exists "connections_participant_delete" on public.connections;
create policy "connections_participant_delete"
  on public.connections for delete
  using (
    auth.uid() = owner_id
    or target_id = auth.uid()::text
    or public.is_admin()
  );

-- 13. Recipient-scoped notifications
create table if not exists public.notifications (
  id text primary key check (char_length(id) <= 120),
  recipient_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 140),
  body text not null check (char_length(body) <= 600),
  at_label text not null default '' check (char_length(at_label) <= 40),
  read boolean not null default false,
  tone text not null default 'impact',
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient
  on public.notifications (recipient_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "notifications_owner_all" on public.notifications;
create policy "notifications_owner_all"
  on public.notifications for select
  using (auth.uid() = recipient_id);

drop policy if exists "notifications_owner_update" on public.notifications;
create policy "notifications_owner_update"
  on public.notifications for update
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

-- 14. Safety / abuse reports
create table if not exists public.abuse_reports (
  id text primary key check (char_length(id) <= 120),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  target_id text not null check (char_length(target_id) <= 128),
  target_kind text not null check (target_kind in ('request', 'opportunity', 'comment', 'user')),
  reason text not null check (char_length(reason) <= 600),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.abuse_reports enable row level security;

drop policy if exists "abuse_reports_insert" on public.abuse_reports;
create policy "abuse_reports_insert"
  on public.abuse_reports for insert
  with check (auth.uid() = reporter_id);

drop policy if exists "abuse_reports_admin_read" on public.abuse_reports;
create policy "abuse_reports_admin_read"
  on public.abuse_reports for select
  using (public.is_admin());

-- ============================================================================
-- Atomic RPC Helpers (safe counter increments & sandbox gift recording)
-- ============================================================================

create or replace function public.record_demo_gift(
  p_request_id text,
  p_gift_id text,
  p_donor_name text,
  p_donor_verified_tick boolean,
  p_channel text,
  p_amount integer,
  p_platform_tip_ugx integer,
  p_reference text,
  p_visibility text,
  p_time_label text,
  p_prn text,
  p_masked_phone text,
  p_otp_receipt text,
  p_encouragement_note text,
  p_next_total_donated_ugx integer,
  p_next_verified_tick boolean,
  p_next_funding_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_amount integer := greatest(500, least(50000000, p_amount));
  v_req_status text;
  v_req_goal integer;
  v_req_raised integer;
  v_next_funding text;
  v_donor_total integer;
  v_donor_tick boolean;
  v_visibility text := coalesce(nullif(trim(p_visibility), ''), 'recognized');
  v_public_donor_name text;
  v_prn text := nullif(left(coalesce(p_prn, ''), 32), '');
  v_masked_phone text := nullif(left(coalesce(p_masked_phone, ''), 32), '');
  v_otp_receipt text := nullif(left(coalesce(p_otp_receipt, ''), 16), '');
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select status, goal_ugx, raised_ugx
    into v_req_status, v_req_goal, v_req_raised
  from public.support_requests
  where id = left(p_request_id, 120)
  for update;

  if not found or v_req_status <> 'verified' then
    raise exception 'Only verified appeals can receive gifts';
  end if;

  select total_donated_ugx, verified_supporter_tick
    into v_donor_total, v_donor_tick
  from public.profiles
  where uid = auth.uid()
  for update;

  v_donor_total := coalesce(v_donor_total, 0) + v_amount;
  v_donor_tick := coalesce(v_donor_tick, false) or (v_donor_total >= 1000);
  v_next_funding := case
    when v_req_goal > 0 and (v_req_raised + v_amount) >= v_req_goal then 'goal_reached'
    when (v_req_raised + v_amount) > 0 then 'partial'
    else 'open'
  end;

  v_public_donor_name := case
    when lower(v_visibility) in ('private', 'anonymous') then 'Private Supporter'
    else left(coalesce(nullif(trim(p_donor_name), ''), 'Supporter'), 100)
  end;

  insert into public.request_gifts (
    id, request_id, donor_id, simulated, donor_name, donor_verified_tick,
    channel, amount, platform_tip_ugx, reference, visibility, time_label,
    encouragement_note
  ) values (
    left(p_gift_id, 120),
    left(p_request_id, 120),
    auth.uid(),
    true,
    v_public_donor_name,
    v_donor_tick,
    coalesce(p_channel, 'MTN MoMo'),
    v_amount,
    greatest(0, least(500000, coalesce(p_platform_tip_ugx, 0))),
    left(coalesce(p_reference, p_gift_id), 64),
    v_visibility,
    left(coalesce(p_time_label, ''), 40),
    nullif(left(coalesce(p_encouragement_note, ''), 400), '')
  );

  if v_prn is not null or v_masked_phone is not null or v_otp_receipt is not null then
    insert into public.request_gift_receipts (
      gift_id, request_id, donor_id, prn, masked_phone, otp_receipt
    ) values (
      left(p_gift_id, 120),
      left(p_request_id, 120),
      auth.uid(),
      v_prn,
      v_masked_phone,
      v_otp_receipt
    );
  end if;

  update public.support_requests
  set
    raised_ugx = raised_ugx + v_amount,
    supporters = supporters + 1,
    funding_status = v_next_funding,
    updated_at = now()
  where id = left(p_request_id, 120);

  perform set_config('app.allow_profile_counter_update', 'on', true);
  update public.profiles
  set
    total_donated_ugx = v_donor_total,
    verified_supporter_tick = v_donor_tick,
    updated_at = now()
  where uid = auth.uid();
  perform set_config('app.allow_profile_counter_update', 'off', true);
end;
$$;

create or replace function public.toggle_request_reaction(
  p_request_id text,
  p_field text,
  p_next_value boolean,
  p_other_value boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prev_boosted boolean := false;
  v_prev_reposted boolean := false;
  v_had_row boolean := false;
  v_prev_val boolean;
  v_delta integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_field not in ('boosted', 'reposted') then
    raise exception 'Invalid reaction field';
  end if;

  if not exists (
    select 1 from public.support_requests r
    where r.id = p_request_id and r.status = 'verified'
  ) then
    raise exception 'Appeal not found or not verified';
  end if;

  select boosted, reposted into v_prev_boosted, v_prev_reposted
  from public.request_reactions
  where request_id = p_request_id and user_id = auth.uid()
  for update;
  v_had_row := found;

  v_prev_val := case when p_field = 'boosted' then coalesce(v_prev_boosted, false) else coalesce(v_prev_reposted, false) end;
  v_delta := case
    when p_next_value and not v_prev_val then 1
    when not p_next_value and v_prev_val then -1
    else 0
  end;

  insert into public.request_reactions (request_id, user_id, boosted, reposted, updated_at)
  values (
    p_request_id,
    auth.uid(),
    case when p_field = 'boosted' then p_next_value else coalesce(case when v_had_row then v_prev_boosted else p_other_value end, false) end,
    case when p_field = 'reposted' then p_next_value else coalesce(case when v_had_row then v_prev_reposted else p_other_value end, false) end,
    now()
  )
  on conflict (request_id, user_id) do update set
    boosted = excluded.boosted,
    reposted = excluded.reposted,
    updated_at = now();

  if v_delta <> 0 then
    if p_field = 'boosted' then
      update public.support_requests
      set boost_count = greatest(0, boost_count + v_delta), updated_at = now()
      where id = p_request_id;
    else
      update public.support_requests
      set repost_count = greatest(0, repost_count + v_delta), updated_at = now()
      where id = p_request_id;
    end if;
  end if;
end;
$$;

create or replace function public.bump_opportunity_counter(
  p_opp_id text,
  p_field text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_field = 'patronsCount' then
    update public.opportunities
    set patrons_count = patrons_count + 1, updated_at = now()
    where id = p_opp_id;
  elsif p_field = 'boostedCount' then
    update public.opportunities
    set boosted_count = boosted_count + 1, updated_at = now()
    where id = p_opp_id;
  else
    raise exception 'Invalid counter field';
  end if;
end;
$$;

revoke execute on function public.record_demo_gift(text, text, text, boolean, text, integer, integer, text, text, text, text, text, text, text, integer, boolean, text) from public, anon;
grant execute on function public.record_demo_gift(text, text, text, boolean, text, integer, integer, text, text, text, text, text, text, text, integer, boolean, text) to authenticated;

revoke execute on function public.toggle_request_reaction(text, text, boolean, boolean) from public, anon;
grant execute on function public.toggle_request_reaction(text, text, boolean, boolean) to authenticated;

revoke execute on function public.bump_opportunity_counter(text, text) from public, anon;
grant execute on function public.bump_opportunity_counter(text, text) to authenticated;

-- ============================================================================
-- Least-privilege table GRANTs (required alongside RLS in PostgreSQL)
-- ============================================================================

grant usage on schema public to anon, authenticated;

revoke all on table
  public.admins,
  public.user_private_info,
  public.user_state,
  public.support_request_evidence,
  public.request_gift_receipts,
  public.request_reactions,
  public.connections,
  public.notifications,
  public.abuse_reports
from public, anon;

revoke insert, update, delete on table
  public.meta,
  public.profiles,
  public.support_requests,
  public.request_updates,
  public.request_gifts,
  public.opportunities
from public, anon;

revoke insert, update, delete on table
  public.request_gifts,
  public.request_gift_receipts
from authenticated;

grant select on table
  public.meta,
  public.profiles,
  public.support_requests,
  public.request_updates,
  public.request_gifts,
  public.opportunities
to anon, authenticated;

grant select on table public.admins to authenticated;
grant insert, update, delete on table public.meta to authenticated;
grant insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.user_private_info to authenticated;
grant select, insert, update, delete on table public.user_state to authenticated;
grant insert, update on table public.support_requests to authenticated;
grant select, insert on table public.support_request_evidence to authenticated;
grant insert on table public.request_updates to authenticated;
grant select on table public.request_gift_receipts to authenticated;
grant select, insert, update, delete on table public.request_reactions to authenticated;
grant insert on table public.opportunities to authenticated;
grant select, insert, update, delete on table public.connections to authenticated;
grant select, update on table public.notifications to authenticated;
grant select, insert on table public.abuse_reports to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
