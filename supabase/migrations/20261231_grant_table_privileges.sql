-- ============================================================================
-- Ed-Bridge Migration: Least-privilege PostgreSQL GRANTs for anon & authenticated
-- Fixes: "permission denied for table meta / opportunities / support_requests"
-- Safe & idempotent: RLS policies remain the row-level enforcement layer.
-- ============================================================================

begin;

-- Schema access for Supabase Data API roles
grant usage on schema public to anon, authenticated;

-- First revoke broad defaults from anon on all private/write tables
revoke all on table
  public.admins,
  public.user_private_info,
  public.user_state,
  public.support_request_evidence,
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

-- Also lock direct writes on ledger tables (written only via record_demo_gift RPC)
revoke insert, update, delete on table public.request_gifts from authenticated;

-- Public read-only tables (RLS still filters every row, e.g. support_requests status = 'verified')
grant select on table
  public.meta,
  public.profiles,
  public.support_requests,
  public.request_updates,
  public.request_gifts,
  public.opportunities
to anon, authenticated;

-- Authenticated-only table grants (RLS strictly enforces owner / participant / admin)
grant select on table public.admins to authenticated;
grant insert, update, delete on table public.meta to authenticated;
grant insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.user_private_info to authenticated;
grant select, insert, update, delete on table public.user_state to authenticated;
grant insert, update on table public.support_requests to authenticated;
grant select, insert on table public.support_request_evidence to authenticated;
grant insert on table public.request_updates to authenticated;
grant select, insert, update, delete on table public.request_reactions to authenticated;
grant insert on table public.opportunities to authenticated;
grant select, insert, update, delete on table public.connections to authenticated;
grant select, update on table public.notifications to authenticated;
grant select, insert on table public.abuse_reports to authenticated;

-- Apply receipt table grants safely whether or not 20261231_harden_gift_receipts.sql has run yet
do $$
begin
  if to_regclass('public.request_gift_receipts') is not null then
    revoke all on table public.request_gift_receipts from public, anon;
    revoke insert, update, delete on table public.request_gift_receipts from authenticated;
    grant select on table public.request_gift_receipts to authenticated;
  end if;
end;
$$;

-- Re-confirm RPC execute permissions
revoke execute on function public.record_demo_gift(text, text, text, boolean, text, integer, integer, text, text, text, text, text, text, text, integer, boolean, text) from public, anon;
grant execute on function public.record_demo_gift(text, text, text, boolean, text, integer, integer, text, text, text, text, text, text, text, integer, boolean, text) to authenticated;

revoke execute on function public.toggle_request_reaction(text, text, boolean, boolean) from public, anon;
grant execute on function public.toggle_request_reaction(text, text, boolean, boolean) to authenticated;

revoke execute on function public.bump_opportunity_counter(text, text) from public, anon;
grant execute on function public.bump_opportunity_counter(text, text) to authenticated;

-- Also make sure is_admin() can be evaluated inside RLS policies by both roles
grant execute on function public.is_admin() to anon, authenticated;

commit;
