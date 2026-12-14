"use client";

import { useState, useTransition } from "react";
import { contrastar, textoInforme, type Contraste, type GrupoCalculado } from "@/lib/contrasteClasificacion";
import { filasParaGuardar } from "@/lib/clasificacionOficial";
import { guardarOficial } from "./acciones";

export default function ContrastarClasificacion({ calculada }: { calculada: Record<string, GrupoCalculado> }) {
  const [texto, setTexto] = useState("");
  const [r, setR] = useState<Contraste | null>(null);
  // D210: tras contrastar, se guarda con la jornada de la oficial (la que sale en Deportes/web). Por defecto, la última
  // jornada con actas de los grupos pegados.
  const [jornada, setJornada] = useState("");
  const [guardado, setGuardado] = useState<{ ok: boolean; texto: string } | null>(null);
  const [guardando, empezar] = useTransition();
  const jNum = Number(jornada);
  const previa = r ? filasParaGuardar(calculada, texto, jNum) : null;
  return (
    <section className="gs-bloque" aria-labelledby="t-oficial">
      <h2 id="t-oficial" style={{ fontSize: 22 }}>Clasificación oficial</h2>
      <label htmlFor="oficial" className="solo-lectores">Líneas de la clasificación oficial</label>
      <textarea id="oficial" name="oficial" rows={12} value={texto} onChange={(e) => { setTexto(e.target.value); setR(null); setGuardado(null); }}
        placeholder={"G1;MACCABI DE ACOSTAR;6;3;3;0;192;71;0\nG1;NABUCO TD;6;3;3;0;181;96;0\n…"} style={{ width: "100%", fontFamily: "monospace" }} />
      <div className="botones" style={{ marginTop: 8 }}>
        <button className="boton" type="button" onClick={() => {
          const c = contrastar(calculada, texto);
          setR(c); setGuardado(null);
          if (!jornada) { const js = Object.values(c.jornadaCalculada); if (js.length) setJornada(String(Math.max(...js))); }
        }} disabled={!texto.trim()}>Contrastar</button>
      </div>
      {r && (
        <div className={`aviso ${r.coincide ? "aviso-ok" : "aviso-error"}`} role="status" data-testid="contraste-resultado" style={{ marginTop: 12 }}>
          <b>{r.coincide ? "Coincide" : "DIFIERE"}</b>{r.conocidas.length > 0 && <span className="pequeno" data-testid="contraste-conocidas"> · {r.conocidas.length === 1 ? "1 diferencia conocida" : `${r.conocidas.length} diferencias conocidas`} (no avisan)</span>}
          <pre style={{ whiteSpace: "pre-wrap", margin: "8px 0 0", fontFamily: "inherit" }}>{textoInforme(r)}</pre>
        </div>
      )}
      {r && (
        <div className="botones" style={{ marginTop: 12, alignItems: "center" }} data-testid="guardar-oficial">
          <label htmlFor="jornada-oficial">Jornada de la oficial</label>
          <input id="jornada-oficial" type="number" min={1} max={60} value={jornada} onChange={(e) => { setJornada(e.target.value); setGuardado(null); }} style={{ width: 80 }} />
          <button className="boton boton-amarillo" type="button" disabled={guardando || !previa?.filas}
            onClick={() => empezar(async () => setGuardado(await guardarOficial(texto, jNum)))}>
            {guardando ? "Guardando…" : "Guardar como oficial"}
          </button>
          {previa && !previa.filas && <span className="pequeno" data-testid="guardar-oficial-motivo">{previa.error}</span>}
        </div>
      )}
      {guardado && (
        <div className={`aviso ${guardado.ok ? "aviso-ok" : "aviso-error"}`} role="status" data-testid="guardar-oficial-resultado" style={{ marginTop: 12 }}>{guardado.texto}</div>
      )}
    </section>
  );
}
