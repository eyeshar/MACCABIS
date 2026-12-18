import "server-only";
import liga from "@/data/liga.json";
import type { GrupoCalculado } from "@/lib/contrasteClasificacion";

/** La clasificación calculada publicada (data/liga_2026-27.json), en la forma del contraste (D164). */
export function calculadaPublicada(): Record<string, GrupoCalculado> {
  const grupos = (liga as unknown as { grupos: Record<string, { jornadas_cargadas: number[]; clasificacion: GrupoCalculado["clasificacion"] }> }).grupos;
  return Object.fromEntries(Object.entries(grupos).map(([g, x]) => [g, {
    jornadas: x.jornadas_cargadas,
    clasificacion: x.clasificacion.map(({ equipo, pj, g, p, pf, pc, pts }) => ({ equipo, pj, g, p, pf, pc, pts })),
  }]));
}
