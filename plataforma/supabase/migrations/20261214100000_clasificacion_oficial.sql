-- =====================================================================================================================
-- D210 · La clasificación oficial del Ayuntamiento (Deportes/web) se guarda y la web pública la enseña (Iván, 14/12/2026;
-- Code, `claude/project-thread-zoef8h`). Sustituye a D165 en lo que enseña la web.
-- SOLO ADITIVA (D94, D111): una tabla, una vista pública y una función nuevas. No toca nada que ya exista.
-- Reversión: 20261214100000_clasificacion_oficial.revertir.sql.
--
--   liga_clasificacion_oficial           la tabla tal cual la pega la rutina B en /gestion/clasificacion (jueves), una fila
--                                        por equipo, en el orden oficial (pos). Una foto por temporada, grupo y jornada:
--                                        guardar otra vez la misma jornada la sustituye. La leen los gestores.
--   v_clasificacion_oficial_publica      lo mismo sin quién ni cuándo: la leen anon y authenticated (la web pública,
--                                        con la clave anónima, como v_eventos_publicos). Son datos que ya publica el
--                                        Ayuntamiento en su web, por equipo (D73).
--   guardar_clasificacion_oficial(...)   la única forma de escribir: solo un gestor, una jornada de uno o varios grupos,
--                                        todo o nada.
-- =====================================================================================================================

create table public.liga_clasificacion_oficial (
  temporada   text not null,
  grupo       text not null check (grupo ~ '^G[1-9]$'),
  jornada     int  not null check (jornada between 1 and 60),
  pos         int  not null check (pos >= 1),
  equipo      text not null check (length(equipo) between 1 and 80),
  pts         int  not null check (pts >= 0),
  pj          int  not null check (pj >= 0),
  g           int  not null check (g >= 0),
  p           int  not null check (p >= 0),
  pf          int  not null check (pf >= 0),
  pc          int  not null check (pc >= 0),
  sanc        int  not null default 0 check (sanc >= 0),
  guardada_en timestamptz not null default now(),
  guardada_por uuid,
  primary key (temporada, grupo, jornada, pos),
  unique (temporada, grupo, jornada, equipo)
);
comment on table public.liga_clasificacion_oficial is 'D210: clasificación oficial de Deportes/web pegada por la rutina B (una foto por temporada, grupo y jornada). Manda en la web pública.';

alter table public.liga_clasificacion_oficial enable row level security;
create policy gestores_leen on public.liga_clasificacion_oficial for select to authenticated using (public.is_gestor());
revoke all on public.liga_clasificacion_oficial from anon, authenticated, public;
grant select on public.liga_clasificacion_oficial to authenticated;

-- Vista pública: por nombre de columna, sin guardada_por (si la tabla gana una columna, no llega sola a la web).
create view public.v_clasificacion_oficial_publica as
  select temporada, grupo, jornada, pos, equipo, pts, pj, g, p, pf, pc, sanc
  from public.liga_clasificacion_oficial;
revoke all on public.v_clasificacion_oficial_publica from anon, authenticated, public;
grant select on public.v_clasificacion_oficial_publica to anon, authenticated;

-- p_filas: [{grupo, pos, equipo, pts, pj, g, p, pf, pc, sanc}, ...]. Sustituye la foto de (temporada, grupo, jornada) de
-- cada grupo que venga. Devuelve cuántas filas guarda.
create function public.guardar_clasificacion_oficial(p_temporada text, p_jornada int, p_filas jsonb)
returns int
language plpgsql volatile security definer set search_path = ''
as $$
declare
  n int;
begin
  if not public.is_gestor() then raise exception 'solo_gestores' using errcode = '42501'; end if;
  if p_temporada is null or p_temporada !~ '^\d{4}-\d{2}$' then raise exception 'temporada_mal'; end if;
  if p_jornada is null or p_jornada < 1 or p_jornada > 60 then raise exception 'jornada_mal'; end if;
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' or jsonb_array_length(p_filas) = 0 then raise exception 'sin_filas'; end if;
  delete from public.liga_clasificacion_oficial o
   where o.temporada = p_temporada and o.jornada = p_jornada
     and o.grupo in (select distinct f->>'grupo' from jsonb_array_elements(p_filas) f);
  insert into public.liga_clasificacion_oficial (temporada, grupo, jornada, pos, equipo, pts, pj, g, p, pf, pc, sanc, guardada_por)
  select p_temporada, f->>'grupo', p_jornada, (f->>'pos')::int, trim(f->>'equipo'), (f->>'pts')::int, (f->>'pj')::int,
         (f->>'g')::int, (f->>'p')::int, (f->>'pf')::int, (f->>'pc')::int, coalesce((f->>'sanc')::int, 0), auth.uid()
  from jsonb_array_elements(p_filas) f;
  get diagnostics n = row_count;
  return n;
end
$$;
comment on function public.guardar_clasificacion_oficial(text, int, jsonb) is 'D210: guarda la clasificación oficial de una jornada (solo gestores; sustituye la de esa jornada y grupo).';
revoke execute on function public.guardar_clasificacion_oficial(text, int, jsonb) from public, anon, authenticated;
grant execute on function public.guardar_clasificacion_oficial(text, int, jsonb) to authenticated;
