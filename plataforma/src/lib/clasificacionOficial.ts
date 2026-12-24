// Clasificación oficial en la web pública (D210, sustituye a D165 en lo que se enseña). Funciones PURAS: /liga, la
// portada y la prueba las usan igual. La carga desde Supabase está en clasificacionOficialFuente.ts (server-only).
//
// La rutina B pega los jueves la oficial de Deportes/web en /gestion/clasificacion y la guarda
// (liga_clasificacion_oficial). Entre el domingo y el jueves la oficial va una jornada por detrás de las actas.
// Regla (MODO_CLASIFICACION): se enseña la MÁS RECIENTE. Si la oficial llega a la última jornada que tenemos con actas
// (o la pasa), manda la oficial, con su orden y sus números. Si va por detrás, la calculada con las hojas, marcada como
// provisional. Si algún equipo de la oficial no casa con la calculada, la calculada (y el contraste lo dice).
import { claveEquipo, contrastar, leerOficial, type FilaOficial, type GrupoCalculado } from "./contrasteClasificacion.ts";

export type FilaOficialGuardada = Omit<FilaOficial, "grupo"> & { grupo: string; jornada: number; pos: number };
/** La última foto guardada de cada grupo («G1» -> su jornada y sus filas en el orden oficial). */
export type OficialPorGrupo = Record<string, { jornada: number; filas: FilaOficialGuardada[] }>;

export type ModoClasificacion = "mas_reciente" | "siempre_oficial";
export const MODO_CLASIFICACION: ModoClasificacion = "mas_reciente";

/** De dónde sale la tabla que se enseña: la oficial tras la jornada `tras`, o la calculada (con la jornada de la
 *  oficial guardada, si la hay, para decir que va por detrás). */
export type FuenteClasificacion = { tipo: "oficial" | "calculada"; tras: number | null; oficial: number | null };

type FilaCalc = { pos: number; id: string; equipo: string; nuestro: boolean; pj: number; g: number; p: number; pf: number; pc: number; dif: number; pts: number | null; incomparecencias?: number; sanc?: number };

/** Agrupa las filas leídas de la base (cualquier orden, varias jornadas) en la última jornada de cada grupo. */
export function ultimaPorGrupo(filas: FilaOficialGuardada[]): OficialPorGrupo {
  const r: OficialPorGrupo = {};
  for (const f of filas) {
    const a = r[f.grupo];
    if (!a || f.jornada > a.jornada) r[f.grupo] = { jornada: f.jornada, filas: [f] };
    else if (f.jornada === a.jornada) a.filas.push(f);
  }
  for (const x of Object.values(r)) x.filas.sort((a, b) => a.pos - b.pos);
  return r;
}

/** La oficial con los ids, nombres y marcas de la calculada (para los enlaces), o null si algún equipo no casa. */
export function oficialComoCalculada<T extends FilaCalc>(calc: T[], oficial: FilaOficialGuardada[]): T[] | null {
  if (!oficial.length || oficial.length !== calc.length) return null;
  const porClave = new Map(calc.map((x) => [claveEquipo(x.equipo), x]));
  const usados = new Set<string>();
  const filas: T[] = [];
  for (const [i, o] of oficial.entries()) {
    const k = claveEquipo(o.equipo);
    const x = porClave.get(k);
    if (!x || usados.has(k)) return null;
    usados.add(k);
    filas.push({ ...x, pos: i + 1, pj: o.pj, g: o.g, p: o.p, pf: o.pf, pc: o.pc, dif: o.pf - o.pc, pts: o.pts, sanc: o.sanc || undefined });
  }
  return filas;
}

/** La tabla que se enseña de un grupo y de dónde sale. */
export function clasificacionParaWeb<T extends FilaCalc>(
  calc: T[], jornadasCalc: number[], oficial: OficialPorGrupo[string] | undefined, modo: ModoClasificacion = MODO_CLASIFICACION,
): { filas: T[]; fuente: FuenteClasificacion } {
  const trasCalc = jornadasCalc.length ? Math.max(...jornadasCalc) : null;
  const calculada = { filas: calc, fuente: { tipo: "calculada", tras: trasCalc, oficial: oficial?.jornada ?? null } as FuenteClasificacion };
  if (!oficial) return calculada;
  if (modo === "mas_reciente" && trasCalc != null && oficial.jornada < trasCalc) return calculada;
  const filas = oficialComoCalculada(calc, oficial.filas);
  return filas ? { filas, fuente: { tipo: "oficial", tras: oficial.jornada, oficial: oficial.jornada } } : calculada;
}

/** Una línea para debajo de la tabla. */
export function textoFuente(f: FuenteClasificacion) {
  if (f.tipo === "oficial") return `Clasificación oficial del Ayuntamiento (Deportes/web) tras la J${f.tras}.`;
  const tras = f.tras ? ` tras la J${f.tras}` : "";
  if (f.oficial != null) return `Provisional: calculada con las actas${tras}. La oficial (va por la J${f.oficial}) se actualiza los jueves.`;
  return `Provisional: calculada con las actas${tras}, hasta que llegue la oficial (los jueves).`;
}

/** Lo que se guarda (D210) a partir de lo pegado: solo si se entiende entero, es de G1/G2 y casa equipo a equipo con la
 *  calculada (si no, la web no podría enseñarla y el contraste ya lo dice). `pos` = el orden de lo pegado en su grupo. */
export function filasParaGuardar(
  calculada: Record<string, GrupoCalculado>, texto: string, jornada: number,
): { filas: (FilaOficial & { pos: number })[]; error: null } | { filas: null; error: string } {
  if (!Number.isInteger(jornada) || jornada < 1 || jornada > 60) return { filas: null, error: "Escribe la jornada de la oficial (la que sale en Deportes/web)." };
  const { filas, errores } = leerOficial(texto);
  if (errores.length) return { filas: null, error: `Hay líneas que no se entienden: ${errores.join(" · ")}` };
  if (!filas.length) return { filas: null, error: "No hay nada pegado." };
  const otros = [...new Set(filas.filter((f) => f.grupo !== "G1" && f.grupo !== "G2").map((f) => f.grupo))];
  if (otros.length) return { filas: null, error: `Solo se guardan G1 y G2 (viene ${otros.join(", ")}).` };
  const c = contrastar(calculada, texto, []);
  if (c.errores.length || c.sinPareja.length) {
    return { filas: null, error: `Algún equipo no casa con la calculada: ${[...c.errores, ...c.sinPareja.map((s) => `${s.grupo} ${s.equipo} no está ${s.falta}`)].join(" · ")}` };
  }
  const largo = filas.find((f) => f.pj > jornada);
  if (largo) return { filas: null, error: `${largo.grupo} ${largo.equipo} lleva ${largo.pj} partidos: no puede ser la J${jornada}.` };
  const pos: Record<string, number> = {};
  return { filas: filas.map((f) => ({ ...f, pos: (pos[f.grupo] = (pos[f.grupo] ?? 0) + 1) })), error: null };
}
