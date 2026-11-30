/**
 * liga.js — resultados y clasificación de TODOS los equipos de nuestros dos grupos (G1 de MdA, G2 de MdL).
 *
 *   node scripts/estadisticas/liga.js [2026-27] [--dry]     (también lo llama `npm run jornada`)
 *
 * Entrada (fuera de git): fuentes_fbm/<temporada>/liga/*.xlsx (hojas de partidos donde NO jugamos; el nombre
 * lleva la jornada y el grupo: liga_J01_G1_<local>_vs_<visitante>_<hash>.xlsx) y fuentes_fbm/<temporada>/hojas/
 * (las nuestras). Cada hoja se identifica por su cabecera ("Estadísticas - A vs B - ..."), el grupo sale de
 * data/calendario_<temporada>.json (los rivales de MdA son del G1 y los de MdL del G2) y la jornada, del nombre
 * (liga/) o del calendario (nuestros partidos).
 *
 * Validaciones: la suma por jugador es igual al total de cada equipo (puntos, 2P, 3P, TL y faltas) y 2P×2 + 3P×3
 * + TL = puntos; ningún equipo juega dos veces en la misma jornada; el local/visitante de nuestros partidos
 * coincide con el calendario; y (D132) la liga nueva no tiene menos jornadas, hojas ni partidos que la publicada en git
 * (data/liga_<temporada>.json de origin/main y de main). Si algo no cuadra, NO se escribe nada.
 *
 * Salida PÚBLICA: data/liga_<temporada>.json, SOLO datos por equipo (resultados con su id y los totales de cada equipo
 * —puntos, tiros de 2, de 3 y libres, faltas— para la página de partido de D129, clasificación, puntos a favor y en
 * contra, medias y racha; casa/fuera se sigue calculando, pero la web ya no lo enseña: en esta liga todos juegan en
 * Moratalaz, D129). Nunca nombres ni dorsales de jugadores (D73): los datos por jugador de otros
 * equipos son de terceros y sólo van a Supabase (plataforma/scripts/cargar_liga.mjs), para los gestores.
 *
 * Puntuación (Bases de los 47 JDM, deportes de equipo, 2.10.1 Baloncesto): 2 puntos por victoria y 1 por derrota; perder
 * por sanción = resultado 20-0. Desempate (2.9): puntos en los partidos entre los empatados, diferencia en ellos,
 * diferencia general, cociente y puntos a favor. Las incomparecencias no generan hoja (D29) y restan puntos, pero las
 * Bases no dicen cuántos (D74): se registran en `liga.incomparecencias` (grupo, jornada, local, visitante, no_presentado),
 * el partido se marca, cuenta como ganado para el que se presentó y perdido para el otro, sin puntos a favor ni en contra, y
 * los puntos del equipo que no se presentó se toman de la clasificación oficial de Deportes/web (rutina B de los jueves),
 * anotados en `liga.puntos_oficiales` ({ G1: { <id-equipo>: { pts, fecha } } }). Hasta entonces su casilla dice
 * "pendiente de la oficial" y el orden es provisional.
 *
 * Aplazados (09/11/2026): un partido de G1/G2 que la app lista «No comenzado» con fecha futura o sin fecha se anota en
 * `liga.aplazados` ({grupo, jornada, local, visitante, fecha: 'aaaa-mm-dd' | null, nota}). Mientras no tenga hoja y su fecha
 * no haya pasado, sale como «aplazado» (en la liga, `aplazados` por jornada; en el resumen, «aplazado») y NO cuenta como
 * «faltan hojas» ni como descanso. Con la fecha ya pasada y sin hoja, vuelve a ser una hoja que falta.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { leerHojaLiga, validarSumas } = require('./leer_hoja_liga');
const { normEquipo, pyRound, nombreTitulo } = require('./util');
const CONFIG = require('./temporadas.json');
const GRUPOS_FASE = require('./grupos_fase.json');
const jornadasAjenas = require('./jornadas_ajenas');

const ROOT = path.resolve(__dirname, '..', '..');
const AVISO_CLASIFICACION = 'Clasificación calculada con las Bases del 47 JDM a partir de las hojas de estadística; pendiente de contrastar con la oficial (las incomparecencias restan puntos y no generan hoja, D29).';

const limpiaNombre = nombreTitulo;   // nombres en formato Título, los mismos que la pestaña Rivales 26/27
const slug = s => normEquipo(s).toLowerCase().replace(/ /g, '-');

/** Fecha de la jornada cuando NUESTRO partido se ha movido (16/11/2026, J5 del G1): el calendario trae la nueva fecha de
 *  nuestro partido (20/12), no la de la jornada. Movido = anotado en `liga.aplazados` para esa jornada, o con fecha posterior
 *  a la de nuestra jornada siguiente (así sigue valiendo cuando se juegue y se quite de la lista). Entonces la jornada toma
 *  la fecha del otro grupo nuestro (MdA y MdL juegan la fase los mismos domingos) o, si no la hay, se queda sin fecha.
 *  Nuestro partido conserva la suya (`fechasNuestro`). Sin esto, los demás partidos de la jornada salían con la fecha del
 *  aplazado y `jornadaPorFecha` no daba la jornada por jugada. Cambia `fechas` de los grupos propios; devuelve [[clave, j]]. */
function corregirFechasMovidas(propios, partidos, cfg) {
  const movido = (g, j) => {
    const q = partidos.find(q => q.fase === 'liga' && q.equipo === g.nuestro && q.jornada === j && q.rival);
    if (!q || !q.fecha) return false;
    const apl = aplazadoDe(cfg, g, (cfg.nombres_club[q.equipo] || [])[1] || q.equipo, q.rival);
    if (apl && apl.jornada === j) return true;
    const sig = Object.keys(g.fechas).map(Number).filter(k => k > j).sort((a, b) => a - b)[0];
    return sig != null && q.fecha > g.fechas[sig];
  };
  const mover = propios.flatMap(g => Object.keys(g.fechas).map(Number).filter(j => movido(g, j)).map(j => [g, j]));
  for (const [g, j] of mover) {
    const otro = propios.find(x => x !== g && x.fechas[j] && !mover.some(([y, k]) => y === x && k === j));
    if (otro) g.fechas[j] = otro.fechas[j]; else delete g.fechas[j];
  }
  return mover.map(([g, j]) => [g.clave, j]);
}

/** Grupos y equipos desde el calendario propio. */
function contexto(temporada) {
  const cfg = CONFIG[temporada];
  if (!cfg) throw new Error(`No hay configuración para ${temporada}.`);
  const cal = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `calendario_${temporada}.json`), 'utf8'));
  const grupos = {};
  for (const [codigo, info] of Object.entries(cal.equipos)) {
    const m = String(info.grupo).match(/\bG(\d+)\s*$/);
    const g = m ? 'G' + m[1] : info.grupo;
    const propio = cfg.nombres_club[codigo][1] || codigo;   // "MdA"
    grupos[g] = { clave: g, nombre: info.grupo, nuestro: codigo, equipos: new Map(), fechas: {}, fechasNuestro: {}, jornadas: new Set() };
    grupos[g].equipos.set(normEquipo(codigo), { id: slug(codigo), nombre: propio, nuestro: true, codigo });
  }
  for (const p of cal.partidos.filter(p => p.fase === 'liga')) {
    const g = Object.values(grupos).find(x => x.nuestro === p.equipo);
    g.jornadas.add(p.jornada);
    if (p.fecha) g.fechas[p.jornada] = p.fecha;
    if (p.fecha && p.rival) g.fechasNuestro[p.jornada] = p.fecha;
    if (p.rival && !g.equipos.has(normEquipo(p.rival)))
      g.equipos.set(normEquipo(p.rival), { id: slug(p.rival), nombre: limpiaNombre(p.rival), nuestro: false });
  }
  corregirFechasMovidas(Object.values(grupos), cal.partidos, cfg);
  // Grupos AJENOS de la fase (D183): sin calendario ni jornadas; sus equipos salen de grupos_fase.json.
  // MACCABIS_GRUPOS_FASE: otro mapa de grupos (solo para las pruebas).
  const mapa = process.env.MACCABIS_GRUPOS_FASE ? JSON.parse(fs.readFileSync(process.env.MACCABIS_GRUPOS_FASE, 'utf8')) : GRUPOS_FASE;
  for (const [clave, info] of Object.entries(mapa[temporada] || {})) {
    if (grupos[clave]) throw new Error(`grupos_fase.json: ${clave} choca con un grupo del calendario.`);
    grupos[clave] = { clave, nombre: info.nombre, nuestro: null, ajeno: true, equipos: new Map(), fechas: {}, jornadas: new Set() };
    for (const n of info.equipos) grupos[clave].equipos.set(normEquipo(n), { id: slug(n), nombre: limpiaNombre(n), nuestro: false });
  }
  return { cfg, cal, grupos };
}

/** Grupo de un partido a partir de los dos equipos de la hoja. */
function grupoDe(ctx, a, b) {
  const g = Object.values(ctx.grupos).filter(x => x.equipos.has(normEquipo(a)) && x.equipos.has(normEquipo(b)));
  if (g.length !== 1) throw new Error(`No sé de qué grupo es "${a}" - "${b}" (${g.length} coincidencias en el calendario).`);
  return g[0];
}

/** Jornada más reciente con fecha ≤ hoy en el grupo (para hojas nuevas de partidos donde no jugamos). */
function jornadaPorFecha(g, hoy = new Date().toISOString().slice(0, 10)) {
  const js = Object.entries(g.fechas).filter(([, f]) => f <= hoy).map(([j]) => +j);
  return js.length ? Math.max(...js) : null;
}

/** La entrada de `liga.aplazados` de ese grupo con esos dos equipos (en cualquier orden), o null: la hoja de un aplazado es
 *  de SU jornada, no de la última jugada. */
function aplazadoDe(cfg, g, a, b) {
  const par = [normEquipo(a), normEquipo(b)].sort().join('|');
  return ((cfg.liga || {}).aplazados || []).find(x => x.grupo === g.clave && [normEquipo(x.local), normEquipo(x.visitante)].sort().join('|') === par) || null;
}

/** Identifica una hoja de partido en que NO jugamos (para procesar_jornada). */
function identificarHoja(temporada, fichero) {
  const ctx = contexto(temporada);
  const h = leerHojaLiga(fichero);
  const a = ctx.cfg.nombres_club;
  const propio = n => Object.values(a).flat().some(x => normEquipo(x) === normEquipo(n));
  const nuestro = propio(h.local) || propio(h.visitante);
  let g = null;
  try { g = grupoDe(ctx, h.local, h.visitante); } catch (e) { if (nuestro) throw e; }   // una hoja ajena sin grupo la decide quien llama
  return { hoja: h, ctx, grupo: g, nuestro, etiquetaOk: !!h.etiqueta && fichero && h.titulo.includes(ctx.cfg.etiqueta_fbm) };
}

function leerFuentes(temporada, ctx) {
  const base = path.join(ROOT, ctx.cfg.carpeta);
  const partidos = [], errores = [];
  let porHoja = null;
  const registro = () => porHoja || (porHoja = jornadasAjenas.porHoja(jornadasAjenas.leer(temporada)));
  const lee = (dir, fn) => fs.existsSync(path.join(base, dir))
    ? fs.readdirSync(path.join(base, dir)).filter(f => /\.xlsx$/i.test(f)).sort().forEach(f => fn(path.join(base, dir, f))) : null;

  lee('liga', f => {
    try {
      const h = leerHojaLiga(f);
      const g = grupoDe(ctx, h.local, h.visitante);
      const m = path.basename(f).match(/^liga_J(\d+|--)_(G\d+)_/i);
      if (!m) throw new Error(`${path.basename(f)}: el nombre no lleva jornada y grupo (liga_J01_G1_...).`);
      if (m[2].toUpperCase() !== g.clave) throw new Error(`${path.basename(f)}: el nombre dice ${m[2]} pero el calendario dice ${g.clave}.`);
      let jornada = m[1] === '--' ? null : +m[1];
      // Grupos ajenos (D186): la jornada de una copia sin ella (J--) sale de data/jornadas_grupos_ajenos_<temporada>.json.
      const reg = g.ajeno ? registro().get(path.basename(f)) : null;
      if (reg) {
        if (reg.grupo !== g.clave || normEquipo(reg.local) !== normEquipo(h.local) || normEquipo(reg.visitante) !== normEquipo(h.visitante))
          throw new Error(`${path.basename(f)}: en ${path.basename(jornadasAjenas.fichero(temporada))} es ${reg.grupo} ${reg.local} - ${reg.visitante}, pero la hoja es ${g.clave} ${h.local} - ${h.visitante}.`);
        if (jornada != null && jornada !== reg.jornada) throw new Error(`${path.basename(f)}: el nombre dice la J${jornada} y ${path.basename(jornadasAjenas.fichero(temporada))} la J${reg.jornada}.`);
        jornada = reg.jornada;
      }
      partidos.push({ grupo: g, jornada, hoja: h, propio: false });
    } catch (e) { errores.push(e.message); }
  });
  lee('hojas', f => {
    try {
      const h = leerHojaLiga(f);
      const g = grupoDe(ctx, h.local, h.visitante);
      const esNuestro = n => normEquipo(n) === normEquipo(g.nuestro);
      const rival = esNuestro(h.local) ? h.visitante : h.local;
      const cal = ctx.cal.partidos.filter(p => p.equipo === g.nuestro && p.fase === 'liga' && !p.descansa && p.local === esNuestro(h.local) && normEquipo(p.rival) === normEquipo(rival));
      if (cal.length !== 1) throw new Error(`${path.basename(f)}: ${g.nuestro} contra ${rival} (${esNuestro(h.local) ? 'casa' : 'fuera'}): ${cal.length} partidos posibles en el calendario.`);
      partidos.push({ grupo: g, jornada: cal[0].jornada, hoja: h, propio: true });
    } catch (e) { errores.push(e.message); }
  });
  return { partidos, errores };
}

/** Liga ya publicada (D132): data/liga_<temporada>.json de origin/main y de main en git. Sin git, sin esa rama o sin el
 *  fichero, no hay nada con que comparar. */
function publicadas(temporada) {
  const out = [];
  for (const ref of ['origin/main', 'main']) {
    try {
      const txt = execFileSync('git', ['show', `${ref}:data/liga_${temporada}.json`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
      out.push({ ref, json: JSON.parse(txt) });
    } catch { /* nada que comparar */ }
  }
  return out;
}

/** D132: lo que `nuevo` ha perdido respecto a `previo` (jornadas cargadas, hojas o partidos con hoja), grupo a grupo.
 *  Un liga.json con menos que lo publicado sale de un fuentes_fbm desfasado (p. ej. la copia propia de un worktree):
 *  así se perdió la J3 en el merge 2d9c73e. */
function retrocesos(nuevo, previo, donde) {
  const e = [];
  const conHoja = g => g.resultados.filter(r => !r.incomparecencia);
  const clave = r => `J${r.jornada} ${r.local} - ${r.visitante}`;
  for (const [k, gp] of Object.entries(previo.grupos || {})) {
    const gn = (nuevo.grupos || {})[k];
    if (!gn) { e.push(`${k} está en ${donde} y no en la liga nueva.`); continue; }
    const jFaltan = gp.jornadas_cargadas.filter(j => !gn.jornadas_cargadas.includes(j));
    if (jFaltan.length) e.push(`${k}: jornadas_cargadas [${gn.jornadas_cargadas}] frente a [${gp.jornadas_cargadas}] en ${donde} (falta la J${jFaltan.join(', J')}).`);
    const hay = new Set(conHoja(gn).map(clave));
    const faltan = conHoja(gp).map(clave).filter(c => !hay.has(c));
    if (conHoja(gn).length < conHoja(gp).length || faltan.length)
      e.push(`${k}: ${conHoja(gn).length} hojas frente a ${conHoja(gp).length} en ${donde}${faltan.length ? ` (faltan ${faltan.slice(0, 3).join('; ')}${faltan.length > 3 ? '…' : ''})` : ''}.`);
  }
  return e;
}

/** D132: errores si la liga nueva tiene menos que la publicada en git. LIGA_PERMITIR_RETROCESO=1 lo salta (quitar a
 *  propósito una hoja equivocada; decisión de una persona, nunca de la rutina A). */
function comprobarNoRetrocede(nuevo, temporada) {
  if (process.env.LIGA_PERMITIR_RETROCESO === '1') return [];
  const base = path.join(ROOT, CONFIG[temporada].carpeta);
  const n = d => (fs.existsSync(path.join(base, d)) ? fs.readdirSync(path.join(base, d)).filter(f => /\.xlsx$/i.test(f)).length : 0);
  const e = [], refs = [];
  for (const p of publicadas(temporada)) {
    const m = retrocesos(nuevo, p.json, 'lo publicado');
    if (m.length) refs.push(p.ref);
    for (const x of m) if (!e.includes(x)) e.push(x);
  }
  if (!e.length) return [];
  return [`La liga retrocede respecto a ${refs.join(' y ')}:data/liga_${temporada}.json (D132): ${e.join(' ')} ¿Está al día ${path.join(base, 'liga')} (${n('liga')} hojas de liga y ${n('hojas')} nuestras)? Un worktree tiene su propia copia de fuentes_fbm.`];
}

const cero = () => ({ pj: 0, g: 0, p: 0, pf: 0, pc: 0 });

/**
 * Sanciones de un grupo (liga.sanciones de temporadas.json, D208): [{grupo, equipo, jornada?, puntos, motivo, fuente}], con
 * puntos negativos (los que resta la oficial, su columna «Sanc»); la jornada es opcional (una sanción puede no venir de un
 * partido). `grupos`: { G1: { equipos: Map(nombre normalizado -> {id}) }, ... }. Devuelve { porGrupo: { G4: Map(id -> puntos) },
 * errores }: un grupo o un equipo que no existe, o unos puntos que no son un entero negativo, son error (nunca se ignoran).
 */
function sancionesLiga(sanciones, grupos) {
  const porGrupo = {}, errores = [];
  for (const s of sanciones || []) {
    const txt = `liga.sanciones: ${JSON.stringify(s)}`;
    const g = grupos[s.grupo];
    if (!g) { errores.push(`${txt}: el grupo «${s.grupo}» no existe.`); continue; }
    const eq = g.equipos.get(normEquipo(s.equipo || ''));
    if (!eq) { errores.push(`${txt}: «${s.equipo}» no es un equipo del ${s.grupo}.`); continue; }
    if (!Number.isInteger(s.puntos) || s.puntos >= 0) { errores.push(`${txt}: puntos tiene que ser un entero negativo (los que resta la oficial).`); continue; }
    if (s.jornada != null && !(Number.isInteger(s.jornada) && s.jornada >= 1)) { errores.push(`${txt}: la jornada, si va, es un número de jornada.`); continue; }
    if (!String(s.motivo || '').trim() || !String(s.fuente || '').trim()) { errores.push(`${txt}: faltan el motivo o la fuente.`); continue; }
    const m = porGrupo[s.grupo] || (porGrupo[s.grupo] = new Map());
    m.set(eq.id, (m.get(eq.id) || 0) + s.puntos);
  }
  return { porGrupo, errores };
}

function clasificar(equipos, juegos, cfgLiga, oficiales, sanciones = new Map()) {
  const t = new Map(equipos.map(e => [e.id, { ...e, ...cero(), pts: 0, np: 0, np_of: 0, ajuste: 0, sanc: 0, pts_pendiente: false, pts_fuente: null, casa: cero(), fuera: cero(), serie: [] }]));
  const sumar = (x, gana, pf, pc, donde) => {
    for (const o of [x, x[donde]]) { o.pj++; o[gana ? 'g' : 'p']++; o.pf += pf; o.pc += pc; }
  };
  for (const j of [...juegos].sort((a, b) => a.jornada - b.jornada)) {
    const L = t.get(j.local.id), V = t.get(j.visitante.id);
    if (j.incomp) {
      // Sin hoja: ganado para el que se presentó, perdido para el otro, sin puntos a favor ni en contra (D74); si se conoce
      // el 20-0 oficial (resultados sin hoja de los grupos ajenos), con él.
      const ganaL = j.no_presentado !== j.local.id;
      for (const [x, gana, donde, pf, pc] of [[L, ganaL, 'casa', j.pl, j.pv], [V, !ganaL, 'fuera', j.pv, j.pl]]) {
        for (const o of [x, x[donde]]) { o.pj++; o[gana ? 'g' : 'p']++; if (pf != null) { o.pf += pf; o.pc += pc; } }
        x.serie.push(gana ? 'G' : 'P');
      }
      const np = t.get(j.no_presentado);
      np.np++;
      // Puntos de la oficial por ese partido (resultados sin hoja, columna pts_no_presentado): se usan en vez de suponer.
      if (Number.isFinite(j.pts_np)) { np.np_of++; np.ajuste += j.pts_np - cfgLiga.puntos_derrota; }
      continue;
    }
    sumar(L, j.pl > j.pv, j.pl, j.pv, 'casa'); sumar(V, j.pv > j.pl, j.pv, j.pl, 'fuera');
    L.serie.push(j.pl > j.pv ? 'G' : 'P'); V.serie.push(j.pv > j.pl ? 'G' : 'P');
  }
  for (const x of t.values()) {
    x.pts = x.g * cfgLiga.puntos_victoria + x.p * cfgLiga.puntos_derrota;   // para ordenar; con incomparecencias, ver abajo
    x.dif = x.pf - x.pc;
    // Sanciones (D208): se restan y se guardan aparte (la columna «Sanc» de la oficial), en positivo.
    x.sanc = -(sanciones.get(x.id) || 0);
    let total = false;
    if (x.np) {
      const of = oficiales && oficiales[x.id];
      if (of && Number.isFinite(of.pts)) { x.pts = of.pts; x.pts_fuente = 'oficial'; total = true; }   // el total oficial ya trae la sanción
      else if (x.np_of === x.np) { x.pts += x.ajuste; x.pts_fuente = 'oficial'; }
      else x.pts_pendiente = true;
    }
    if (!total) x.pts -= x.sanc;
  }
  // Desempate (Bases 2.9): puntos y diferencia en los partidos entre empatados, diferencia general, cociente, puntos a favor.
  const entre = (x, grupo) => {
    let pts = 0, dif = 0;
    for (const j of juegos) {
      if (j.incomp) continue;
      const ids = [j.local.id, j.visitante.id];
      if (!ids.includes(x.id) || !ids.every(i => grupo.has(i))) continue;
      const mio = j.local.id === x.id ? j.pl : j.pv, suyo = j.local.id === x.id ? j.pv : j.pl;
      pts += mio > suyo ? cfgLiga.puntos_victoria : cfgLiga.puntos_derrota; dif += mio - suyo;
    }
    return { pts, dif };
  };
  const lista = [...t.values()];
  const empatados = new Map();
  for (const x of lista) (empatados.get(x.pts) || empatados.set(x.pts, new Set()).get(x.pts)).add(x.id);
  lista.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    const grupo = empatados.get(a.pts);
    if (grupo.size > 1) {
      const ea = entre(a, grupo), eb = entre(b, grupo);
      if (eb.pts !== ea.pts) return eb.pts - ea.pts;
      if (eb.dif !== ea.dif) return eb.dif - ea.dif;
    }
    if (b.dif !== a.dif) return b.dif - a.dif;
    const qa = a.pc ? a.pf / a.pc : (a.pf ? Infinity : 0), qb = b.pc ? b.pf / b.pc : (b.pf ? Infinity : 0);
    if (qb !== qa) return qb - qa;
    if (b.pf !== a.pf) return b.pf - a.pf;
    return a.nombre.localeCompare(b.nombre, 'es');
  });
  return lista;
}

function estadisticasEquipo(x) {
  const m = (v, n) => (n ? pyRound(v / n, 1) : null);
  let racha = null;
  if (x.serie.length) {
    const ult = x.serie[x.serie.length - 1]; let n = 0;
    for (let i = x.serie.length - 1; i >= 0 && x.serie[i] === ult; i--) n++;
    racha = { tipo: ult, n };
  }
  const bloque = c => ({ ...c, media_pf: m(c.pf, c.pj), media_pc: m(c.pc, c.pj) });
  return {
    id: x.id, media_pf: m(x.pf, x.pj), media_pc: m(x.pc, x.pj), media_dif: m(x.pf - x.pc, x.pj),
    ultimos: x.serie.slice(-5), racha, casa: bloque(x.casa), fuera: bloque(x.fuera),
  };
}

/** Id estable de un partido (D129): grupo, jornada y los dos equipos en el orden del calendario oficial. */
const idPartido = (grupo, jornada, local, visitante) => `${grupo.toLowerCase()}-j${String(jornada).padStart(2, '0')}-${local}-${visitante}`;

/** Totales de un equipo en un partido, de su fila TOTALES de la hoja (sólo datos por equipo, D73). En 2P y 3P la hoja
 *  sólo registra los acertados; los tiros libres llevan anotados e intentados. */
const estEquipo = t => ({ pts: t.pts, t2: t.p2a, t3: t.p3a, tl: t.tla, tl_int: t.tli, faltas: t.fc });

/**
 * D168: en la web, un jugador de otro equipo es equipo + nombre normalizado (sin tildes, mayúsculas ni puntuación; el
 * dorsal no cuenta). Si en UN partido el mismo nombre sale con dorsales distintos, son dos personas: la web no las fusiona
 * y aquí se avisa. Devuelve los avisos de una hoja.
 */
const claveJugador = n => String(n ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function nombresRepetidos(p) {
  const out = [];
  for (const e of p.equipos) {
    const por = new Map();
    for (const j of e.jugadores) por.set(claveJugador(j.nombre), [...(por.get(claveJugador(j.nombre)) || []), j]);
    for (const js of por.values()) {
      const dorsales = [...new Set(js.map(j => String(j.num)))];
      if (dorsales.length > 1) out.push(`Liga ${p.grupo} J${p.jornada}: «${js[0].nombre}» sale dos veces en ${e.equipo} con dorsales ${dorsales.map(d => '#' + d).join(' y ')} (${p.fichero}); en la web se dejan como dos personas.`);
    }
  }
  return out;
}

const hoyMadrid = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());

/**
 * Descansos, aplazados y hojas que faltan de las jornadas de un grupo nuestro. `equipos`: [{id, nombre}]; `juegos`: los partidos
 * con hoja o incomparecencia ({jornada, local, visitante}); `aplazados`: los de `liga.aplazados` de ese grupo; `hoy`: aaaa-mm-dd.
 * Un aplazado sin hoja y con fecha futura (o sin fecha) no es descanso ni «faltan hojas»; con la fecha pasada, sí falta su hoja.
 * Devuelve { jornadas, descansan, aplazados: {jornada: [{local, local_id, visitante, visitante_id, fecha}]}, avisos, errores, textos }.
 */
function jornadasDelGrupo({ clave, equipos, juegos, aplazados = [], hoy = hoyMadrid() }) {
  const avisos = [], errores = [], textos = [];
  const eq = n => equipos.find(e => normEquipo(e.nombre) === normEquipo(n) || e.id === slug(n));
  const fechaEs = f => f.split('-').reverse().join('/');
  const vivos = {};
  for (const a of aplazados) {
    const L = eq(a.local), V = eq(a.visitante);
    if (!L || !V) { errores.push(`liga.aplazados: ${a.local} - ${a.visitante} no son equipos del ${clave}.`); continue; }
    if (!Number.isInteger(a.jornada) || a.jornada < 1) { errores.push(`liga.aplazados: ${clave} ${a.local} - ${a.visitante} sin jornada válida.`); continue; }
    if (a.fecha != null && !/^\d{4}-\d{2}-\d{2}$/.test(a.fecha)) { errores.push(`liga.aplazados: ${clave} ${a.local} - ${a.visitante}: fecha «${a.fecha}» (aaaa-mm-dd o null).`); continue; }
    const par = [L.id, V.id].sort().join('|');
    if (juegos.some(j => j.jornada === a.jornada && [j.local.id, j.visitante.id].sort().join('|') === par)) {
      avisos.push(`${clave} J${a.jornada}: ${L.nombre} - ${V.nombre} ya tiene hoja; se puede quitar de liga.aplazados.`);
      continue;
    }
    if (a.fecha && a.fecha <= hoy) continue;   // su fecha ya pasó y no hay hoja: falta su hoja, como la de cualquier otro
    (vivos[a.jornada] || (vivos[a.jornada] = [])).push({ local: L.nombre, local_id: L.id, visitante: V.nombre, visitante_id: V.id, fecha: a.fecha || null });
    textos.push(`${clave} J${a.jornada}: ${L.nombre} - ${V.nombre}, aplazado (${a.fecha ? `nueva fecha ${fechaEs(a.fecha)}` : 'sin fecha'}).`);
  }
  const jornadas = [...new Set(juegos.map(j => j.jornada))].sort((a, b) => a - b);
  const descansan = {}, enJornada = {};
  const plazas = Math.floor(equipos.length / 2) * 2;
  for (const jn of jornadas) {
    const ap = vivos[jn] || [];
    const juegan = new Set(juegos.filter(j => j.jornada === jn).flatMap(j => [j.local.id, j.visitante.id]));
    const aplazan = new Set(ap.flatMap(a => [a.local_id, a.visitante_id]));
    const fuera = equipos.filter(e => !juegan.has(e.id) && !aplazan.has(e.id)).map(e => e.nombre);
    if (juegan.size + aplazan.size !== plazas)
      avisos.push(`${clave} J${jn}: faltan hojas (juegan ${juegan.size} de ${plazas - aplazan.size} equipos${ap.length ? `; ${ap.length} partido(s) aplazado(s) aparte` : ''}).`);
    if (fuera.length) descansan[jn] = fuera;
    if (ap.length) enJornada[jn] = ap;
  }
  return { jornadas, descansan, aplazados: enJornada, avisos, errores, textos };
}

/** Validación de sumas de las hojas leídas: error en los grupos nuestros (G1/G2), aviso en los ajenos (D183).
 *  `excepciones` (liga.excepciones_sumas de temporadas.json): descuadres de origen que Iván acepta hoja a hoja. Cada una
 *  casa con UN error exacto ({fichero, equipo, campo, suma, total}; el fichero lleva el hash de su contenido) y lo pasa a
 *  aviso; nada más cambia. Primera: la falta sin jugador de Craps en la J7 de G2 (Iván, 29/11/2026). */
function validarPartidos(partidos, excepciones = []) {
  const errores = [], avisos = [];
  const aceptada = e => excepciones.find(x => e === `${x.fichero}: ${x.equipo}: la suma de ${x.campo} por jugador (${x.suma}) no es el total (${x.total}).`);
  for (const p of partidos) for (const e of validarSumas(p.hoja)) {
    const x = !p.grupo.ajeno && aceptada(e);
    if (p.grupo.ajeno) avisos.push(`Liga ${p.grupo.clave}: ${e}`);
    else if (x) avisos.push(`Liga ${p.grupo.clave}: ${e} Aceptado por excepción (${x.autorizado_por}: ${x.motivo}).`);
    else errores.push(e);
  }
  return { errores, avisos };
}

function construir(temporada, { hoy = hoyMadrid() } = {}) {
  const ctx = contexto(temporada);
  const cfgLiga = ctx.cfg.liga;
  const errores = [], avisos = [], aplazadosTexto = [];
  if (!cfgLiga) throw new Error(`temporadas.json no tiene "liga" para ${temporada}.`);

  const { partidos, errores: eLectura } = leerFuentes(temporada, ctx);
  errores.push(...eLectura);
  // En los grupos ajenos (D183) una hoja descuadrada en origen (la FBM) es un aviso: no puede parar la publicación de G1 y G2.
  const v = validarPartidos(partidos, cfgLiga.excepciones_sumas || []);
  errores.push(...v.errores); avisos.push(...v.avisos);
  // Sanciones de la oficial (D208): un equipo o grupo que no existe para la publicación.
  const sanc = sancionesLiga(cfgLiga.sanciones, ctx.grupos);
  errores.push(...sanc.errores);

  // Resultados oficiales SIN HOJA de los grupos ajenos (fuentes_fbm/<temporada>/resultados_sin_hoja.csv, fuera de git): un
  // partido con marcador y sin filas por jugador, o una incomparecencia (20-0). Solo van a lo privado (Supabase, con sesión).
  const sh = jornadasAjenas.leerSinHoja(temporada, ctx.grupos);
  errores.push(...sh.errores);
  const sinHoja = [];
  for (const e of sh.entradas) {
    const g = ctx.grupos[e.grupo], eq = n => g.equipos.get(normEquipo(n));
    if (!g.ajeno) { errores.push(`${jornadasAjenas.SIN_HOJA}: ${e.grupo} ${e.local} - ${e.visitante} es de un grupo nuestro; sus incomparecencias van en temporadas.json (D74).`); continue; }
    if (!eq(e.local) || !eq(e.visitante)) { errores.push(`${jornadasAjenas.SIN_HOJA}: ${e.local} - ${e.visitante} no son equipos del ${e.grupo}.`); continue; }
    sinHoja.push({ ...e, g });
  }

  // Un equipo no puede jugar dos veces en la misma jornada, ni un partido repetirse.
  const vistos = new Map();
  const jugados = [...partidos.filter(p => p.jornada != null).map(p => ({ g: p.grupo.clave, j: p.jornada, eqs: [p.hoja.local, p.hoja.visitante], f: p.hoja.fichero })),
    ...sinHoja.map(e => ({ g: e.grupo, j: e.jornada, eqs: [e.local, e.visitante], f: `${jornadasAjenas.SIN_HOJA} (${e.local} - ${e.visitante})` }))];
  for (const p of jugados) for (const n of p.eqs) {
    const k = `${p.g}|${p.j}|${normEquipo(n)}`;
    if (vistos.has(k)) errores.push(`${n} aparece dos veces en la jornada ${p.j} del ${p.g} (${vistos.get(k)} y ${p.f}).`);
    vistos.set(k, p.f);
  }

  const publico = {
    temporada, generado: new Date().toISOString().slice(0, 10),
    clasificacion_estado: AVISO_CLASIFICACION,
    puntuacion: { victoria: cfgLiga.puntos_victoria, derrota: cfgLiga.puntos_derrota, incomparecencia: 'los puntos del equipo que no se presenta se toman de la clasificación oficial (D74)', perder_por_sancion: '20-0', fuente: 'Bases reguladoras de los 47 JDM, deportes de equipo, 2.10.1 Baloncesto' },
    fuente: 'Hojas de estadística de la app Afición FBM (resultado = suma de los puntos de cada equipo). Sólo datos por equipo.',
    grupos: {},
  };
  const privado = [];
  // Los grupos ajenos (D183, D184) van solo a lo PRIVADO (Supabase, con sesión): sus partidos por jugador en `privado` y su
  // clasificación calculada en `ajenos`. Nunca a `publico` (data/liga_<temporada>.json, GitHub Pages). La jornada, del nombre de la copia o de data/jornadas_grupos_ajenos_<temporada>.json (D186).
  const ajenos = {};
  for (const g of Object.values(ctx.grupos)) {
    const mios = partidos.filter(p => p.grupo === g);
    const juegos = mios.map(p => {
      const h = p.hoja, [l, v] = h.equipos;
      const eq = n => g.equipos.get(normEquipo(n));
      const apl = aplazadoDe(ctx.cfg, g, h.local, h.visitante);
      const fechaPartido = (p.propio && g.fechasNuestro && g.fechasNuestro[p.jornada])
        || (apl && apl.jornada === p.jornada && apl.fecha && apl.fecha <= hoy && apl.fecha) || g.fechas[p.jornada] || null;
      const j = { jornada: p.jornada, fecha: fechaPartido, local: eq(h.local), visitante: eq(h.visitante), pl: l.totales.pts, pv: v.totales.pts, nuestro: p.propio,
        est: { local: estEquipo(l.totales), visitante: estEquipo(v.totales) } };
      if (j.pl === j.pv) errores.push(`${h.fichero}: empate ${j.pl}-${j.pv}; en baloncesto hay prórroga, revisa la hoja.`);
      privado.push({ grupo: g.clave, jornada: p.jornada, fecha: j.fecha, local: j.local.nombre, visitante: j.visitante.nombre, pl: j.pl, pv: j.pv, fichero: h.fichero, equipos: h.equipos.map((e, i) => ({ equipo: (i ? j.visitante : j.local).nombre, jugadores: e.jugadores, totales: e.totales })) });
      return j;
    }).sort((a, b) => a.jornada - b.jornada || a.local.nombre.localeCompare(b.local.nombre, 'es'));

    // Sin hoja (solo grupos ajenos): cuenta con su marcador oficial; la incomparecencia, como en D74 (gana el que se presenta y
    // los puntos del que no, de la oficial), pero con el 20-0 oficial en los puntos a favor y en contra.
    for (const e of sinHoja.filter(x => x.g === g)) {
      const eq = n => g.equipos.get(normEquipo(n));
      const j = { jornada: e.jornada, fecha: e.fecha, local: eq(e.local), visitante: eq(e.visitante), pl: e.pl, pv: e.pv, nuestro: false, sinHoja: e.motivo };
      if (e.motivo === 'incomparecencia') Object.assign(j, { incomp: true, no_presentado: eq(e.no_presentado).id, pts_np: e.pts_no_presentado });
      juegos.push(j);
      privado.push({ grupo: g.clave, jornada: e.jornada, fecha: e.fecha, local: j.local.nombre, visitante: j.visitante.nombre, pl: e.pl, pv: e.pv, fichero: null, sin_hoja: e.motivo, equipos: [] });
    }

    for (const ic of (cfgLiga.incomparecencias || []).filter(i => i.grupo === g.clave)) {
      const eq = n => g.equipos.get(normEquipo(n));
      const L = eq(ic.local), V = eq(ic.visitante), NP = eq(ic.no_presentado);
      if (!L || !V || !NP || ![L, V].includes(NP)) { errores.push(`Incomparecencia mal anotada en ${g.clave} J${ic.jornada}: ${JSON.stringify(ic)}`); continue; }
      if (juegos.some(j => j.jornada === ic.jornada && [j.local.id, j.visitante.id].some(i => [L.id, V.id].includes(i)))) errores.push(`${g.clave} J${ic.jornada}: ${L.nombre} - ${V.nombre} figura como incomparecencia y también tiene hoja.`);
      juegos.push({ jornada: ic.jornada, fecha: g.fechas[ic.jornada] || null, local: L, visitante: V, pl: null, pv: null, incomp: true, no_presentado: NP.id });
    }
    juegos.sort((a, b) => a.jornada - b.jornada || a.local.nombre.localeCompare(b.local.nombre, 'es'));
    const equipos = [...g.equipos.values()];
    const tabla = clasificar(equipos, juegos, cfgLiga, (cfgLiga.puntos_oficiales || {})[g.clave], sanc.porGrupo[g.clave]);
    if (g.ajeno) {
      ajenos[g.clave] = { nombre: g.nombre, clasificacion: tabla.map((x, i) => ({ pos: i + 1, equipo: x.nombre, nuestro: false, pj: x.pj, g: x.g, p: x.p, pf: x.pf, pc: x.pc,
        pts: x.pts_pendiente ? null : x.pts, ...(x.sanc ? { sanc: x.sanc } : {}), ...(x.np ? { pts_fuente: x.pts_fuente || 'pendiente de la oficial' } : {}) })) };
      continue;
    }
    const jg = jornadasDelGrupo({ clave: g.clave, equipos, juegos, aplazados: (cfgLiga.aplazados || []).filter(a => a.grupo === g.clave), hoy });
    errores.push(...jg.errores); avisos.push(...jg.avisos); aplazadosTexto.push(...jg.textos);
    const { jornadas, descansan, aplazados } = jg;
    publico.grupos[g.clave] = {
      nombre: g.nombre, nuestro: g.nuestro, jornadas_cargadas: jornadas,
      clasificacion: tabla.map((x, i) => ({ pos: i + 1, id: x.id, equipo: x.nombre, nuestro: x.nuestro, pj: x.pj, g: x.g, p: x.p, pf: x.pf, pc: x.pc, dif: x.dif,
        pts: x.pts_pendiente ? null : x.pts, ...(x.sanc ? { sanc: x.sanc } : {}), ...(x.np ? { incomparecencias: x.np, pts_fuente: x.pts_fuente || 'pendiente de la oficial' } : {}) })),
      orden_provisional: tabla.some(x => x.pts_pendiente) || undefined,
      // Cada partido con su id (página /liga/<temporada>/partido/<id>, D129) y, si hay hoja, los totales POR EQUIPO.
      resultados: juegos.map(j => {
        const base = { id: idPartido(g.clave, j.jornada, j.local.id, j.visitante.id), jornada: j.jornada, fecha: j.fecha, local: j.local.nombre, local_id: j.local.id, visitante: j.visitante.nombre, visitante_id: j.visitante.id };
        return j.incomp
          ? { ...base, incomparecencia: true, no_presentado: (j.no_presentado === j.local.id ? j.local : j.visitante).nombre }
          : { ...base, pl: j.pl, pv: j.pv, ...(j.est ? { est: j.est } : {}) };
      }),
      descansan,
      ...(Object.keys(aplazados).length ? { aplazados } : {}),
      equipos: Object.fromEntries(tabla.map(x => [x.id, { nombre: x.nombre, nuestro: x.nuestro, ...estadisticasEquipo(x) }])),
    };
  }
  for (const p of privado) avisos.push(...nombresRepetidos(p));
  // D132: nunca menos jornadas, hojas ni partidos que lo ya publicado (vale para liga.js, npm run jornada y db:liga).
  errores.push(...comprobarNoRetrocede(publico, temporada));
  // G3-G6 no son públicos: un aplazado suyo no tiene dónde salir.
  for (const a of (cfgLiga.aplazados || []).filter(a => !publico.grupos[a.grupo])) errores.push(`liga.aplazados: ${a.grupo} no es G1 ni G2 (${a.local} - ${a.visitante}).`);
  return { publico, privado, ajenos, errores, avisos, aplazados: aplazadosTexto, fuentes: partidos.length };
}

module.exports = { construir, jornadasDelGrupo, aplazadoDe, corregirFechasMovidas, validarPartidos, nombresRepetidos, contexto, identificarHoja, jornadaPorFecha, grupoDe, clasificar, sancionesLiga, idPartido, publicadas, retrocesos, comprobarNoRetrocede };

if (require.main === module) {
  const args = process.argv.slice(2);
  const temporada = args.find(a => /^\d{4}-\d{2}$/.test(a)) || '2026-27';
  const r = construir(temporada);
  console.log(`Liga ${temporada}: ${r.fuentes} hojas.`);
  r.avisos.forEach(a => console.log('  ! ' + a));
  r.aplazados.forEach(a => console.log('  · ' + a));
  if (r.errores.length) { console.log('\nERRORES — no se ha escrito nada:'); r.errores.forEach(e => console.log('  X ' + e)); process.exit(1); }
  for (const [k, g] of Object.entries(r.publico.grupos)) {
    console.log(`\n${k} — ${g.nombre}`);
    g.clasificacion.forEach(x => console.log(`  ${String(x.pos).padStart(2)} ${x.equipo.padEnd(22)} PJ${x.pj} G${x.g} P${x.p} ${x.pf}-${x.pc} (${x.dif >= 0 ? '+' : ''}${x.dif}) ${x.pts} pts${x.nuestro ? '  <- nosotros' : ''}`));
  }
  if (args.includes('--dry')) { console.log('\n[dry] no se ha escrito nada.'); process.exit(0); }
  const out = path.join(ROOT, 'data', `liga_${temporada}.json`);
  fs.writeFileSync(out, JSON.stringify(r.publico, null, 1) + '\n', 'utf8');
  console.log(`\nEscrito ${path.relative(ROOT, out)}.`);
}
