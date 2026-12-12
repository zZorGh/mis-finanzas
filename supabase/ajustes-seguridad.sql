-- Ajustes menores de la revisión de seguridad (12 dic. 2026). Sin cambios para quien usa la app.
-- 1) recordatorio_quitar también exige el segundo paso, igual que recordatorio_guardar y delete_my_account.
-- 2) historial_validar es una función de disparador: nadie debe poder ejecutarla desde fuera.

create or replace function public.recordatorio_quitar(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.mfa_ok() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.recordatorios where endpoint = p_endpoint and user_id = auth.uid();
end;
$$;

revoke all on function public.recordatorio_quitar(text) from public, anon;
grant execute on function public.recordatorio_quitar(text) to authenticated;

revoke execute on function public.historial_validar() from public, anon, authenticated;
