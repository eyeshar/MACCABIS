-- D211 (Iván, 16/12/2026): «Jugadores por grupo» admite 7 (antes de 3 a 6). Solo amplía el CHECK de
-- grupos_repartos.tamano: ninguna fila cambia y todas las que hay (3 a 6) siguen valiendo.
alter table public.grupos_repartos drop constraint grupos_repartos_tamano_check;
alter table public.grupos_repartos add constraint grupos_repartos_tamano_check check (tamano between 3 and 7);
