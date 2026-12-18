"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { exigirGestor } from "@/lib/sesion";
import { filasParaGuardar } from "@/lib/clasificacionOficial";
import { ETIQUETA_OFICIAL } from "@/lib/clasificacionOficialFuente";
import { TEMPORADA_LIGA } from "@/lib/estadisticas/liga";
import { calculadaPublicada } from "./calculada";

// D210: la rutina B guarda la clasificación oficial que acaba de contrastar. La base (guardar_clasificacion_oficial,
// solo gestores) sustituye la de esa jornada y grupo. Después se rehacen la portada y /liga, que la enseñan.
export async function guardarOficial(texto: string, jornada: number): Promise<{ ok: boolean; texto: string }> {
  const { supabase } = await exigirGestor();
  const r = filasParaGuardar(calculadaPublicada(), texto, jornada);
  if (!r.filas) return { ok: false, texto: r.error };
  const { data, error } = await supabase.rpc("guardar_clasificacion_oficial", { p_temporada: TEMPORADA_LIGA, p_jornada: jornada, p_filas: r.filas });
  if (error) return { ok: false, texto: `No se pudo guardar: ${error.message}` };
  revalidateTag(ETIQUETA_OFICIAL, "max");
  revalidatePath("/"); revalidatePath("/liga"); revalidatePath("/gestion"); revalidatePath("/gestion/clasificacion");
  const grupos = [...new Set(r.filas.map((f) => f.grupo))].join(" y ");
  return { ok: true, texto: `Guardada la oficial de ${grupos} tras la J${jornada} (${data} equipos). La web pública ya la enseña si llega a la última jornada con actas.` };
}
