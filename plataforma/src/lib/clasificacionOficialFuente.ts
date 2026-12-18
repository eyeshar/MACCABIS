import "server-only";
import { unstable_cache } from "next/cache";
import { ultimaPorGrupo, type FilaOficialGuardada, type OficialPorGrupo } from "@/lib/clasificacionOficial";

// Clasificación oficial guardada por la rutina B (D210), leída con la clave anónima de la vista pública
// v_clasificacion_oficial_publica, como el calendario (lib/eventos/fuente.ts), con un fetch directo a la API REST (una
// petición, sin los reintentos de supabase-js: a los 8 s, nada). Si Supabase no responde, la vista no existe (migración
// sin aplicar) o no hay nada guardado, devuelve {} y la web enseña la calculada de siempre.
const COLUMNAS = "grupo, jornada, pos, equipo, pts, pj, g, p, pf, pc, sanc";
export const ETIQUETA_OFICIAL = "clasificacion-oficial";

async function leer(temporada: string): Promise<OficialPorGrupo> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return {};
  try {
    const q = new URLSearchParams({ select: COLUMNAS.replace(/ /g, ""), temporada: `eq.${temporada}`, grupo: "in.(G1,G2)", order: "jornada.desc", limit: "200" });
    const r = await fetch(`${url}/rest/v1/v_clasificacion_oficial_publica?${q}`, { headers: { apikey: anon, authorization: `Bearer ${anon}` }, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!r.ok) return {};
    const data = await r.json();
    return Array.isArray(data) ? ultimaPorGrupo(data as FilaOficialGuardada[]) : {};
  } catch {
    return {};
  }
}

const enCache = unstable_cache(async (temporada: string) => leer(temporada), ["clasificacion-oficial"], { revalidate: 60, tags: [ETIQUETA_OFICIAL] });

/** Última clasificación oficial guardada de G1 y G2 (cacheada 60 s; se rehace al guardar una nueva). */
export async function cargarOficial(temporada: string): Promise<OficialPorGrupo> {
  return enCache(temporada);
}
