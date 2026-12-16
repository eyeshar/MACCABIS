#!/usr/bin/env node
// Planes no oficiales (D118), contra la pila LOCAL (Postgres + PostgREST reales con NUESTRAS migraciones):
//   - la migracion conjunta (20261024200000) es solo aditiva y reversible (su .revertir.sql la deshace limpia);
//   - RLS y funciones: un jugador crea y edita lo suyo y NO lo ajeno; NO borra ni hace oficial; un gestor edita, borra
//     y hace oficial cualquier plan (y al organizador le queda un aviso en su inicio);
//   - exclusiones (punto 4): fuera de la vista publica y del .ics publico, de los recordatorios del club, de la
//     asistencia y de la convocatoria; anon no ve nada;
//   - se responden en la web con «No voy» sin motivo; con plazas, «completo» (desde D172 ya no hay interruptor: los
//     oficiales también se responden siempre);
//   - recordatorio: solo con «recordar un dia antes», un aviso 24 h antes a quien no ha respondido, con silencio.
//
//   npm run pruebas:planes

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arrancar } from './pila.mjs';
import { hasta } from './infra/esperas.mjs';
import { migrar } from './infra/migrar.mjs';
import { cargarEventos } from './infra/calendario.mjs';
import { planificar, planificarPlanes } from '../src/lib/avisos/planificador.ts';
import { madrid } from '../src/lib/avisos/horario.ts';
import { convocadosDe } from '../src/lib/eventos/dominio.ts';
import { quienResponde } from '../src/lib/respuestas/dominio.ts';
import { hoyMadrid } from './fechas_prueba.mjs';
import { ahoraPrueba } from './infra/reloj.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const MIGS = path.join(AQUI, '..', 'supabase', 'migrations');
const MIG = '20261024200000_inicio_y_planes';
let fallos = 0;
const ok = (c, m, d = '') => { console.log(`  ${c ? 'OK   ' : 'FALLO'} ${m}${c ? '' : d ? ' -> ' + d : ''}`); if (!c) fallos++; };
const hoy = hoyMadrid();
const sumar = (f, n) => { const d = new Date(`${f}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

const pila = await arrancar();
try {
  const { sql, url, anonKey } = pila;
  const api = async (ruta, { metodo = 'GET', cuerpo, token } = {}) => {
    const r = await fetch(`${url}/rest/v1${ruta}`, { method: metodo, headers: { apikey: anonKey, authorization: `Bearer ${token ?? anonKey}`, 'content-type': 'application/json', prefer: 'return=representation' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    let datos = null; try { datos = await r.json(); } catch {}
    return { status: r.status, datos };
  };
  const rpc = (f, args, token) => api(`/rpc/${f}`, { metodo: 'POST', cuerpo: args, token });
  const error = (r) => (r.datos && (r.datos.message || r.datos.msg)) || '';
  const tabla = async (n) => (await sql`select to_regclass(${'public.' + n}) as r`)[0].r !== null;

  console.log('\n== Migración conjunta: solo aditiva y reversible');
  const texto = fs.readFileSync(path.join(MIGS, `${MIG}.sql`), 'utf8');
  const drops = [...texto.matchAll(/(?:alter|drop)[^;]*\bdrop\b[^;]*;/gi)].map((m) => m[0].replace(/\s+/g, ' '));
  ok(drops.length === 1 && /drop constraint eventos_tipo_check/.test(drops[0]), 'el único «drop» es la relajación del check de eventos.tipo (admite tipos nuevos)', drops.join(' | '));
  ok(!/\btruncate\b|\bdelete\b/i.test(texto) && !/grant[^;]*\bdelete\b/i.test(texto), 'sin TRUNCATE, DELETE ni permiso de borrar');
  ok(fs.existsSync(path.join(MIGS, `${MIG}.revertir.sql`)), 'con su .revertir.sql al lado');
  for (const t of ['avisos_personales', 'calendario_tokens', 'tablero_registro', 'grupos_repartos']) ok(await tabla(t), `existe public.${t}`);
  // Se revierte EN ORDEN INVERSO: antes las migraciones posteriores que tienen su .revertir.sql (p. ej. la de la vista pública
  // con la ubicación libre, D138, que añade columnas a v_eventos_publicos: revertir la de planes con ella puesta falla con
  // «cannot drop columns from view»). Solo en la pila de pruebas; `migrar` las vuelve a aplicar todas al final.
  const posteriores = fs.readdirSync(MIGS).map((f) => f.match(/^(\d{14})_.*\.revertir\.sql$/)).filter((m) => m && m[1] > MIG).sort((a, b) => (a[1] < b[1] ? 1 : -1));
  for (const m of posteriores) {
    if ((await sql`select 1 from supabase_migrations.schema_migrations where version = ${m[1]}`).length) await sql.begin((tx) => tx.unsafe(fs.readFileSync(path.join(MIGS, m[0]), 'utf8')));
  }
  await sql.begin((tx) => tx.unsafe(fs.readFileSync(path.join(MIGS, `${MIG}.revertir.sql`), 'utf8')));
  const cols = (await sql`select column_name from information_schema.columns where table_schema = 'public' and table_name = 'eventos'`).map((c) => c.column_name);
  ok(!(await tabla('grupos_repartos')) && !cols.includes('oficial') && !cols.includes('ubicacion_lat'), 'revertir quita tablas y columnas nuevas');
  await migrar(sql, { log: () => {} });
  ok(await tabla('grupos_repartos') && (await sql`select count(*)::int n from public.pistas where lat is not null`)[0].n === 3, 'y se vuelve a aplicar (las tres pistas con coordenadas)');
  // D211: «Jugadores por grupo» admite de 3 a 7 (migración 20261216100000_grupos_hasta_7).
  const chk = (await sql`select pg_get_constraintdef(oid) d from pg_constraint where conname = 'grupos_repartos_tamano_check'`)[0]?.d ?? '';
  ok(/>= 3/.test(chk) && /<= 7/.test(chk), 'grupos_repartos.tamano admite de 3 a 7 (D211)', chk);
  await sql`notify pgrst, 'reload schema'`;
  // PostgREST relee el esquema en segundo plano y, si la lectura coincide con la migración, puede quedarse con una caché a medias
  // (vista: crear_plan sí, editar_plan o responder_plan no -> «404 Could not find the function ... in the schema cache», que
  // luego se ve como un TypeError lejos de la causa). Se espera, con límite, a que anon reciba un rechazo de PERMISOS (no 404 ni
  // 503) de CADA función que usa la prueba, con los nombres de argumentos reales, y se vuelve a avisar si tarda; si no llega, se dice aquí.
  const U = '00000000-0000-0000-0000-000000000000';
  const llamadas = { crear_plan: { p: {} }, editar_plan: { p_id: U, p: {} }, cancelar_plan: { p_id: U }, borrar_plan: { p_id: U }, hacer_oficial: { p_id: U }, responder_plan: { p_evento: U, p_respuesta: 'va' }, responder: { p_evento: U, p_respuesta: 'va' } };
  let faltan = Object.keys(llamadas), avisado = Date.now(), seguidas = 0;
  const vista = await hasta(async () => {
    faltan = [];
    for (const f of Object.keys(llamadas)) { const s = (await rpc(f, llamadas[f], anonKey)).status; if (s === 404 || s === 503 || s === 0) faltan.push(f); }
    seguidas = faltan.length ? 0 : seguidas + 1;
    if (faltan.length && Date.now() - avisado > 3000) { avisado = Date.now(); await sql`notify pgrst, 'reload schema'`; }
    return seguidas >= 4; // varias rondas seguidas: una recarga vieja que termine tarde puede pisar la nueva
  }, 60000);
  ok(vista, 'PostgREST ve las funciones de planes tras volver a migrar', faltan.join(', '));

  console.log('\n== Cuentas de prueba');
  await cargarEventos(sql, { log: () => {} });
  const jugador = async (personId, email) => {
    await sql`update public.jugadores set email = ${email} where person_id = ${personId}`;
    const uid = await pila.crearUsuario(email, 'x');
    return { uid, token: await pila.firmar({ sub: uid, role: 'authenticated', email }), personId };
  };
  const jon = await jugador('esteban-jon', 'jon@pruebas.local');               // MdA y MdL
  const guille = await jugador('galan-domingo-guillermo', 'guille@pruebas.local'); // solo MdA
  const edimil = await jugador('feliz-gomez-edimil', 'edimil@pruebas.local');      // solo entrena
  const adri = await jugador('gianatti-adriano', 'adri@pruebas.local');
  const gUid = await pila.crearUsuario('gestor@pruebas.local', 'x');
  await sql`insert into public.gestores (user_id, nombre, email) values (${gUid}, 'Iván', 'gestor@pruebas.local')`;
  const tG = await pila.firmar({ sub: gUid, role: 'authenticated', email: 'gestor@pruebas.local' });

  console.log('\n== Un jugador propone un plan (se publica al momento, no oficial)');
  const manana = sumar(hoy, 3);
  const plan = { tipo: 'quedada', titulo: 'Cañas tras el entreno', fecha: manana, inicio: '22:45', equipo: 'ambos', notas: 'En el bar de siempre', recordar: true,
    ubicacion_nombre: 'Bar La Esquina', ubicacion_direccion: 'Calle de Valdebernardo, 2, Madrid', ubicacion_lat: 40.4, ubicacion_lng: -3.63 };
  let r = await rpc('crear_plan', { p: plan }, jon.token);
  ok(r.status === 200 && typeof r.datos === 'string', 'crear_plan: un jugador crea un plan', `${r.status} ${error(r)}`);
  const P = r.datos;
  // Al publicarlo desde la web, quien lo propone queda en «Voy» (la accion de la pagina lo hace).
  await rpc('responder_plan', { p_evento: P, p_respuesta: 'va' }, jon.token);
  const [fp] = await sql`select oficial, creado_por, tipo, quedada::text, recordar_un_dia_antes, ubicacion_nombre from public.eventos where id = ${P}`;
  ok(fp.oficial === false && fp.creado_por === 'esteban-jon' && fp.tipo === 'quedada' && fp.quedada.startsWith('22:25') && fp.recordar_un_dia_antes && fp.ubicacion_nombre === 'Bar La Esquina', 'queda no oficial, con su organizador, la quedada 20 min antes y su sitio', JSON.stringify(fp));
  ok((await rpc('crear_plan', { p: { ...plan, tipo: 'liga' } }, jon.token)).status >= 400, 'un jugador NO crea un partido de liga (solo quedada, pachanga, amistoso u otro)');
  ok((await rpc('crear_plan', { p: { ...plan, fecha: sumar(hoy, -2) } }, jon.token)).status >= 400, 'ni un plan en un día pasado');
  ok((await rpc('crear_plan', { p: plan }, anonKey)).status >= 400, 'anon no crea planes');
  ok((await api('/eventos', { metodo: 'POST', cuerpo: { clave: 'x', tipo: 'quedada', equipo: 'ambos', fecha: manana, oficial: false, creado_por: 'esteban-jon' }, token: jon.token })).status >= 400, 'ni un jugador escribe en eventos por la API (solo con las funciones)');

  console.log('\n== Editar y cancelar: solo lo suyo (y un gestor, todo)');
  r = await rpc('editar_plan', { p_id: P, p: { ...plan, titulo: 'Cañas y cena' } }, adri.token);
  ok(r.status >= 400 && /no_es_tuyo/.test(error(r)), 'otro jugador NO edita un plan ajeno', `${r.status} ${error(r)}`);
  ok((await rpc('cancelar_plan', { p_id: P }, adri.token)).status >= 400, 'ni lo cancela');
  r = await rpc('editar_plan', { p_id: P, p: { ...plan, titulo: 'Cañas y cena' } }, jon.token);
  ok(r.status === 200 && (await sql`select titulo from public.eventos where id = ${P}`)[0].titulo === 'Cañas y cena', 'el organizador lo edita');
  ok((await rpc('borrar_plan', { p_id: P }, jon.token)).status >= 400, 'un jugador NO borra (ni el suyo: lo cancela)');
  ok((await rpc('hacer_oficial', { p_id: P }, jon.token)).status >= 400, 'ni lo hace oficial');
  r = await rpc('editar_plan', { p_id: P, p: { ...plan, titulo: 'Cañas, cena y karaoke' } }, tG);
  ok(r.status === 200 && r.datos.avisado === true, 'un gestor edita cualquier plan', `${r.status} ${error(r)}`);
  let avisos = (await api('/avisos_personales?select=texto', { token: jon.token })).datos ?? [];
  ok(avisos.some((a) => /ha cambiado tu plan/.test(a.texto)), 'al organizador le queda el aviso en su inicio', JSON.stringify(avisos));
  ok(((await api('/avisos_personales?select=texto', { token: adri.token })).datos ?? []).length === 0, 'y nadie más lo ve');

  console.log('\n== Se responde en la web (sin interruptor, D172)');
  r = await rpc('responder_plan', { p_evento: P, p_respuesta: 'no' }, adri.token);
  ok(r.status === 200, '«No voy» sin motivo', `${r.status} ${error(r)}`);
  r = await rpc('responder_plan', { p_evento: P, p_respuesta: 'va' }, guille.token);
  ok(r.status === 200, 'Guille responde «Voy»');
  // Antes, con el interruptor apagado, un evento oficial no se podía responder: ahora sí, siempre.
  const [oficial] = await sql`select e.id from public.eventos e where e.oficial and e.estado = 'programado' and e.borrado_en is null and e.fecha > ${hoy}::date and public._invitado('esteban-jon', e.id) order by e.fecha limit 1`;
  if (oficial) {
    r = await rpc('responder', { p_evento: oficial.id, p_respuesta: 'va' }, jon.token);
    ok(r.status === 200, 'un evento oficial también se responde (responder), sin interruptor', `${r.status} ${error(r)}`);
  } else ok(true, '(no hay evento oficial futuro al que Jon esté invitado: lo cubre pruebas:respuestas-web)');
  const qv = (await api(`/v_quien_va?evento_id=eq.${P}&select=nombre,estado`, { token: jon.token })).datos ?? [];
  ok(qv.some((x) => x.nombre === 'Guillermo' && x.estado === 'va') && qv.some((x) => x.nombre === 'Adriano' && x.estado === 'no') && !JSON.stringify(qv).match(/motivo|nivel/), '«Quién va» lo ven los invitados: nombres y estado, nada más');

  console.log('\n== Para quién: un plan solo del MdL no lo ve quien solo tiene ficha del MdA');
  r = await rpc('crear_plan', { p: { ...plan, tipo: 'pachanga', titulo: 'Pachanga MdL', equipo: 'MdL', plazas: 2, recordar: false } }, jon.token);
  const PL = r.datos;
  const verG = (await api(`/v_mi_agenda?id=eq.${PL}&select=id`, { token: guille.token })).datos ?? [];
  const verA = (await api(`/v_mi_agenda?id=eq.${PL}&select=id,organizador,es_mio`, { token: adri.token })).datos ?? [];
  ok(verG.length === 0 && verA.length === 1 && verA[0].organizador === 'Jon' && verA[0].es_mio === false, 'Guillermo (solo MdA) no lo ve; Adriano (MdL) sí, con su organizador', JSON.stringify({ verG, verA }));
  ok((await rpc('responder_plan', { p_evento: PL, p_respuesta: 'va' }, guille.token)).status >= 400, 'y Guillermo no puede responder (no está invitado)');
  const verE = (await api(`/v_mi_agenda?id=eq.${P}&select=id`, { token: edimil.token })).datos ?? [];
  ok(verE.length === 1, 'un plan para toda la plantilla también lo ve quien solo entrena');

  console.log('\n== Plazas: al llenarse, «completo»');
  ok((await rpc('responder_plan', { p_evento: PL, p_respuesta: 'va' }, jon.token)).status === 200, '1 de 2 plazas');
  ok((await rpc('responder_plan', { p_evento: PL, p_respuesta: 'va' }, adri.token)).status === 200, '2 de 2 plazas');
  const v3 = await jugador('vallesi-daniele', 'daniele@pruebas.local');
  r = await rpc('responder_plan', { p_evento: PL, p_respuesta: 'va' }, v3.token);
  ok(r.status >= 400 && /completo/.test(error(r)), 'el tercero recibe «completo»', `${r.status} ${error(r)}`);
  ok((await rpc('responder_plan', { p_evento: PL, p_respuesta: 'duda' }, v3.token)).status === 200, 'pero puede decir «Duda»');
  ok((await rpc('responder_plan', { p_evento: PL, p_respuesta: 'va' }, jon.token)).status === 200, 'y quien ya iba puede repetir «Voy» sin que cuente dos veces');

  console.log('\n== Exclusiones: nada público, ni asistencia, ni convocatoria, ni recordatorios del club');
  ok(((await api(`/v_eventos_publicos?clave=like.plan-*&select=clave`)).datos ?? []).length === 0, 'la vista pública (portada, calendario y .ics público) no tiene planes');
  ok(((await api(`/v_eventos_publicos?select=clave`)).datos ?? []).length === 67, 'y sigue teniendo los 67 eventos oficiales');
  const vacio = (r) => r.status === 401 || r.status === 403 || r.status === 404 || (Array.isArray(r.datos) && r.datos.length === 0);
  ok(vacio(await api(`/eventos?select=id`)) && vacio(await api(`/v_mi_agenda?select=id`)) && vacio(await api(`/avisos_personales?select=id`)), 'anon no lee eventos, ninguna agenda ni avisos');
  const eventosGestor = (await api(`/eventos?select=id,tipo,equipo,fecha,oficial,estado,serie,origen,inicio,fin,quedada,titulo,creado_en,sin_recordatorios,recordar_un_dia_antes,borrado_en&temporada=eq.2026-27`, { token: tG })).datos ?? [];
  const planes = eventosGestor.filter((e) => e.oficial === false);
  ok(planes.length === 2, 'los planes existen (los ve un gestor)');
  const jug = (await api('/jugadores?select=person_id,nombre_visible,ficha_mda,ficha_mdl,entrena,activo,rol', { token: tG })).datos;
  const ahoraRec = new Date(ahoraPrueba().getTime());
  const recClub = planificar({ ahora: ahoraRec, eventos: eventosGestor.map((e) => ({ ...e, sitio: 'x' })), jugadores: jug, respuestas: [], ausencias: [] });
  ok(!recClub.some((a) => a.eventos.some((id) => planes.some((p) => p.id === id))), 'los recordatorios del club no incluyen ningún plan (aunque estén «al crearlo»)');
  ok(convocadosDe({ tipo: 'quedada', equipo: 'MdL', oficial: false }, jug).every((j) => j.ficha_mdl) && quienResponde({ tipo: 'quedada', equipo: 'ambos', oficial: false }, jug.find((j) => j.person_id === 'feliz-gomez-edimil')), 'la definición de invitados de la web coincide con la base (MdL: solo fichas del MdL; toda la plantilla: también quien solo entrena)');
  // Asistencia, convocatoria y estadísticas leen solo lo oficial: cargarEventos (lib/eventos/datos.ts) filtra oficial = true.
  const datosTs = fs.readFileSync(path.join(AQUI, '..', 'src', 'lib', 'eventos', 'datos.ts'), 'utf8');
  ok(/if \(!conPlanes\) q = q\.eq\("oficial", true\)/.test(datosTs), 'cargarEventos (asistencia, convocatoria, rotación, importar) deja fuera los planes por defecto');
  const ctxConv = fs.readFileSync(path.join(AQUI, '..', 'src', 'lib', 'convocatoria', 'datos.ts'), 'utf8');
  ok(/cargarEventos\(sb\)/.test(ctxConv), 'la convocatoria usa cargarEventos sin planes');
  const [{ n: nAct }] = await sql`select count(*)::int n from public.jugadores where activo and rol <> 'entrenador'`;
  ok(nAct === 27, 'el «N/27» de «Avisos y accesos» no cambia con los planes (cuenta personas, no eventos)');

  console.log('\n== Recordatorio «un día antes» (solo si el organizador lo marcó), con silencio');
  const ev = (id) => { const e = eventosGestor.find((x) => x.id === id); return { ...e, sitio: 'Bar La Esquina', fecha: e.fecha, inicio: e.inicio }; };
  const resp = (await api(`/respuestas?select=evento_id,person_id,respuesta&evento_id=in.(${P},${PL})`, { token: tG })).datos;
  // P empieza a las 22:45: 24 h antes son las 22:45, que caen en el silencio (22:30–8:30) -> sale a las 8:30 del día anterior.
  const diaAntes = sumar(manana, -1);
  const a1 = planificarPlanes({ ahora: madrid(diaAntes, '22:46'), eventos: [ev(P), ev(PL)], jugadores: jug, respuestas: resp, ausencias: [] });
  ok(a1.length === 0, 'a las 22:46 del día antes (silencio) no sale nada', JSON.stringify(a1.map((x) => x.person_id)));
  const a2 = planificarPlanes({ ahora: madrid(manana, '08:31'), eventos: [ev(P), ev(PL)], jugadores: jug, respuestas: resp, ausencias: [] });
  const quien = new Set(a2.map((x) => x.person_id));
  ok(a2.length > 0 && a2.every((x) => x.eventos[0] === P && x.url === `/planes/${P}` && /Mañana: Cañas, cena y karaoke/.test(x.titulo)), `a las 8:31 sale para P (${a2.length} avisos), nunca para el plan sin «recordar»`);
  ok(!quien.has('gianatti-adriano') && !quien.has('galan-domingo-guillermo') && !quien.has('esteban-jon') && quien.has('vallesi-daniele'), 'solo a quien no ha respondido (no a Adriano, Guille ni Jon)');
  ok(!/motivo|nivel/.test(JSON.stringify(a2)), 'el texto no lleva motivos ni niveles');

  console.log('\n== Un gestor borra y hace oficial');
  r = await rpc('hacer_oficial', { p_id: PL }, tG);
  const [of] = await sql`select oficial from public.eventos where id = ${PL}`;
  ok(r.status === 200 && of.oficial === true, '«Hacer oficial»: pasa a oficial (ya sin cola de SportEasy)', `${r.status} ${error(r)} ${JSON.stringify(of)}`);
  ok(((await api(`/v_eventos_publicos?select=clave&clave=like.plan-*`)).datos ?? []).length === 1, 'y ya sale en lo público como cualquier evento del club');
  r = await rpc('borrar_plan', { p_id: P }, tG);
  const [bo] = await sql`select borrado_en, estado, oficial from public.eventos where id = ${P}`;
  ok(r.status === 200 && bo.borrado_en && bo.estado === 'cancelado', '«Borrar»: queda marcado (borrado_en) y cancelado; no se borra la fila');
  ok(((await api(`/v_mi_agenda?id=eq.${P}&select=id`, { token: jon.token })).datos ?? []).length === 0, 'y desaparece de la agenda de todos');
  avisos = (await api('/avisos_personales?select=texto', { token: jon.token })).datos ?? [];
  ok(avisos.some((a) => /ha borrado tu plan/.test(a.texto)) && avisos.some((a) => /ha hecho oficial tu plan/.test(a.texto)), 'al organizador le quedan los avisos de borrado y de «hecho oficial»');
  ok((await rpc('editar_plan', { p_id: PL, p: plan }, tG)).status >= 400, 'un evento ya oficial no se toca como plan');
} catch (e) { console.error(e); fallos++; } finally {
  await pila.parar();
}
console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK');
process.exit(fallos ? 1 : 0);
