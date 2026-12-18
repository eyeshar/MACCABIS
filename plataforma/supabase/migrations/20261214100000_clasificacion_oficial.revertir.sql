-- Deshace 20261214100000_clasificacion_oficial.sql (D210): quita la función, la vista y la tabla de la clasificación
-- oficial. La web vuelve sola a la calculada (lib/clasificacionOficial.ts: sin la vista, no hay oficial).
drop function if exists public.guardar_clasificacion_oficial(text, int, jsonb);
drop view if exists public.v_clasificacion_oficial_publica;
drop table if exists public.liga_clasificacion_oficial;
delete from supabase_migrations.schema_migrations where version = '20261214100000';
