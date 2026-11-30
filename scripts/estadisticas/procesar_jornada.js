/**
 * procesar_jornada.js — el comando semanal ("procesar jornada").
 *
 * Iván descarga las actas (Acta-Partido-<nº>.pdf, desde la web gesdeportiva.fbm.es, D106) y las hojas de
 * estadística (estadisticaPartido*.xlsx, desde la app Afición FBM) de la jornada, y opcionalmente el export
 * de asistencia de SportEasy (bilan_presence*.xlsx). Sin renombrar nada. Después:
 *
 *   npm run jornada                      (busca en ~/Downloads y en la carpeta de Drive de las hojas, D182)
 *   npm run jornada -- --desde <carpeta> (busca en otra carpeta en vez de Descargas; la de Drive se suma igual)
 *   npm run jornada -- --drive <carpeta> (otra ruta para la carpeta de Drive; también MACCABIS_HOJAS_DRIVE; --sin-drive la quita)
 *   npm run jornada -- --jornada N       (las hojas de liga donde no jugamos son de la jornada N)
 *   (G3-G6, D186: la jornada se deduce de las cabeceras, la última del grupo + 1 si el grupo entero encaja, y queda en
 *    data/jornadas_grupos_ajenos_<temporada>.json; jornadas_hojas.csv de la carpeta de Drive, solo para corregir y para
 *    partidos sin hoja o incomparecencias; si no encaja, la hoja se aparta y se avisa)
 *   npm run jornada -- --dry             (sólo dice qué haría)
 *   npm run jornada -- --no-interactivo  (para la rutina A automática, D66: ante cualquier duda PARA con código
 *                                        distinto de 0, deshace las copias y no escribe nada; sin ficheros
 *                                        nuevos dice «Nada nuevo» y sale con 0 sin regenerar)
 *   npm run jornada -- --resumen <f.json> (deja el resultado en un JSON: estado, jornada, texto, motivo, faltan_nuestras)
 *   npm run jornada -- --hoy aaaa-mm-dd  (otro «hoy» para el aviso del lunes de hoja_nuestra.js; solo para ensayarlo)
 *   (Con --no-interactivo y «Nada nuevo», un lunes: si MdA o MdL jugaron el fin de semana y no hay su hoja, lo dice y lo deja
 *    en faltan_nuestras; la rutina A avisa a Iván. Un aplazado de G1/G2 apuntado en liga.aplazados sale «aplazado», no
 *    «faltan hojas».)
 *
 * Qué hace:
 *   0. Regenera data/calendario_<temporada>.json desde la tabla de eventos (D151: es una copia generada; la fuente es la
 *      tabla, que se cambia en Importar → Calendario). Si la tabla no responde, sigue con la copia que hay. Con
 *      --no-interactivo y «Nada nuevo», la deja como estaba (la rutina A no deja cambios sin publicar).
 *   1. Localiza los ficheros NUEVOS de la temporada (las actas por su fecha, las hojas por la
 *      etiqueta "26/27" de su título; de las hojas de OTROS equipos, D182/D183: el grupo sale de los equipos,
 *      nunca del nombre ni de la fecha de descarga; una hoja de otra temporada se aparta y se avisa) y los COPIA a fuentes_fbm/<temporada>/ con copia segura
 *      (nunca sobrescribe; si choca un nombre con contenido distinto, para y avisa). Los
 *      originales se quedan donde estaban. fuentes_fbm/ está fuera de git: los ficheros de la
 *      FBM nunca van al repositorio.
 *      - Un fichero cuyo CONTENIDO ya está en fuentes_fbm/<temporada>/ (mismo hash, en cualquier
 *        subcarpeta: hojas/, liga/, actas/, asistencia/) se DESCARTA y se dice cuál y por qué: las
 *        hojas de jornadas anteriores que siguen en Descargas no se vuelven a cargar como si fueran
 *        de la jornada pedida (23/10/2026).
 *      - Si una hoja no puede ser de la jornada a la que iría (la nuestra, por el calendario; las de
 *        liga, porque uno de sus equipos juega contra nosotros esa jornada o ya tiene hoja de esa
 *        jornada), PARA sin copiar nada y avisa. Si la hoja de liga se descargó (fecha del fichero) antes
 *        de que se jugara la jornada, solo AVISA (una copia puede traer la fecha antigua), salvo que haya
 *        otra señal de hoja vieja (ese partido ya cargado en otra jornada, o sin puntos): entonces PARA.
 *   2. Regenera data/season_<temporada>.json con todas las validaciones (puntos de la hoja =
 *      marcador del acta, parciales = marcador). Si algo no cuadra, NO escribe nada.
 *   3. Añade la temporada a data/index.json si aún no está (sin cambiar la de por defecto), recalcula la
 *      temporada en curso de la Historia (historia_club.json y personas.json, D137) y comprueba identidades
 *      (check:personas).
 *   4. Resume la jornada: resultados, anotadores y avisos.
 *
 * Publicar (commit + push de los dos JSON) es un paso aparte y explícito.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { copiaSegura } = require('../lib/copia_segura');
const { leerActa } = require('./leer_acta');
const { leerHoja } = require('./leer_hoja');
const liga = require('./liga');
const jornadasAjenas = require('./jornadas_ajenas');
const hojaNuestra = require('./hoja_nuestra');
const { normEquipo } = require('./util');
const CONFIG = require('./temporadas.json');

const ROOT = path.resolve(__dirname, '..', '..');
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const slug = x => normEquipo(x).replace(/ /g, '-').toLowerCase();
const J = j => 'J' + String(j).padStart(2, '0');

/** Hash de todos los ficheros ya cargados en la carpeta de la temporada (todas las subcarpetas). */
function hashesCargados(base) {
  const res = new Map();                                   // md5 -> ruta relativa a base
  const anda = dir => {
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) anda(p);
      else if (f.isFile() && !f.name.startsWith('~$')) res.set(md5(p), path.relative(base, p).replace(/\\/g, '/'));
    }
  };
  anda(base);
  return res;
}

/** Huella del CONTENIDO de una hoja (celdas de la primera pestaña): la misma hoja descargada dos veces no coincide byte a byte (D182). */
function huellaHoja(f) {
  const X = require('xlsx');
  const wb = X.readFile(f);
  return md5Texto(JSON.stringify(X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' })));
}
const md5Texto = t => crypto.createHash('md5').update(t).digest('hex');
const esXlsx = f => /\.xlsx$/i.test(f) && !path.basename(f).startsWith('~$');

/** Huellas de contenido de los .xlsx ya cargados en una carpeta de temporada (md5 de bytes -> ruta ya la da hashesCargados). */
function huellasCargadas(base) {
  const res = new Map();                                   // huella de contenido -> ruta relativa a base
  for (const rel of new Set(hashesCargados(base).values())) if (esXlsx(rel)) { try { res.set(huellaHoja(path.join(base, rel)), rel); } catch { /* ilegible: no cuenta */ } }
  return res;
}

/** Equipos (slug) que ya tienen hoja de cada jornada en fuentes_fbm/<temporada>/ (liga/ y hojas/), con el fichero. */
function hojasPorJornada(base, cfg) {
  const res = {};                                          // J02 -> Map(slug equipo -> fichero)
  const anota = (jor, equipo, f) => { (res[jor] || (res[jor] = new Map())).set(equipo, f); };
  for (const f of fs.existsSync(path.join(base, 'liga')) ? fs.readdirSync(path.join(base, 'liga')) : []) {
    const m = f.match(/^liga_(J\d+)_G\d+_(.+)_vs_(.+)_[0-9a-f]{8}\.xlsx$/i);
    if (m) { anota(m[1].toUpperCase(), m[2].toLowerCase(), 'liga/' + f); anota(m[1].toUpperCase(), m[3].toLowerCase(), 'liga/' + f); }
  }
  for (const f of fs.existsSync(path.join(base, 'hojas')) ? fs.readdirSync(path.join(base, 'hojas')) : []) {
    const m = f.match(/^estadisticaPartido_(J\d+)_([A-Z]+)_vs_(.+)_[0-9a-f]{8}\.xlsx$/i);
    if (m) { anota(m[1].toUpperCase(), slug(m[2]), 'hojas/' + f); anota(m[1].toUpperCase(), m[3].toLowerCase(), 'hojas/' + f); }
  }
  return res;
}

/**
 * Planifica qué copiar. Devuelve { plan, descartes }. Lanza un Error (sin haber copiado nada) si una hoja
 * no puede ser de la jornada a la que iría.
 *
 * @param o { temporada, desde, base, jornadaForzada, sinAsistencia, hoy, log, estricto }
 *   estricto: (--no-interactivo) lo que de normal solo se avisa y se deja pasar (un fichero que no se puede
 *   leer, una hoja de liga sin jornada, una hoja nuestra con varios partidos posibles) también lanza un Error.
 */
async function recoger(o) {
  const cfg = CONFIG[o.temporada];
  if (!cfg) throw new Error(`No hay configuración para ${o.temporada}.`);
  const RECURSIVO = [].concat(o.recursivo || []);
  const DIRS = [].concat(o.desde), BASE = o.base || path.join(ROOT, cfg.carpeta);
  const log = o.log || console.log;
  const esNuestro = n => Object.values(cfg.nombres_club).flat().some(x => normEquipo(x) === normEquipo(n));
  for (const d of DIRS) if (!fs.existsSync(d)) throw new Error(`No existe la carpeta ${d}`);
  // Nombres de todas las carpetas juntos; si dos carpetas tienen un fichero con el mismo nombre, el segundo lleva la carpeta delante.
  const rutas = new Map();
  // Entra en las subcarpetas solo de las carpetas de o.recursivo (la de Drive; Descargas no, D182) (p. ej. respaldo_04112026\ de Drive, D182). Clave = nombre; si ya hay otro igual, la ruta entera.
  const anda = (d, raiz) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (RECURSIVO.some(r => path.resolve(r) === path.resolve(raiz)) && !e.name.startsWith('.')) anda(p, raiz); continue; }
      if (!e.isFile()) continue;
      rutas.set(rutas.has(e.name) ? p : e.name, p);
    }
  };
  for (const d of DIRS) anda(d, d);
  const todos = [...rutas.keys()];
  const ruta = f => rutas.get(f);
  const plan = [], descartes = [], avisos = [];
  const cargados = hashesCargados(BASE);
  const yaEnJornada = hojasPorJornada(BASE, cfg);
  const huellas = {}, enPlanContenido = new Map();   // huellas de contenido de lo ya cargado (carga perezosa)
  const enPlan = new Map();                                // md5 -> origen (duplicados dentro de la propia carpeta)
  const ajenas = { manifiesto: null, datos: null, nuevos: [] };   // jornada de las hojas de G3-G6 (D186), carga perezosa
  const descarta = (origen, motivo) => { descartes.push({ origen, motivo }); log(`  = ${origen}: ${motivo}`); };
  const duda = msg => { if (o.estricto) throw new Error(msg); log(`  ! ${msg}`); };
  const aviso = msg => { avisos.push(msg); log(`  ! ${msg}`); };    // ni con --no-interactivo para
  /** true si el fichero ya está cargado (o ya va en el plan) y se ha descartado. */
  const repetido = (f, que) => {
    const h = md5(ruta(f));
    if (cargados.has(h)) { descarta(f, `${que} ya cargada como ${cfg.carpeta}/${cargados.get(h)} (mismo contenido): no se vuelve a copiar.`); return true; }
    if (enPlan.has(h)) { descarta(f, `${que} es idéntica a "${enPlan.get(h)}" de la misma carpeta: se copia una sola vez.`); return true; }
    if (esXlsx(f)) {                                       // misma hoja reexportada: bytes distintos, mismo contenido
      let c = null; try { c = huellaHoja(ruta(f)); } catch { /* ilegible: lo dirá quien la lea */ }
      if (c) {
        const previas = huellas.previas || (huellas.previas = huellasCargadas(BASE));
        if (previas.has(c)) { descarta(f, `${que} ya cargada como ${cfg.carpeta}/${previas.get(c)} (mismo contenido de hoja, descargada de nuevo): no se vuelve a copiar.`); return true; }
        if (enPlanContenido.has(c)) { descarta(f, `${que} es la misma hoja que "${enPlanContenido.get(c)}" de las carpetas de entrada: se copia una sola vez.`); return true; }
        enPlanContenido.set(c, f);
      }
    }
    enPlan.set(h, f);
    return false;
  };

  // Actas: por su fecha (dentro de la temporada) y porque juegue uno de nuestros equipos.
  for (const f of todos.filter(f => /^Acta-Partido-\d+( \(\d+\))?\.pdf$/i.test(path.basename(f)))) {
    let a;
    try { a = await leerActa(ruta(f)); } catch (e) { duda(`${f}: no se puede leer (${e.message})`); continue; }
    if (!a.fecha || a.fecha < cfg.inicio) continue;
    if (!esNuestro(a.equipoA) && !esNuestro(a.equipoB)) continue;
    if (repetido(f, `acta ${a.num} (${a.fecha})`)) continue;
    plan.push({ origen: f, ruta: ruta(f), destino: 'actas', nombre: `Acta-Partido-${a.num}.pdf`, que: `acta ${a.num} (${a.fecha})` });
  }

  // Hojas: por la etiqueta de temporada del título ("... - FBM - 26/27"). El NOMBRE del fichero no
  // cuenta (la FBM lo llama estadisticaPartido_<fechaDeDescarga>.xlsx, con sufijos " 1", "_1", " (1)"):
  // equipo, rival y local/visitante salen de la cabecera y el partido, del calendario.
  const calendario = cfg.calendario.filter(c => c.formato === 'json' && fs.existsSync(path.join(ROOT, c.fichero)))
    .flatMap(c => JSON.parse(fs.readFileSync(path.join(ROOT, c.fichero), 'utf8')).partidos);
  const fechaDescarga = f => fs.statSync(ruta(f)).mtime.toISOString().slice(0, 10);
  const yaTiene = (jor, equipo) => (yaEnJornada[jor] || new Map()).get(slug(equipo));
  const reserva = (jor, equipo, f) => { (yaEnJornada[jor] || (yaEnJornada[jor] = new Map())).set(slug(equipo), f + ' (en esta misma carpeta)'); };
  const partidosLiga = (fs.existsSync(path.join(BASE, 'liga')) ? fs.readdirSync(path.join(BASE, 'liga')) : [])
    .map(f => f.match(/^liga_(J\d+)_G\d+_(.+)_vs_(.+)_[0-9a-f]{8}\.xlsx$/i))
    .filter(Boolean).map(m => ({ jornada: m[1].toUpperCase(), local: m[2].toLowerCase(), visitante: m[3].toLowerCase(), fichero: 'liga/' + m[0] }));

  for (const f of todos.filter(f => /^estadisticaPartido.*\.xlsx$/i.test(path.basename(f)) && !path.basename(f).startsWith('~$'))) {
    // Partidos de liga donde NO jugamos (D73): copia segura a liga/, con la jornada y el grupo en el nombre.
    // Los datos por jugador de esas hojas son de terceros: sólo van a Supabase, nunca al repositorio.
    let id;
    try { id = liga.identificarHoja(o.temporada, ruta(f)); } catch (e) { id = null; }

    // Hoja de otra temporada (D182): se aparta sin procesar y se avisa. La temporada sale de la etiqueta de la cabecera, nunca del
    // nombre ni de la fecha de descarga. (La 25/26 quedó fuera de alcance: la app no ofrece sus datos.)
    if (id && id.hoja.etiqueta && id.hoja.etiqueta !== cfg.etiqueta_fbm) {
      aviso(`${f} (${id.hoja.local} - ${id.hoja.visitante}): la cabecera dice la temporada ${id.hoja.etiqueta}, no la ${cfg.etiqueta_fbm}. Se aparta sin procesar.`);
      continue;
    }

    // Hoja de liga de 26/27 donde no jugamos (G1/G2 por el calendario; G3-G5 por el mapa de grupos_fase.json, D183):
    if (id && id.etiquetaOk && !id.nuestro && !id.grupo) {
      aviso(`${f} (${id.hoja.local} - ${id.hoja.visitante}): sus equipos no están en ningún grupo conocido (falta el mapa equipo→grupo en scripts/estadisticas/grupos_fase.json). No se copia; sigue en la carpeta.`);
      continue;
    }
    if (id && id.etiquetaOk && !id.nuestro) {
      const que = `hoja de liga ${id.grupo.clave} ${id.hoja.local} - ${id.hoja.visitante}`;
      if (repetido(f, que)) continue;
      if (id.grupo.ajeno) {
        // Sin calendario (D186): la jornada sale de --jornada, del registro (jornadas_hojas.csv en la carpeta de Drive: solo
        // correcciones, partidos sin hoja e incomparecencias) o, si el partido ya estaba, de data/jornadas_grupos_ajenos_<temporada>.json.
        // Sin ninguna, se DEDUCE de las cabeceras (16/11/2026): la última jornada del grupo + 1, y solo si el grupo entero
        // encaja (ver `deducirAjenas`); si no, la hoja se aparta (no se copia, sigue en la carpeta) y se avisa.
        const { local, visitante } = id.hoja, g = id.grupo.clave;
        if (!ajenas.manifiesto) {
          ajenas.manifiesto = jornadasAjenas.leerManifiesto(ruta(jornadasAjenas.MANIFIESTO), id.ctx.grupos);
          ajenas.manifiesto.errores.forEach(duda);
          ajenas.datos = jornadasAjenas.leer(o.temporada);
        }
        const enReg = jornadasAjenas.enManifiesto(ajenas.manifiesto.entradas, path.basename(f), g, local, visitante);
        if (enReg && (enReg.grupo !== g || normEquipo(enReg.local) !== normEquipo(local) || normEquipo(enReg.visitante) !== normEquipo(visitante)))
          duda(`${f}: ${jornadasAjenas.MANIFIESTO} (línea ${enReg.linea}) dice ${enReg.grupo} ${enReg.local} - ${enReg.visitante}, pero la hoja es ${g} ${local} - ${visitante}.`);
        // Una incomparecencia apuntada en el registro manda sobre la hoja que la FBM genera igualmente para ese partido, con el
        // bloque del que no se presentó vacío (D29: una incomparecencia no genera hoja; G4 J7, 30/11/2026, D206): la hoja se
        // aparta con aviso y vale la línea del registro. Una hoja con jugadores en los dos bloques contradice al registro: duda.
        if (enReg && enReg.sinHoja) {
          const s = enReg.sinHoja, vacio = id.hoja.equipos.find(e => !e.jugadores.length);
          if (s.motivo === 'incomparecencia' && vacio) {
            aviso(`${f} (${g} ${local} - ${visitante}): ${jornadasAjenas.MANIFIESTO} (línea ${enReg.linea}) lo apunta como incomparecencia de ${s.no_presentado} y la hoja de la FBM trae vacío el bloque de ${vacio.nombre}: no se carga la hoja; vale el registro.`);
          } else {
            duda(`${f} (${g} ${local} - ${visitante}): ${jornadasAjenas.MANIFIESTO} (línea ${enReg.linea}) lo apunta como ${s.motivo === 'incomparecencia' ? 'incomparecencia' : 'partido sin hoja'}, pero la hoja trae jugadores de los dos equipos. Decide cuál vale; no se copia.`);
          }
          continue;
        }
        const enDatos = jornadasAjenas.buscar(ajenas.datos, g, local, visitante);
        const jor = o.jornadaForzada || (enReg && enReg.grupo === g ? enReg.jornada : null) || (enDatos ? enDatos.jornada : null);
        if (jor && enDatos && enDatos.jornada !== jor)
          duda(`${f} (${g} ${local} - ${visitante}): ${path.basename(jornadasAjenas.fichero(o.temporada))} lo tiene en la ${J(enDatos.jornada)}, no en la ${J(jor)}.`);
        if (jor && !enDatos) {
          const choca = [...ajenas.datos.partidos, ...ajenas.nuevos].find(p => p.grupo === g && p.jornada === jor && [p.local, p.visitante].some(n => [local, visitante].some(m => normEquipo(n) === normEquipo(m))));
          if (choca) duda(`${f} (${g} ${local} - ${visitante}) no puede ser de la ${J(jor)}: ${choca.local} - ${choca.visitante} ya es de esa jornada.`);
        }
        if (!jor) {
          (ajenas.porDeducir || (ajenas.porDeducir = [])).push({ f, g, local, visitante, grupo: id.grupo, md5: md5(ruta(f)), ruta: ruta(f) });
          continue;
        }
        const jorA = J(jor);
        const nombre = `liga_${jorA}_${g}_${slug(local)}_vs_${slug(visitante)}_${md5(ruta(f)).slice(0, 8)}.xlsx`;
        const registro = jor && !enDatos ? { grupo: g, jornada: jor, local, visitante, hoja: nombre, comprobado: true } : null;
        if (registro) ajenas.nuevos.push(registro);
        plan.push({ origen: f, ruta: ruta(f), destino: 'liga', nombre, registro,
          que: `liga ${g} (${id.grupo.nombre})${jor ? ' ' + jorA : ', jornada sin asignar'}: ${local} - ${visitante}` });
        continue;
      }
      // La hoja de un aplazado (liga.aplazados) es de su jornada, no de la última jugada.
      const aplazado = liga.aplazadoDe(cfg, id.grupo, id.hoja.local, id.hoja.visitante);
      const jor = o.jornadaForzada || (aplazado && aplazado.jornada) || liga.jornadaPorFecha(id.grupo, o.hoy);
      if (!jor) { duda(`${f}: no sé de qué jornada es (usa --jornada N).`); continue; }
      const como = o.jornadaForzada ? `--jornada ${jor}` : `la jornada ${jor}, la última jugada del ${id.grupo.clave}`;
      // La hoja no puede ser de esa jornada si: uno de los dos juega contra nosotros esa jornada (calendario),
      // uno de los dos ya tiene hoja de esa jornada, o se descargó antes de que se jugara.
      const nuestroDia = calendario.find(c => c.equipo === id.grupo.nuestro && c.fase === 'liga' && c.jornada === jor && !c.descansa);
      for (const eq of [id.hoja.local, id.hoja.visitante]) {
        if (nuestroDia && nuestroDia.rival && normEquipo(nuestroDia.rival) === normEquipo(eq))
          throw new Error(`${f} (${id.hoja.local} - ${id.hoja.visitante}) no puede ser de la ${J(jor)}: según el calendario, ${eq} juega contra ${id.grupo.nuestro} en la ${J(jor)} (${como}). ¿Es de otra jornada? Indícala con --jornada N o quítala de la carpeta.`);
        const ya = yaTiene(J(jor), eq);
        if (ya) throw new Error(`${f} (${id.hoja.local} - ${id.hoja.visitante}) no puede ser de la ${J(jor)}: ${eq} ya tiene hoja de esa jornada (${ya}) (${como}). ¿Es de otra jornada? Indícala con --jornada N o quítala de la carpeta.`);
      }
      // La fecha de descarga es la de modificación del fichero: una hoja copiada de otra carpeta puede traer una fecha
      // antigua. Sola solo avisa; para si además hay otra señal de hoja vieja: el mismo partido ya está cargado en otra
      // jornada (una reexportación) o la hoja no tiene puntos (se bajó antes de jugarse).
      const fechaJ = id.grupo.fechas[jor];
      if (fechaJ && fechaDescarga(f) < fechaJ) {
        const fecha = `se descargó el ${fechaDescarga(f)} y esa jornada se jugó el ${fechaJ}`;
        const mismo = partidosLiga.find(p => p.local === slug(id.hoja.local) && p.visitante === slug(id.hoja.visitante));
        const senal = mismo ? `ese partido ya está cargado en la ${mismo.jornada} (${mismo.fichero})`
          : id.hoja.equipos.every(e => !e.totales.pts) ? 'la hoja no tiene puntos (el partido no se había jugado)' : null;
        if (senal) throw new Error(`${f} (${id.hoja.local} - ${id.hoja.visitante}) no puede ser de la ${J(jor)}: ${fecha} y ${senal} (${como}). ¿Es de otra jornada? Indícala con --jornada N o quítala de la carpeta.`);
        aviso(`${f} (${id.hoja.local} - ${id.hoja.visitante}): según la fecha del fichero ${fecha}, pero no hay otra señal de que sea vieja (¿copiada con su fecha antigua?): se carga como ${J(jor)}.`);
      }
      reserva(J(jor), id.hoja.local, f); reserva(J(jor), id.hoja.visitante, f);
      const nombre = `liga_${J(jor)}_${id.grupo.clave}_${slug(id.hoja.local)}_vs_${slug(id.hoja.visitante)}_${md5(ruta(f)).slice(0, 8)}.xlsx`;
      plan.push({ origen: f, ruta: ruta(f), destino: 'liga', nombre, que: `liga ${id.grupo.clave} ${J(jor)}${o.jornadaForzada ? '' : ' (inferida por fecha)'}: ${id.hoja.local} - ${id.hoja.visitante}` });
      continue;
    }
    let h;
    try { h = leerHoja(ruta(f)); } catch (e) { duda(`${f}: no se puede leer (${e.message})`); continue; }
    if (!h.titulo.includes(cfg.etiqueta_fbm)) {
      aviso(`${f} (${h.local} - ${h.visitante}): la cabecera no es de la temporada ${cfg.etiqueta_fbm}. Se aparta sin procesar.`);
      continue;
    }
    const rival = h.esLocal ? h.visitante : h.local;
    const que = `hoja ${h.titulo.replace(/^Estadísticas - /, '').replace(/ - SenMas.*$/, '')}`;
    if (repetido(f, que)) continue;
    const cal = calendario.filter(c => c.equipo === h.equipo && !c.descansa && c.local === h.esLocal && normEquipo(c.rival) === normEquipo(rival));
    if (cal.length !== 1) duda(`${f}: ${h.equipo} ${h.esLocal ? 'en casa' : 'fuera'} contra ${rival}: ${cal.length} partidos posibles en el calendario (se copia igualmente; el pipeline decidirá).`);
    if (cal.length === 1 && o.jornadaForzada && cal[0].jornada !== o.jornadaForzada)
      throw new Error(`${f} (${h.equipo} contra ${rival}) es de la ${J(cal[0].jornada)} según el calendario, no de la ${J(o.jornadaForzada)} pedida con --jornada. Quítala de la carpeta o procesa esa jornada aparte.`);
    if (cal.length === 1) {
      const ya = yaTiene(J(cal[0].jornada), h.equipo);
      if (ya) throw new Error(`${f} (${h.equipo} contra ${rival}, ${J(cal[0].jornada)}): ${h.equipo} ya tiene hoja de esa jornada (${ya}) y esta es distinta. Decide cuál vale; no se copia nada.`);
      reserva(J(cal[0].jornada), h.equipo, f);
    }
    const jor = cal.length === 1 ? J(cal[0].jornada) : 'J--';
    const nombre = `estadisticaPartido_${jor}_${h.equipo}_vs_${slug(rival)}_${md5(ruta(f)).slice(0, 8)}.xlsx`;
    plan.push({ origen: f, ruta: ruta(f), destino: 'hojas', nombre, que });
  }

  // Hojas de G3-G6 sin jornada en el registro ni en los datos: se deduce de las cabeceras, grupo a grupo (16/11/2026).
  for (const r of deducirAjenas(ajenas)) {
    if (r.error) { aviso(r.error); continue; }
    const nombre = `liga_${J(r.jornada)}_${r.g}_${slug(r.local)}_vs_${slug(r.visitante)}_${r.md5.slice(0, 8)}.xlsx`;
    const registro = { grupo: r.g, jornada: r.jornada, local: r.local, visitante: r.visitante, hoja: nombre, comprobado: true };
    ajenas.nuevos.push(registro);
    plan.push({ origen: r.f, ruta: r.ruta, destino: 'liga', nombre, registro,
      que: `liga ${r.g} (${r.grupo.nombre}) ${J(r.jornada)} (deducida de las cabeceras): ${r.local} - ${r.visitante}` });
  }

  // Asistencia: el export de SportEasy más reciente modificado desde el inicio de temporada.
  const bilan = o.sinAsistencia ? undefined : todos.filter(f => /^bilan_presence.*\.xlsx$/i.test(path.basename(f)) && !path.basename(f).startsWith('~$'))
    .map(f => ({ f, t: fs.statSync(ruta(f)).mtime })).filter(x => x.t.toISOString().slice(0, 10) >= cfg.inicio)
    .sort((a, b) => b.t - a.t)[0];
  if (bilan && !repetido(bilan.f, 'asistencia de SportEasy'))
    plan.push({ origen: bilan.f, ruta: ruta(bilan.f), destino: 'asistencia', nombre: `bilan_presence_${bilan.t.toISOString().slice(0, 10)}_${md5(ruta(bilan.f)).slice(0, 8)}.xlsx`, que: 'asistencia de SportEasy' });

  // Partidos SIN HOJA con resultado oficial (G3-G6): las líneas del registro de descargas con marcador y motivo («sin hoja» o
  // «incomparecencia») que aún no están en fuentes_fbm/<temporada>/resultados_sin_hoja.csv. El marcador va solo ahí (fuera
  // de git) y a Supabase; en data/ queda el hueco, sin marcador (D186).
  if (ruta(jornadasAjenas.MANIFIESTO)) {
    const grupos = liga.contexto(o.temporada).grupos;
    if (!ajenas.manifiesto) {
      ajenas.manifiesto = jornadasAjenas.leerManifiesto(ruta(jornadasAjenas.MANIFIESTO), grupos);
      ajenas.manifiesto.errores.forEach(duda);
      ajenas.datos = jornadasAjenas.leer(o.temporada);
    }
    const ya = jornadasAjenas.leerSinHoja(o.temporada, grupos, path.join(BASE, jornadasAjenas.SIN_HOJA));
    ya.errores.forEach(duda);
    for (const e of ajenas.manifiesto.entradas.filter(x => x.sinHoja)) {
      const s = e.sinHoja;
      if (!grupos[s.grupo] || !grupos[s.grupo].ajeno) { duda(`${jornadasAjenas.MANIFIESTO} (línea ${e.linea}): ${s.grupo} es un grupo nuestro; un partido sin hoja de G1/G2 no se apunta aquí.`); continue; }
      if (ya.entradas.some(y => jornadasAjenas.mismoCruce(y, s))) continue;
      const conHoja = ajenas.datos.partidos.find(p => jornadasAjenas.mismoCruce(p, s));
      if (conHoja) { duda(`${jornadasAjenas.MANIFIESTO} (línea ${e.linea}): ${s.local} - ${s.visitante} (${s.grupo} ${J(s.jornada)}) ya tiene hoja (${conHoja.hoja}).`); continue; }
      const choca = [...ajenas.datos.partidos, ...ajenas.nuevos].find(p => p.grupo === s.grupo && p.jornada === s.jornada && [p.local, p.visitante].some(n => [s.local, s.visitante].some(m => normEquipo(n) === normEquipo(m))));
      if (choca) { duda(`${jornadasAjenas.MANIFIESTO} (línea ${e.linea}): ${s.local} - ${s.visitante} no puede ser de la ${J(s.jornada)}: ${choca.local} - ${choca.visitante} ya es de esa jornada.`); continue; }
      plan.push({ origen: jornadasAjenas.MANIFIESTO, destino: 'sin_hoja', sinHoja: s,
        que: `liga ${s.grupo} ${J(s.jornada)}: ${s.local} - ${s.visitante}, ${s.motivo === 'incomparecencia' ? `incomparecencia de ${s.no_presentado}` : 'sin hoja'} (marcador oficial, solo a Supabase)` });
    }
  }
  return { plan, descartes, avisos, cfg, base: BASE };
}

/**
 * Jornada de las hojas nuevas de G3-G6 que no están en el registro ni en los datos, deducida de sus cabeceras (16/11/2026;
 * sustituye a apuntarlas al descargar). Por grupo: la jornada es la última del grupo en los datos + 1, y solo vale si TODO el
 * grupo encaja: ningún equipo juega dos veces en esa jornada (contando lo que ya está en ella: hojas del registro, partidos sin
 * hoja), ningún cruce se ha jugado ya y la jornada queda completa (con N equipos, N/2 partidos redondeando hacia abajo). Si algo
 * no encaja, no se deduce ninguna hoja de ese grupo: se apartan (no se copian, siguen en la carpeta) con un aviso por hoja que
 * dice por qué. Se resuelve apuntándola en jornadas_hojas.csv, o con --jornada N.
 * Devuelve [{ f, g, local, visitante, grupo, md5, ruta, jornada }] o [{ error }].
 */
function deducirAjenas(ajenas) {
  const pend = ajenas.porDeducir || [];
  if (!pend.length) return [];
  const datos = ajenas.datos || { partidos: [], jornadas: [] };
  const sinHoja = ((ajenas.manifiesto || {}).entradas || []).filter(e => e.sinHoja);
  const n = normEquipo, cruce = (a, b) => [n(a), n(b)].sort().join('|');
  const out = [];
  for (const g of [...new Set(pend.map(p => p.g))]) {
    const hojas = pend.filter(p => p.g === g), grupo = hojas[0].grupo;
    const ultima = Math.max(0, ...datos.partidos.filter(p => p.grupo === g).map(p => p.jornada));
    const jornada = ultima + 1;
    const ya = [...datos.partidos.filter(p => p.grupo === g && p.jornada === jornada),
      ...(ajenas.nuevos || []).filter(p => p.grupo === g && p.jornada === jornada),
      ...((datos.jornadas || []).find(j => j.grupo === g && j.jornada === jornada) || { huecos: [] }).huecos || [],
      ...sinHoja.filter(e => e.grupo === g && e.jornada === jornada)];
    // Doble vuelta (22 jornadas con 11 equipos): en la primera, un cruce ya jugado (en cualquier sentido) no encaja; en la
    // segunda, sí la vuelta (local cambiado), pero no un cruce ya jugado dos veces o con el mismo local.
    const jugadosG = datos.partidos.filter(p => p.grupo === g);
    const nEq = grupo.equipos ? grupo.equipos.size : 0, vuelta = nEq % 2 ? nEq : nEq - 1;
    const yaJugado = h => {
      const prev = jugadosG.filter(p => cruce(p.local, p.visitante) === cruce(h.local, h.visitante));
      if (!prev.length) return false;
      if (jornada <= vuelta || prev.length >= 2) return true;
      return prev.some(p => n(p.local) === n(h.local));
    };
    const motivos = new Map();
    const usa = new Map();
    for (const p of [...ya.map(x => ({ ...x, previo: true })), ...hojas]) for (const e of [p.local, p.visitante]) {
      if (!usa.has(n(e))) usa.set(n(e), []);
      usa.get(n(e)).push(p);
    }
    for (const h of hojas) {
      if (yaJugado(h)) motivos.set(h, `ese cruce ya se jugó en el ${g}`);
      const rep = [h.local, h.visitante].find(e => usa.get(n(e)).length > 1);
      if (rep && !motivos.has(h)) motivos.set(h, `${rep} juega más de un partido en la J${String(jornada).padStart(2, '0')}`);
    }
    const equipos = nEq;
    const partidos = ya.length + hojas.length, hacen = Math.floor(equipos / 2);
    const completo = partidos === hacen;
    if (!motivos.size && completo) { hojas.forEach(h => out.push({ ...h, jornada })); continue; }
    const general = !completo ? `la J${String(jornada).padStart(2, '0')} del ${g} tendría ${partidos} de ${hacen} partidos (¿falta alguna hoja o es de otra jornada?)` : 'otra hoja del grupo no encaja';
    for (const h of hojas) out.push({ error: `${h.f} (${g} ${h.local} - ${h.visitante}): no se deduce su jornada (${motivos.get(h) || general}). No se copia; sigue en la carpeta. Apúntala en jornadas_hojas.csv de la carpeta de Drive o usa --jornada N.` });
  }
  return out;
}

/**
 * Copia el plan con copia segura. Devuelve cuántos ficheros nuevos ha copiado. Si algo choca, lanza un Error.
 * Si se pasa o.copiados (array), anota ahí la ruta de cada copia nueva (para deshacerlas con --no-interactivo).
 */
function copiar(plan, o) {
  const log = o.log || console.log;
  let nuevos = 0;
  const sinHoja = plan.filter(p => p.destino === 'sin_hoja');
  for (const p of plan.filter(x => x.destino !== 'sin_hoja')) {
    const base = o.base;
    if (o.dry) { log(`  [dry] ${p.que}: ${p.origen} -> ${path.basename(base)}/${p.destino}/${p.nombre}`); continue; }
    const r = copiaSegura(p.ruta || path.join(o.desde, p.origen), path.join(base, p.destino), p.nombre);
    if (r.copiado) { nuevos++; log(`  + ${p.que}  (${p.nombre})`); if (o.copiados) o.copiados.push(r.destino); }
  }
  // Los resultados sin hoja, a fuentes_fbm/<temporada>/resultados_sin_hoja.csv (fuera de git). o.restaurar recibe el
  // contenido previo para deshacerlo si la jornada para (--no-interactivo).
  if (sinHoja.length) {
    if (o.dry) sinHoja.forEach(p => log(`  [dry] ${p.que} -> ${path.basename(o.base)}/${jornadasAjenas.SIN_HOJA}`));
    else {
      const r = jornadasAjenas.anotarSinHoja(o.temporada, sinHoja.map(p => p.sinHoja), liga.contexto(o.temporada).grupos, path.join(o.base, jornadasAjenas.SIN_HOJA));
      if (r.anotados) { nuevos += r.anotados; sinHoja.forEach(p => log(`  + ${p.que}`)); if (o.restaurar) o.restaurar.push({ fichero: r.fichero, previo: r.previo }); }
    }
  }
  return nuevos;
}

module.exports = { recoger, copiar, hashesCargados, hojasPorJornada, deducirAjenas };

if (require.main === module) {
  const args = process.argv.slice(2);
  const argVal = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const TEMPORADA = args.find(a => /^\d{4}-\d{2}$/.test(a)) || '2026-27';
  // Carpetas de entrada (D182): Descargas (o --desde) y la carpeta de Drive donde FolderSync deja las hojas del S21. Si la unidad
  // no está montada, avisa y sigue con la otra.
  const DRIVE = argVal('--drive', process.env.MACCABIS_HOJAS_DRIVE || 'I:\\Mi unidad\\Descargas aficion fbm');
  const DESDE = [argVal('--desde', path.join(os.homedir(), 'Downloads'))];
  if (!args.includes('--sin-drive')) {
    if (fs.existsSync(DRIVE)) DESDE.push(DRIVE);
    else console.log(`AVISO: la carpeta de Drive no está disponible (${DRIVE}): ¿Google Drive para Windows sin montar? Sigo solo con ${DESDE[0]}.`);
  }
  const DRY = args.includes('--dry');
  const NOINT = args.includes('--no-interactivo');          // rutina A automática (D66): ante cualquier duda, para
  const RESUMEN = argVal('--resumen', null);
  const JORNADA_FORZADA = +argVal('--jornada', 0) || null;   // jornada de las hojas de liga donde no jugamos (si no, la última con fecha <= hoy)
  const HOY = argVal('--hoy', null) || hojaNuestra.hoyMadrid();   // aaaa-mm-dd; --hoy solo para ensayar el aviso del lunes
  const copiados = [];                                       // copias nuevas de esta ejecución (se deshacen si para)
  const restaurar = [];                                      // ficheros de fuentes_fbm/ a los que se añadió algo ({ fichero, previo })
  // estado: 'nada' (sin ficheros nuevos), 'dry', 'lista' (escrita y lista para publicar) o 'parada' (con motivo).
  // avisos: lo que no para la jornada pero conviene que Iván vea (p. ej. una hoja con fecha de descarga antigua).
  // faltan_nuestras: con «Nada nuevo» un lunes, los partidos nuestros del fin de semana sin hoja (hoja_nuestra.js): la rutina avisa.
  const resumen = { temporada: TEMPORADA, dry: DRY, estado: null, nuevos: 0, jornada: null, texto: null, motivo: null, avisos: [], faltan_nuestras: [], copiados };
  const escribeResumen = () => { if (RESUMEN) fs.writeFileSync(RESUMEN, JSON.stringify(resumen, null, 1) + '\n', 'utf8'); };
  /**
   * Para con código 1. Con --no-interactivo deshace las copias de esta ejecución en fuentes_fbm/, para que la siguiente
   * vuelva a verlas como nuevas. Lo que ya se hubiera escrito en data/ lo limpia quien llama (git, rutina_a_publicar.ps1).
   */
  const para = (motivo, texto = `\nERROR: ${motivo}`) => {
    if (texto) console.error(texto);
    if (NOINT) for (const f of copiados.splice(0)) {
      try { fs.unlinkSync(f); console.error(`  (deshecha la copia ${path.relative(ROOT, f)})`); } catch (e) { console.error(`  NO se ha podido deshacer ${f}: ${e.message}`); }
    }
    if (NOINT) for (const r of restaurar.splice(0)) {
      try { if (r.previo == null) fs.unlinkSync(r.fichero); else fs.writeFileSync(r.fichero, r.previo, 'utf8'); console.error(`  (deshecho ${path.relative(ROOT, r.fichero)})`); }
      catch (e) { console.error(`  NO se ha podido deshacer ${r.fichero}: ${e.message}`); }
    }
    Object.assign(resumen, { estado: 'parada', motivo }); escribeResumen();
    process.exit(1);
  };

  (async () => {
    const { generar } = require('./generar_temporada');
    const cfg = CONFIG[TEMPORADA];
    if (!cfg) para(`No hay configuración para ${TEMPORADA}.`);
    const BASE = path.join(ROOT, cfg.carpeta);

    // 0. Calendario (D151): copia generada de la tabla de eventos, ANTES de usarlo (jornada, rival y local de cada hoja).
    const CAL = [path.join(ROOT, 'data', `calendario_${TEMPORADA}.json`), path.join(ROOT, 'plataforma', 'src', 'data', 'calendario.json')];
    const calPrevio = CAL.map(f => (fs.existsSync(f) ? fs.readFileSync(f) : null));
    if (!DRY && TEMPORADA === '2026-27') {
      try { console.log(execFileSync(process.execPath, [path.join(ROOT, 'plataforma', 'scripts', 'exportar_calendario.mjs')], { stdio: 'pipe', windowsHide: true }).toString().trim()); }
      catch (e) { console.log(String(e.stdout || e.message).trim() || 'Calendario: no se ha podido regenerar; se usa la copia que hay.'); }
    }
    const restaurarCalendario = () => CAL.forEach((f, i) => { if (calPrevio[i]) fs.writeFileSync(f, calPrevio[i]); });

    console.log(`Procesar jornada ${TEMPORADA}: buscando ficheros en ${DESDE.join(' y ')}${NOINT ? ' (no interactivo)' : ''}`);
    let plan, descartes;
    try {
      ({ plan, descartes, avisos: resumen.avisos } = await recoger({ temporada: TEMPORADA, desde: DESDE, recursivo: DESDE.includes(DRIVE) ? [DRIVE] : [], base: BASE, jornadaForzada: JORNADA_FORZADA, sinAsistencia: args.includes('--sin-asistencia'), estricto: NOINT }));
    } catch (e) { para(e.message, `\nERROR: ${e.message}\nNo se ha copiado nada.`); }
    if (descartes.length) console.log(`${descartes.length} fichero(s) descartado(s) por estar ya cargados.`);
    resumen.nuevos = plan.length;
    if (NOINT && !plan.length) {
      restaurarCalendario();
      console.log('\nNada nuevo: no hay ficheros nuevos de la temporada; no se regenera nada.');
      // Un lunes, ¿jugamos el fin de semana y falta nuestra hoja? (sin aviso si descansamos o el partido está aplazado)
      const cal = cfg.calendario.filter(c => c.formato === 'json' && fs.existsSync(path.join(ROOT, c.fichero)))
        .flatMap(c => JSON.parse(fs.readFileSync(path.join(ROOT, c.fichero), 'utf8')).partidos);
      const sf = path.join(ROOT, 'data', `season_${TEMPORADA}.json`);
      resumen.faltan_nuestras = hojaNuestra.faltanNuestras({ calendario: cal, season: fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : null, hoy: HOY, nombres: cfg.nombres_club });
      resumen.faltan_nuestras.forEach(f => console.log(`AVISO: ${f.texto}.`));
      resumen.estado = 'nada'; escribeResumen(); return;
    }
    let nuevos = 0;
    try { nuevos = copiar(plan, { base: BASE, dry: DRY, copiados, restaurar, temporada: TEMPORADA }); }
    catch (e) { para(e.message, `\nERROR: ${e.message}\nNo se ha tocado nada más.`); }
    if (!DRY) console.log(nuevos ? `${nuevos} fichero(s) nuevo(s) copiados a ${cfg.carpeta}/.` : 'No hay ficheros nuevos (ya estaban todos copiados).');
    // D186: la jornada de cada hoja nueva de G3-G6 queda en data/jornadas_grupos_ajenos_<temporada>.json (se publica con data/).
    const registros = plan.map(p => p.registro).filter(Boolean);
    if (registros.length) {
      if (DRY) console.log(`  [dry] ${registros.length} partido(s) de G3-G6 irían a ${path.relative(ROOT, jornadasAjenas.fichero(TEMPORADA))}.`);
      else console.log(`${jornadasAjenas.anotar(TEMPORADA, registros, liga.contexto(TEMPORADA).grupos)} partido(s) de G3-G6 anotados en ${path.relative(ROOT, jornadasAjenas.fichero(TEMPORADA))}.`);
    }
    // Y el hueco (sin marcador) de cada resultado sin hoja nuevo.
    const huecos = plan.filter(p => p.sinHoja).map(p => p.sinHoja);
    if (huecos.length && !DRY) console.log(`${jornadasAjenas.anotarHuecos(TEMPORADA, huecos, liga.contexto(TEMPORADA).grupos)} hueco(s) sin hoja anotados en ${path.relative(ROOT, jornadasAjenas.fichero(TEMPORADA))} (sin marcador).`);

    const antes = fs.existsSync(path.join(ROOT, 'data', `season_${TEMPORADA}.json`))
      ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `season_${TEMPORADA}.json`), 'utf8')) : { partidos: [], box: {} };
    // Con --no-interactivo se genera primero en seco: las dudas se miran antes de escribir nada.
    let r = await generar(TEMPORADA, { dry: DRY || NOINT });
    console.log(`\n${TEMPORADA}: ${r.fuentes.actas} actas y ${r.fuentes.hojas} hojas -> ${r.json.partidos.length} partidos, ${r.json.players.length} jugadores con estadísticas.`);
    r.avisos.forEach(a => console.log('  ! ' + a));
    if (r.errores.length) {
      console.log('\nERRORES — no se ha escrito nada:'); r.errores.forEach(e => console.log('  X ' + e));
      para(r.errores[0] + (r.errores.length > 1 ? ` (y ${r.errores.length - 1} error(es) más)` : ''), '');
    }
    r.enlaces.forEach(e => console.log(`  ✓ ${e.hoja} -> acta ${e.acta}, jornada ${e.pn}: ${e.acta === "PENDIENTE" ? "provisional" : "puntos de la hoja = marcador"} (${e.validado})`));

    // Resumen de lo nuevo
    const ya = new Set(antes.partidos.map(p => p.num));
    const nuevosP = r.json.partidos.filter(p => !ya.has(p.num));
    if (nuevosP.length) console.log('\nPartidos nuevos:');
    for (const p of nuevosP) {
      const box = r.json.box[p.pn + '_' + p.equipo] || [];
      const top = box.filter(f => f.pts > 0).slice(0, 3).map(f => `${f.display} ${f.pts}`).join(', ');
      console.log(`  ${p.fecha} ${p.hora || ''} ${p.pista || ''} · ${p.equipo} ${p.res === 'G' ? 'gana' : p.res === 'P' ? 'pierde' : '?'} ${p.pf}-${p.pc} a ${p.rival} (jornada ${p.pn})${top ? ' · ' + top : ''}${box.length ? '' : ' · SIN HOJA DE ESTADÍSTICA'}`);
    }

    // Partidos que cambian con esta ejecución (nuevos, o completados: el acta de un partido provisional, una hoja nueva).
    const clave = p => p.pn + '_' + p.equipo;
    const huella = (p, box) => JSON.stringify(p) + JSON.stringify((box || {})[clave(p)] || []);
    const previo = new Map(antes.partidos.map(p => [clave(p), huella(p, antes.box)]));
    const tocados = r.json.partidos.filter(p => previo.get(clave(p)) !== huella(p, r.json.box));
    if (NOINT) {
      const dudas = r.avisos.filter(a => /jornada desconocida|son nuestros|sin ganador conocido/.test(a));
      for (const p of tocados) if (!p.incomp && !(r.json.box[clave(p)] || []).length)
        dudas.push(`${p.equipo} ${p.fecha} contra ${p.rival}: falta la hoja de estadística (Afición FBM).`);
      // D66 exige el cuadre contra el acta: publicar solo con la hoja (D71) fue una excepción puntual, no automática.
      for (const p of tocados) if (p.pendiente_acta)
        dudas.push(`${p.equipo} contra ${p.rival} (jornada ${p.pn}): falta el acta (gesdeportiva.fbm.es).`);
      if (dudas.length) {
        console.log('\nDUDAS — con --no-interactivo no se publica:'); dudas.forEach(d => console.log('  ? ' + d));
        para(dudas[0] + (dudas.length > 1 ? ` (y ${dudas.length - 1} duda(s) más)` : ''), '');
      }
    }
    // Texto del aviso: «Jornada N publicada: MdA x–y Rival · Rival x–y MdL» (el local primero, según el calendario).
    const calendario = cfg.calendario.filter(c => c.formato === 'json' && fs.existsSync(path.join(ROOT, c.fichero)))
      .flatMap(c => JSON.parse(fs.readFileSync(path.join(ROOT, c.fichero), 'utf8')).partidos);
    const corto = eq => (cfg.nombres_club[eq] || []).find(n => n !== n.toUpperCase()) || eq;
    if (tocados.length) {
      resumen.jornada = Math.max(...tocados.map(p => p.pn));
      const partes = tocados.filter(p => p.pn === resumen.jornada).map(p => {
        const c = calendario.find(c => c.equipo === p.equipo && c.jornada === p.pn && !c.descansa);
        return c && !c.local ? `${p.rival} ${p.pc}–${p.pf} ${corto(p.equipo)}` : `${corto(p.equipo)} ${p.pf}–${p.pc} ${p.rival}`;
      });
      resumen.texto = `Jornada ${resumen.jornada} publicada: ${partes.join(' · ')}`;
    } else resumen.texto = `Liga actualizada (${plan.length} fichero(s) nuevo(s), sin partidos nuestros nuevos)`;

    if (DRY) { console.log('\n[dry] no se ha escrito nada.'); resumen.estado = 'dry'; escribeResumen(); return; }
    if (NOINT) {
      r = await generar(TEMPORADA);
      if (r.errores.length) para(r.errores[0]);
    }

    // Liga completa de los dos grupos: data/liga_<temporada>.json (sólo datos por equipo; el detalle por jugador va a Supabase).
    if (cfg.liga) {
      const l = liga.construir(TEMPORADA);
      l.avisos.forEach(a => console.log('  ! ' + a));
      // Aplazados (liga.aplazados): no son hojas que faltan.
      l.aplazados.forEach(a => console.log('  · ' + a));
      // D168: un mismo nombre con dos dorsales en un partido va también en el aviso a Iván (rutina A).
      resumen.avisos.push(...l.avisos.filter(a => /sale dos veces en .* con dorsales/.test(a)));
      if (l.errores.length) { console.log(`\nERRORES DE LIGA — no se ha escrito data/liga_${TEMPORADA}.json:`); l.errores.forEach(e => console.log('  X ' + e)); para(`Liga: ${l.errores[0]}`, ''); }
      fs.writeFileSync(path.join(ROOT, 'data', `liga_${TEMPORADA}.json`), JSON.stringify(l.publico, null, 1) + '\n', 'utf8');
      console.log(`\nLiga: ${l.fuentes} hojas -> data/liga_${TEMPORADA}.json (clasificación calculada, pendiente de contrastar con la oficial).`);
    }

    // index.json: la temporada entra en el selector en cuanto tiene partidos; la de por defecto no cambia.
    const idxPath = path.join(ROOT, 'data', 'index.json');
    const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
    if (r.json.partidos.length && !idx.seasons.some(s => s.id === TEMPORADA)) {
      idx.seasons.push({ id: TEMPORADA, label: cfg.label, file: `data/season_${TEMPORADA}.json` });
      fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1) + '\n', 'utf8');
      console.log(`\ndata/index.json: añadida ${cfg.label} al selector (la temporada por defecto sigue siendo ${idx.default}).`);
    }
    // Historia del club (D137): la temporada en curso = plantilla con ficha de esta temporada + cuerpo técnico; y el
    // índice de personas.json, para que quien debuta pase de amarillo a naranja sin tocar nada.
    try {
      const h = execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'historia_en_curso.js')], { stdio: 'pipe', windowsHide: true }).toString().trim();
      execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build_personas.js')], { stdio: 'pipe', windowsHide: true });
      console.log(h);
    } catch (e) { para('historia: no se ha podido recalcular la temporada en curso.', 'Historia: PROBLEMAS\n' + (e.stderr || '') + (e.stdout || '')); }
    try { execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build_personas.js'), '--check'], { stdio: 'pipe', windowsHide: true }); console.log('Identidades: OK (check:personas).'); }
    catch (e) { para('identidades: problemas en check:personas.', 'Identidades: PROBLEMAS\n' + e.stdout); }

    // Privacidad de la asistencia (D82): ningún JSON público puede llevar motivos de ausencia.
    const { comprobarPublicos } = require('./asistencia_privacidad');
    const conMotivos = comprobarPublicos();
    if (conMotivos.length) {
      console.log('\nERROR: motivos de ausencia en ficheros públicos (D82):');
      conMotivos.forEach(m => console.log(`  X ${m.fichero}: ${m.rutas.slice(0, 3).join(', ')}`));
      para(`motivos de ausencia en ficheros públicos (${conMotivos[0].fichero}).`, '');
    }
    if (r.ficheroAsistencia) console.log(`Asistencia con motivos (solo gestores): ${path.relative(ROOT, r.ficheroAsistencia)} -> Supabase con "npm run db:asistencia" en plataforma/.`);

    // Portada de la web (D84): copias de data/ en plataforma/src/data/. Solo se llega aquí si la jornada cuadra.
    try {
      const salida = execFileSync(process.execPath, [path.join(ROOT, 'plataforma', 'scripts', 'sincronizar_equipacion.mjs')], { stdio: 'pipe', windowsHide: true }).toString().trim();
      console.log(`Plataforma: ${salida} (npm run datos:sync)`);
    } catch (e) { para('no se han podido sincronizar las copias de plataforma/src/data/.', 'Plataforma: NO se han podido sincronizar las copias de plataforma/src/data/:\n' + (e.stderr || e.message)); }

    // Calibración de la proyección de anotación (D124): proyección y resultado de cada partido nuestro, a privado/ (fuera
    // de git). Nunca para la jornada: si falla (sin conexión, sin plataforma), solo se avisa.
    try {
      const salida = execFileSync(process.execPath, [path.join(ROOT, 'plataforma', 'scripts', 'calibrar_proyeccion.mjs')], { stdio: 'pipe', cwd: path.join(ROOT, 'plataforma'), windowsHide: true }).toString().trim();
      console.log(salida.split('\n')[0]);
    } catch (e) { console.log('Proyección: no se ha podido calibrar (' + String(e.stderr || e.message).split('\n')[0] + '). No afecta a la jornada.'); }

    resumen.estado = 'lista'; escribeResumen();
    console.log('\nListo para revisar. Publicar = commit y push de data/season_' + TEMPORADA + '.json, data/liga_' + TEMPORADA + '.json, data/calendario_' + TEMPORADA + '.json, data/index.json, data/historia_club.json, data/personas.json y plataforma/src/data/.');
  })().catch(e => para(e.message, 'ERROR: ' + e.message));
}
