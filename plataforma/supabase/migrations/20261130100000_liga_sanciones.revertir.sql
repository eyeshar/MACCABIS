-- Deshace 20261130100000_liga_sanciones.sql (D208): quita la columna sanc de liga_clasificacion.
alter table public.liga_clasificacion drop column if exists sanc;
delete from supabase_migrations.schema_migrations where version = '20261130100000';
