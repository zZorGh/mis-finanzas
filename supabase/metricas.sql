-- Consultas semanales de uso (solo lectura, solo totales). Se corren en el SQL Editor de Supabase; no cambian nada.
-- Desde la versión 2026.11.28.10 no se cuentan robots ni navegadores automatizados, y «día activo» exige sesión abierta:
-- no compares los días activos de antes con los de después. Para no contarte, apaga las estadísticas en Ajustes → Privacidad
-- en cada equipo tuyo.

-- 1. ¿Cuánta gente registra y vuelve? Una fila por semana (empieza el lunes, hora de Lima).
with e as (select sid, ev, creado at time zone 'America/Lima' as t from public.eventos),
s as (
  select date_trunc('week', t)::date as semana, sid,
    count(distinct t::date) filter (where ev <> 'error') as dias,
    count(*) filter (where ev = 'reg_guardar') as guardados,
    count(*) filter (where ev = 'reg_abandono') as abandonos
  from e group by 1, 2
)
select semana,
  count(*) filter (where guardados > 0) as equipos_que_registran,
  count(*) filter (where guardados > 0 and dias >= 3) as registran_y_usan_3_dias,
  count(*) filter (where guardados > 0 and exists (
    select 1 from s p where p.sid = s.sid and p.semana = s.semana - 7 and p.guardados > 0)) as vuelven_de_la_anterior,
  sum(guardados) as movimientos,
  round(sum(guardados)::numeric / nullif(count(*) filter (where guardados > 0), 0), 1) as movimientos_por_equipo,
  sum(abandonos) as abandonos
from s group by 1 order by 1;

-- 2. Cuentas: cuántas hay con datos y cuántas guardaron algo en los últimos 7 días.
select count(*) as cuentas_con_datos,
  count(*) filter (where updated_at > now() - interval '7 days') as guardaron_7_dias
from public.estado;

-- 3. Errores de las últimas dos semanas.
select dato, ver, count(*) as veces, count(distinct sid) as equipos
from public.eventos
where ev = 'error' and creado > now() - interval '14 days'
group by 1, 2 order by 3 desc limit 20;
