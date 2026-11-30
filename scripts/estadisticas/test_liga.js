/**
 * test_liga.js — comprobaciones de la liga (npm run test:liga).
 *  1. PRIVACIDAD (D73): data/liga_<temporada>.json no contiene ni un nombre de jugador de los que traen las hojas.
 *  2. Aritmética: PJ = G + P, PF/PC de la clasificación = suma de los resultados, puntos = 2G + 1P,
 *     lo que marcan unos lo reciben otros (suma PF = suma PC) y la clasificación está ordenada.
 *  3. Cada resultado del JSON coincide con los totales de su hoja (marcador y, D129, 2P, 3P, TL y faltas por equipo)
 *     y tiene un id único para su página de partido.
 *  4. No retrocede (D132): ni la liga que se construye ni data/liga_<temporada>.json tienen menos jornadas, hojas o
 *     partidos que el de origin/main y main. Corre también en la rutina A (paso 3).
 */
const fs = require('fs');
const path = require('path');
const { construir, clasificar, idPartido, publicadas, retrocesos } = require('./liga');
const T = process.argv[2] || '2026-27';
const ROOT = path.resolve(__dirname, '..', '..');
let fallos = 0;
const ok = (c, m) => { console.log(`  ${c ? 'OK   ' : 'FALLO'} ${m}`); if (!c) fallos++; };

const r = construir(T);
ok(r.errores.length === 0, `la construcción no da errores (${r.errores.join(' | ')})`);
const texto = fs.readFileSync(path.join(ROOT, 'data', `liga_${T}.json`), 'utf8');
const pub = JSON.parse(texto);
ok(JSON.stringify(pub.grupos) === JSON.stringify(r.publico.grupos), 'el JSON publicado es el que se construye ahora (no está desfasado)');
// D132: data/liga_<T>.json no tiene menos jornadas, hojas ni partidos que el de origin/main y main (y construir() tampoco,
// ya cubierto arriba: lo da como error). Así se perdió la J3 en el merge 2d9c73e.
for (const p of publicadas(T)) {
  const e = retrocesos(pub, p.json, `${p.ref}`);
  ok(e.length === 0, `data/liga_${T}.json no retrocede respecto a ${p.ref} (${e.join(' | ') || Object.entries(p.json.grupos).map(([k, g]) => `${k} [${g.jornadas_cargadas}]`).join(', ')})`);
}
{
  // Sintético: quitar la última jornada de un grupo tiene que dar error.
  const menos = JSON.parse(texto), g = Object.values(menos.grupos)[0], ult = Math.max(...g.jornadas_cargadas);
  g.jornadas_cargadas = g.jornadas_cargadas.filter(j => j !== ult); g.resultados = g.resultados.filter(x => x.jornada !== ult);
  ok(retrocesos(menos, pub, 'prueba').length === 2, `D132: una liga sin la J${ult} de un grupo se detecta (jornadas y hojas)`);
}

const nombres = new Set(r.privado.flatMap(p => p.equipos.flatMap(e => e.jugadores.map(j => j.nombre))));
const fugas = [...nombres].filter(n => texto.toUpperCase().includes(n.toUpperCase()));
ok(nombres.size > 0 && fugas.length === 0, `ningún nombre de jugador (${nombres.size} en las hojas) aparece en el JSON público`);
ok(!/"(jugadores|dorsal|num)"/.test(texto), 'el JSON público no tiene campos por jugador');

for (const [k, g] of Object.entries(pub.grupos)) {
  ok(g.clasificacion.every(x => x.pj === x.g + x.p), `${k}: PJ = G + P en todos los equipos`);
  ok(g.clasificacion.every(x => x.pts === pub.puntuacion.victoria * x.g + pub.puntuacion.derrota * x.p), `${k}: puntos = ${pub.puntuacion.victoria}·G + ${pub.puntuacion.derrota}·P`);
  const pf = g.clasificacion.reduce((s, x) => s + x.pf, 0), pc = g.clasificacion.reduce((s, x) => s + x.pc, 0);
  ok(pf === pc && pf === g.resultados.reduce((s, x) => s + x.pl + x.pv, 0), `${k}: puntos a favor = puntos en contra = suma de resultados (${pf})`);
  ok(g.clasificacion.every((x, i, a) => i === 0 || a[i - 1].pts >= x.pts), `${k}: ordenada por puntos`);
  ok(g.clasificacion.every(x => x.dif === x.pf - x.pc), `${k}: diferencia = PF - PC`);
  for (const res of g.resultados) {
    const h = r.privado.find(p => p.grupo === k && p.jornada === res.jornada && p.local === res.local && p.visitante === res.visitante);
    ok(h && h.equipos[0].totales.pts === res.pl && h.equipos[1].totales.pts === res.pv, `${k} J${res.jornada} ${res.local} ${res.pl}-${res.pv} ${res.visitante}: coincide con los totales de su hoja`);
    // D129: los totales por equipo de la página de partido son los de la fila TOTALES de la hoja.
    const t = (e) => ({ pts: e.totales.pts, t2: e.totales.p2a, t3: e.totales.p3a, tl: e.totales.tla, tl_int: e.totales.tli, faltas: e.totales.fc });
    ok(h && res.est && JSON.stringify(res.est) === JSON.stringify({ local: t(h.equipos[0]), visitante: t(h.equipos[1]) })
      && [res.est.local, res.est.visitante].every((e) => 2 * e.t2 + 3 * e.t3 + e.tl === e.pts),
      `${k} J${res.jornada} ${res.local} - ${res.visitante}: estadísticas por equipo (2P, 3P, TL, faltas) = TOTALES de la hoja y 2P×2 + 3P×3 + TL = puntos`);
  }
  // D129: cada partido tiene un id único y estable (grupo, jornada y los dos equipos en el orden del calendario oficial).
  const ids = g.resultados.map((x) => x.id);
  ok(ids.every((id, i) => id === idPartido(k, g.resultados[i].jornada, g.resultados[i].local_id, g.resultados[i].visitante_id)) && new Set(ids).size === ids.length,
    `${k}: cada partido tiene un id único (${ids[0]}, ...) y enlaza a equipos que existen`);
  ok(g.resultados.every((x) => g.equipos[x.local_id]?.nombre === x.local && g.equipos[x.visitante_id]?.nombre === x.visitante), `${k}: local_id y visitante_id son equipos del grupo`);
}
ok(/pendiente de contrastar con la oficial/.test(pub.clasificacion_estado), 'la clasificación va marcada como calculada y pendiente de contrastar');
// 4. Incomparecencias (D74): sin inventar la penalizacion; los puntos del que no se presenta salen de la oficial.
{
  const E = ['a', 'b', 'c'].map(id => ({ id, nombre: id.toUpperCase(), nuestro: false }));
  const cfg = { puntos_victoria: 2, puntos_derrota: 1 };
  const juegos = [{ jornada: 1, local: E[0], visitante: E[1], pl: 50, pv: 40 }, { jornada: 2, local: E[2], visitante: E[1], incomp: true, no_presentado: 'b', pl: null, pv: null }];
  let t = clasificar(E, juegos, cfg, undefined);
  const b = t.find(x => x.id === 'b'), c = t.find(x => x.id === 'c');
  ok(b.np === 1 && b.pts_pendiente === true && b.pj === 2 && b.p === 2, 'incomparecencia: el que no se presenta cuenta como perdido y su puntuacion queda pendiente de la oficial');
  ok(c.g === 1 && c.pf === 0 && c.pc === 0 && c.pts === 2, 'incomparecencia: el que si se presenta gana, sin puntos a favor ni en contra');
  ok(t.find(x => x.id === 'a').pf === 50 && b.pf === 40 && b.pc === 50, 'incomparecencia: no suma puntos a favor ni en contra');
  t = clasificar(E, juegos, cfg, { b: { pts: -1 } });
  ok(t.find(x => x.id === 'b').pts === -1 && !t.find(x => x.id === 'b').pts_pendiente && t.find(x => x.id === 'b').pts_fuente === 'oficial', 'con la clasificacion oficial anotada, se usan sus puntos');
}
// 5. Jornada de G3-G6 (D186): cada partido de un grupo ajeno tiene jornada, la de data/jornadas_grupos_ajenos_<T>.json, y cada
//    hoja de ese fichero existe en fuentes_fbm/. Solo mira equipos y jornadas (nada por jugador).
{
  const ja = require('./jornadas_ajenas');
  const reg = ja.leer(T);
  const aj = r.privado.filter(p => /^G[3-6]$/.test(p.grupo) && p.fichero);
  const porHoja = ja.porHoja(reg);
  const mal = aj.filter(p => p.jornada == null || (porHoja.get(p.fichero) && porHoja.get(p.fichero).jornada !== p.jornada));
  ok(aj.length > 0 && mal.length === 0, `G3-G6: los ${aj.length} partidos con hoja tienen jornada y coincide con ${path.basename(ja.fichero(T))}`);
  const hojas = new Set(aj.map(p => p.fichero));
  const sinHoja = reg.partidos.filter(p => !hojas.has(p.hoja));
  ok(sinHoja.length === 0, `G3-G6: las ${reg.partidos.length} hojas del fichero de datos están en fuentes_fbm/ (${sinHoja.map(p => `${p.grupo} J${p.jornada}`).join(', ')})`);
  // Resultados sin hoja (fuentes_fbm/<T>/resultados_sin_hoja.csv): cada uno es un hueco del fichero de datos, con su motivo, y
  // no lleva filas por jugador (solo grupo, jornada, equipos y marcador; nada por consola).
  const sh = r.privado.filter(p => !p.fichero);
  const huecoDe = p => (reg.jornadas.find(j => j.grupo === p.grupo && j.jornada === p.jornada) || { huecos: [] }).huecos
    .find(h => ja.mismoCruce({ ...h, grupo: p.grupo, jornada: p.jornada }, p));
  ok(sh.every(p => p.equipos.length === 0 && huecoDe(p) && huecoDe(p).motivo === p.sin_hoja), `G3-G6: los ${sh.length} resultados sin hoja son huecos del fichero de datos con el mismo motivo y sin filas por jugador`);
}
// 6. Clasificación con una incomparecencia de marcador conocido (20-0): cuenta como victoria del que se presenta, con el 20-0
//    en puntos a favor y en contra, y los puntos del que no se presenta, pendientes de la oficial (D74).
{
  const E = [{ id: 'a', nombre: 'A' }, { id: 'b', nombre: 'B' }];
  const t = clasificar(E, [{ jornada: 1, local: E[0], visitante: E[1], pl: 20, pv: 0, incomp: true, no_presentado: 'b' }], { puntos_victoria: 2, puntos_derrota: 1 }, undefined);
  const a = t.find(x => x.id === 'a'), b = t.find(x => x.id === 'b');
  ok(a.g === 1 && a.pf === 20 && a.pc === 0 && a.pts === 2 && b.p === 1 && b.pc === 20 && b.np === 1 && b.pts_pendiente, 'incomparecencia 20-0: victoria con el 20-0 y los puntos del que no se presenta, pendientes de la oficial');
  // Con los puntos de la oficial por ese partido (columna pts_no_presentado): se usan, no se suponen (D74). Dos casos: la FBM lo
  // cuenta como derrota normal (1) o con sanción (0); con otro partido perdido de por medio, el total suma bien.
  for (const ptsNp of [1, 0]) {
    const t2 = clasificar(E, [{ jornada: 1, local: E[0], visitante: E[1], pl: 20, pv: 0, incomp: true, no_presentado: 'b', pts_np: ptsNp },
      { jornada: 2, local: E[0], visitante: E[1], pl: 50, pv: 40 }], { puntos_victoria: 2, puntos_derrota: 1 }, undefined);
    const b2 = t2.find(x => x.id === 'b');
    ok(!b2.pts_pendiente && b2.pts_fuente === 'oficial' && b2.pts === 1 + ptsNp && b2.p === 2, `incomparecencia con ${ptsNp} punto(s) de la oficial: total ${1 + ptsNp}, sin «pendiente»`);
  }
}
// 7. resultados_sin_hoja.csv: pts_no_presentado solo en una incomparecencia y entero; la cabecera de 8 columnas sigue valiendo.
{
  const { resultadoSinHoja } = require('./jornadas_ajenas');
  const base = { grupo: 'G5', jornada: 2, local: 'A', visitante: 'B', marcador: '20-0', fecha: '', hora: '', motivo: 'incomparecencia' };
  ok(resultadoSinHoja({ ...base, pts_no_presentado: '1' }).pts_no_presentado === 1, 'pts_no_presentado: se lee');
  ok(resultadoSinHoja(base).pts_no_presentado === null, 'pts_no_presentado: vacío = pendiente de la oficial');
  ok(resultadoSinHoja({ ...base, pts_no_presentado: 'x' }).error && resultadoSinHoja({ ...base, marcador: '38-30', motivo: 'sin hoja', pts_no_presentado: '1' }).error, 'pts_no_presentado: no numérico o fuera de una incomparecencia = error');
}
// 8. Sanciones (D208, liga.sanciones): se restan y se guardan aparte; dos del mismo equipo se suman; un equipo o un grupo que
//    no existe es error, nunca se ignora; la jornada es opcional.
{
  const { sancionesLiga } = require('./liga');
  const E = [{ id: 'a', nombre: 'A' }, { id: 'b', nombre: 'B' }];
  const cfg = { puntos_victoria: 2, puntos_derrota: 1 };
  const J = [{ jornada: 1, local: E[0], visitante: E[1], pl: 50, pv: 40 }, { jornada: 2, local: E[1], visitante: E[0], pl: 30, pv: 45 }];
  const grupos = { G9: { equipos: new Map([['A', { id: 'a' }], ['B', { id: 'b' }]]) } };   // clave: el nombre normalizado (normEquipo)
  const s = (x = {}) => ({ grupo: 'G9', equipo: 'B', jornada: 2, puntos: -2, motivo: 'm', fuente: 'f', ...x });
  const sin = clasificar(E, J, cfg, undefined).find(x => x.id === 'b');
  ok(sin.pts === 2 && sin.sanc === 0, 'sin sanción: 2 derrotas = 2 puntos, sanc 0');
  const una = sancionesLiga([s()], grupos);
  const b1 = clasificar(E, J, cfg, undefined, una.porGrupo.G9).find(x => x.id === 'b');
  ok(!una.errores.length && b1.pts === 0 && b1.sanc === 2, 'con una sanción de -2: 0 puntos y sanc 2');
  const dos = sancionesLiga([s(), s({ jornada: undefined, puntos: -1, motivo: 'otra, sin partido' })], grupos);
  const b2 = clasificar(E, J, cfg, undefined, dos.porGrupo.G9).find(x => x.id === 'b');
  ok(!dos.errores.length && b2.pts === -1 && b2.sanc === 3, 'dos sanciones del mismo equipo (una sin jornada) se suman: sanc 3');
  const a2 = clasificar(E, J, cfg, undefined, dos.porGrupo.G9).find(x => x.id === 'a');
  ok(a2.pts === 4 && a2.sanc === 0, 'la sanción de un equipo no toca al otro');
  // Con incomparecencia y pts_no_presentado de la oficial (0) más la sanción: 5 derrotas + 0 − 2 (caso G4 J7 de 2026-27).
  const Jnp = [{ jornada: 1, local: E[0], visitante: E[1], pl: 20, pv: 0, incomp: true, no_presentado: 'b', pts_np: 0 }, ...J];
  const b3 = clasificar(E, Jnp, cfg, undefined, una.porGrupo.G9).find(x => x.id === 'b');
  ok(b3.pts === 2 + 0 - 2 && b3.sanc === 2 && b3.pts_fuente === 'oficial', 'incomparecencia con 0 de la oficial y sanción -2: derrotas + 0 − 2');
  // Con el total oficial (puntos_oficiales), que ya trae la sanción: no se resta dos veces.
  const b4 = clasificar(E, Jnp, cfg, { b: { pts: 7 } }, una.porGrupo.G9).find(x => x.id === 'b');
  ok(b4.pts === 7 && b4.sanc === 2, 'con el total de la oficial (puntos_oficiales) la sanción no se resta otra vez');
  const mal = sancionesLiga([s({ equipo: 'NO EXISTE' }), s({ grupo: 'G7' }), s({ puntos: 2 }), s({ fuente: '' })], grupos);
  ok(mal.errores.length === 4 && /NO EXISTE.*no es un equipo del G9/.test(mal.errores[0]) && /grupo «G7» no existe/.test(mal.errores[1])
    && /entero negativo/.test(mal.errores[2]) && /motivo o la fuente/.test(mal.errores[3]) && !mal.porGrupo.G9,
    'sanción de un equipo o grupo que no existe, con puntos positivos o sin fuente: error claro, no se aplica');
  // La de verdad (temporadas.json) casa con su grupo: construir() no da errores (comprobado arriba) y sale en la clasificación.
  for (const x of (require('./temporadas.json')[T].liga || {}).sanciones || []) {
    const fila = ((r.ajenos[x.grupo] || r.publico.grupos[x.grupo] || {}).clasificacion || []).find(c => c.sanc);
    ok(!!fila, `${x.grupo}: la sanción de liga.sanciones sale en la clasificación (columna sanc)`);
  }
}
console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK');
process.exit(fallos ? 1 : 0);
