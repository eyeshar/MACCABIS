import Volver from "@/components/nav/Volver";
import "../eventos/eventos.css";
import { exigirGestor } from "@/lib/sesion";
import ContrastarClasificacion from "./ContrastarClasificacion";
import { calculadaPublicada } from "./calculada";
import { cargarOficial } from "@/lib/clasificacionOficialFuente";
import { TEMPORADA_LIGA } from "@/lib/estadisticas/liga";

export const metadata = { title: "Contrastar clasificación · Gestión Maccabis" };

// D74 y rutina B (jueves): la clasificación oficial de Deportes/web, pegada, contra la calculada de las hojas (la
// publicada, data/liga_2026-27.json). Dice sola si difiere y da el texto para el informe a Iván. Desde D210, además, se
// GUARDA («Guardar como oficial») y la web pública la enseña.
export default async function Clasificacion() {
  await exigirGestor();
  const calculada = calculadaPublicada();
  const oficial = await cargarOficial(TEMPORADA_LIGA);
  const guardada = (["G1", "G2"] as const).map((g) => `${g}: ${oficial[g] ? `J${oficial[g].jornada}` : "ninguna"}`).join(" · ");
  return (
    <>
      <div className="gs-titulo">
        <div>
          <div className="gs-eyebrow"><Volver enLinea defecto="/gestion" etiqueta="Gestión" /> · Rutina B</div>
          <h1>Contrastar clasificación</h1>
        </div>
      </div>
      <p className="pequeno suave">
        Pega la clasificación oficial de Deportes/web («General por equipos de la jornada», G1 y G2), una línea por equipo:
        <code> grupo;equipo;puntos;J;G;P;TF;TC;Sanc</code>. Se compara con la calculada de las hojas (la publicada) y dice si
        difiere. Después, <b>Guardar como oficial</b> con su jornada: la portada y la Liga enseñan la oficial (D210).
      </p>
      <p className="pequeno" data-testid="oficial-guardada">Oficial guardada: {guardada}</p>
      <ContrastarClasificacion calculada={calculada} />
    </>
  );
}
