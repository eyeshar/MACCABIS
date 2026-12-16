-- Deshace 20261216100000_grupos_hasta_7.sql (D211): vuelve a 3 a 6. Falla si ya hay algún reparto guardado con 7
-- (hay que cambiarlo antes a mano: update public.grupos_repartos set tamano = 6 where tamano = 7).
alter table public.grupos_repartos drop constraint grupos_repartos_tamano_check;
alter table public.grupos_repartos add constraint grupos_repartos_tamano_check check (tamano between 3 and 6);
delete from supabase_migrations.schema_migrations where version = '20261216100000';
