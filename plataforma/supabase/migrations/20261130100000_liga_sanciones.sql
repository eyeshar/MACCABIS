-- D208: puntos que la clasificacion oficial resta a un equipo por sancion (su columna «Sanc»), en positivo. Los calcula
-- scripts/estadisticas/liga.js con liga.sanciones de temporadas.json y los carga db:liga. Nulo = 0 (los volcados D111
-- anteriores no traen la columna). Solo anade una columna: las politicas de la tabla no cambian.
alter table public.liga_clasificacion add column if not exists sanc int default 0;
