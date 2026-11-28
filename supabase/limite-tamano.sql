-- Tope por cuenta, para que una sola cuenta no pueda llenar el plan gratuito. Aplicado en PRUEBAS el 28 nov. 2026 (migración limite_tamano). Aplicado también en PRODUCCIÓN el 28 nov. 2026, con la aprobación del
-- dueño (primero en pruebas, comprobar, y recién en producción). Medido el 28 nov. 2026: la cuenta más
-- grande ocupa 18 KB guardados (64 KB como texto).
-- Sustituye a los topes y a historial_validar() de limites.sql: si se reconstruye un proyecto, correr este después.
-- Peor caso por cuenta con estos topes: unos 71 MB (la fila y 70 versiones de 1 MB). No frena el abuso de descargas.
--   1. Datos de una cuenta y cada versión del historial: de 5 MB a 1 MB.
--   2. Historial: como mucho 70 versiones por cuenta. Lo normal no pasa de 64 (30 días y un día de margen, 2 tipos); antes,
--      quien escribiera solo en el historial (sin la app) acumulaba filas sin límite, porque la poda la hace el guardado.
-- La app avisa con un mensaje claro a partir de 900 KB (versión 2026.11.28.9).
begin;

alter table public.estado drop constraint if exists estado_tamano_max;
alter table public.estado
  add constraint estado_tamano_max
  check (pg_column_size(registro) + pg_column_size(config) + pg_column_size(layout) <= 1048576);

alter table public.estado_historial drop constraint if exists historial_tamano_max;
alter table public.estado_historial
  add constraint historial_tamano_max
  check (pg_column_size(registro) + pg_column_size(config) + pg_column_size(layout) <= 1048576);

create or replace function public.historial_validar()
returns trigger
language plpgsql
set search_path to ''
as $$
declare hoy date := (now() at time zone 'America/Lima')::date;
begin
  if new.dia < hoy - 1 or new.dia > hoy + 1 then
    raise exception 'Fecha de historial no válida.' using errcode = '22008';
  end if;
  -- Solo cuenta las filas nuevas: actualizar la versión de hoy (lo hace cada guardado) nunca se bloquea
  if tg_op = 'INSERT'
     and not exists (select 1 from public.estado_historial h where h.user_id = new.user_id and h.dia = new.dia and h.tipo = new.tipo)
     and (select count(*) from public.estado_historial h where h.user_id = new.user_id) >= 70 then
    raise exception 'Demasiadas versiones guardadas.' using errcode = '54000';
  end if;
  new.created_at := now();
  new.filas := case when jsonb_typeof(new.registro) = 'array' then jsonb_array_length(new.registro) else 0 end;
  return new;
end $$;

commit;
