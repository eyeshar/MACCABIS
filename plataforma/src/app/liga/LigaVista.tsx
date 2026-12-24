import type { Metadata } from "next";
import Link from "next/link";
import AvisoTarjeta from "@/components/AvisoTarjeta";
import { textoColores } from "@/lib/colores";
import LigaGrupoPanel from "@/components/liga/LigaGrupo";
import { SecH } from "@/components/liga/Comunes";
import { datosLiga, fichasPorNombre, grupoParaPantalla, hrefEquipo, hrefPartido, RIVALES, TEMPORADA_LIGA, type Grupo } from "@/lib/estadisticas/liga";
import { cargarOficial } from "@/lib/clasificacionOficialFuente";
import { diaLargo, hoyMadrid } from "@/lib/dias";
import { cargarFuente } from "@/lib/eventos/fuente";
import { GRUPOS_AJENOS, etiquetaGrupo } from "@/lib/gruposLiga";
import { cargarGrupoAjeno } from "@/lib/ligaAjena";
import { puedeVerLigaActual } from "@/lib/sesion";
import { clienteSesion } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Liga 26/27 · Maccabis",
  description: "Clasificación, resultados por jornada y ficha de cada equipo de los grupos de MdA y MdL en la Liga Municipal de Moratalaz 2026/27.",
  alternates: { canonical: "/liga" },
};

// Vista de Liga 26/27 (D175: la comparten «/liga», que se sirve ya hecha, y /liga/con-parametros, que lee la consulta).
// Clasificación (bloque 6; antes, la pestaña «Liga 26/27» de GitHub Pages): clasificación calculada, resultados por jornada,
// próximos partidos con aviso de equipación (por fecha) y ficha por equipo. ?g=G1|G2 elige grupo y ?hoy=AAAA-MM-DD fija la fecha (revisiones).
// ?g=G3…G6 (fix/visibilidad-movil): un grupo ajeno, SOLO con sesión de jugador con ficha o de gestor (D184/D186): sus datos
// salen de Supabase con la sesión (RLS) y solo en la gemela dinámica; la página ya hecha («/liga») nunca los lleva. Sin
// sesión, ?g=G5 es G1.
export default async function LigaVista({ g, hoy: hoyPrueba }: { g?: string; hoy?: string }) {
  const hoy = hoyPrueba && /^\d{4}-\d{2}-\d{2}$/.test(hoyPrueba) ? hoyPrueba : hoyMadrid();
  // Tabla de eventos (D151) y la oficial guardada por la rutina B (D210), a la vez.
  const [fuente, oficial] = await Promise.all([cargarFuente(), cargarOficial(TEMPORADA_LIGA)]);
  const { liga, colores, contra, proximos } = datosLiga(hoy, fuente);
  const pedido = g?.toUpperCase();
  const ajeno = pedido && (GRUPOS_AJENOS as readonly string[]).includes(pedido) && (await puedeVerLigaActual().catch(() => false))
    ? await cargarGrupoAjeno(await clienteSesion(), pedido, etiquetaGrupo(pedido)).catch(() => null) : null;
  const grupo: Grupo = pedido === "G2" ? "G2" : "G1";
  const fichas = fichasPorNombre();
  // Enlaces de cada equipo y de cada partido (D129), calculados aqui para que el panel no lleve la logica.
  const enlaces = {
    G1: Object.fromEntries(Object.keys(liga.grupos.G1.equipos).map((id) => [id, hrefEquipo("G1", id)])),
    G2: Object.fromEntries(Object.keys(liga.grupos.G2.equipos).map((id) => [id, hrefEquipo("G2", id)])),
  };
  const partidos = Object.fromEntries((["G1", "G2"] as const).flatMap((k) => liga.grupos[k].resultados.map((r) => [r.id, hrefPartido(r.id)])));
  // Bloque 6: los próximos van debajo de la clasificación y los resultados, ordenados por fecha (el primero, el más cercano).
  const orden = (["MDA", "MDL"] as const).map((eq, i) => ({ eq, p: proximos[i] }))
    .sort((a, b) => (a.p?.fecha ?? "9999").localeCompare(b.p?.fecha ?? "9999") || (a.p?.hora ?? "").localeCompare(b.p?.hora ?? ""));
  const bloqueProximos = (
    <>
      <SecH titulo="Próximos partidos" tag="por fecha" />
      <div className="e-proximos" data-testid="liga-proximos">
        {orden.map(({ eq, p }) => {
          const n = eq === "MDA" ? "MdA" : "MdL";
          if (!p) return <div key={eq} className="e-eqp"><div className="e-eqp-t">{n}</div><div className="e-eqp-s">No quedan partidos en el calendario.</div></div>;
          // D129: en esta liga todos juegan en Moratalaz. Sin «en casa / fuera»: el cartel tal cual sale en el calendario oficial.
          const fichaRival = fichas[`${eq === "MDA" ? "G1" : "G2"}|${p.rival}`];
          const rival = fichaRival ? <Link href={fichaRival} className="e-enlace-eq">{p.rival}</Link> : <>{p.rival}</>;
          const nuestro = <Link href={fichas[`${eq === "MDA" ? "G1" : "G2"}|${n}`]} className="e-enlace-eq">{n}</Link>;
          return (
            <div key={eq} className="e-eqp" data-eq={eq}>
              <div className="e-eqp-t">{n} · J{p.jornada}</div>
              <div className="e-eqp-v">{p.local === false ? <>{rival} – {nuestro}</> : <>{nuestro} – {rival}</>}</div>
              <div className="e-eqp-s">{p.fecha ? diaLargo(p.fecha) : "fecha por confirmar"} · {p.hora ?? "hora por confirmar"} · pista {p.campo ?? "por confirmar"}</div>
              {p.color && <div className="e-eqcol"><i className="e-eqdot" style={{ background: p.color.css }} />{textoColores(p.color)}</div>}
              <AvisoTarjeta aviso={p.aviso} />
            </div>
          );
        })}
      </div>
    </>
  );
  return (
    <LigaGrupoPanel
      key={ajeno ? ajeno.grupo : grupo /* de un grupo a otro por la URL (G4 → G5), el panel empieza de cero */}
      grupos={{ G1: grupoParaPantalla(liga.grupos.G1, oficial.G1), G2: grupoParaPantalla(liga.grupos.G2, oficial.G2) }} generado={liga.generado} colores={colores} contra={contra} grupoInicial={ajeno ? ajeno.grupo : grupo}
      ajeno={ajeno}
      enlaces={enlaces} partidos={partidos} proximos={bloqueProximos}
      sinRastro={RIVALES.rivales.filter((r) => r.sin_rastro).map((r) => r.id)}
    />
  );
}
