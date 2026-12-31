-- ============================================================================
-- Ed-Bridge Migration: Separate private payment receipt fields from public
-- gift ledger (run on existing Supabase project jcfghobkumchfncaukbm)
-- Safe & idempotent: preserves all existing tables and rows.
-- ============================================================================

begin;

-- 1. Create restricted receipt table (readable only by donor, appeal owner, or admin)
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

-- Lock down direct writes; only record_demo_gift RPC writes receipt metadata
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

-- 2. Backfill any existing receipt columns from public.request_gifts (if columns still exist)
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'request_gifts'
      and column_name = 'prn'
  ) then
    insert into public.request_gift_receipts (
      gift_id, request_id, donor_id, prn, masked_phone, otp_receipt, created_at
    )
    select
      g.id,
      g.request_id,
      g.donor_id,
      g.prn,
      g.masked_phone,
      g.otp_receipt,
      g.created_at
    from public.request_gifts g
    where g.prn is not null
       or g.masked_phone is not null
       or g.otp_receipt is not null
    on conflict (gift_id) do nothing;
  end if;
end;
$$;

-- 3. Update record_demo_gift RPC to split public ledger vs private receipt atomically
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

revoke execute on function public.record_demo_gift(text, text, text, boolean, text, integer, integer, text, text, text, text, text, text, text, integer, boolean, text) from public, anon;
grant execute on function public.record_demo_gift(text, text, text, boolean, text, integer, integer, text, text, text, text, text, text, text, integer, boolean, text) to authenticated;

-- 4. Drop sensitive columns from the public gift ledger table
alter table public.request_gifts
  drop column if exists prn,
  drop column if exists masked_phone,
  drop column if exists otp_receipt;

-- 5. Restrict direct execution of trigger helper
revoke execute on function public.protect_profile_counters() from public, anon, authenticated;

commit;
