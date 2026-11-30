-- Restrict admin RPC execution to authenticated users only (enforced internally via admin_users check)

revoke execute on function public.get_current_admin_profile() from public, anon;
grant execute on function public.get_current_admin_profile() to authenticated;

revoke execute on function public.get_admin_dashboard_stats() from public, anon;
grant execute on function public.get_admin_dashboard_stats() to authenticated;

revoke execute on function public.transition_submission_status(uuid, text, text) from public, anon;
grant execute on function public.transition_submission_status(uuid, text, text) to authenticated;

revoke execute on function public.approve_submission(uuid, text) from public, anon;
grant execute on function public.approve_submission(uuid, text) to authenticated;

revoke execute on function public.update_person_admin(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.update_person_admin(uuid, jsonb, jsonb) to authenticated;

revoke execute on function public.archive_person_admin(uuid, text) from public, anon;
grant execute on function public.archive_person_admin(uuid, text) to authenticated;
