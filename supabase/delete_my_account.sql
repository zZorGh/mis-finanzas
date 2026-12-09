-- Permite que cada usuario elimine su propia cuenta (las tablas borran en cascada).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  -- Borrar la cuenta también exige el segundo paso (igual que en mfa.sql, que es lo que está aplicado).
  if not private.mfa_ok() then
    raise exception 'mfa required' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
