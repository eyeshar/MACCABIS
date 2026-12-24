#!/usr/bin/env node
// Clasificación oficial guardada (D210) contra la pila LOCAL (Postgres + PostgREST con NUESTRAS migraciones). Sin datos
// reales: equipos inventados (no hace falta la liga de fuentes_fbm). Comprueba:
//   - La vista pública v_clasificacion_oficial_publica la leen anon y authenticated, sin guardada_por; la tabla, solo
//     los gestores.
//   - Solo un gestor guarda (guardar_clasificacion_oficial); nadie escribe directamente en la tabla (ni un gestor).
//   - Guardar otra vez la misma jornada y grupo la sustituye; otra jornada u otro grupo, no se tocan.
//   - La lectura de la web (lib/clasificacionOficialFuente.ts: G1/G2, la última jornada) con la clave anónima.
//   - Migración 20261214100000 reversible (D111): se deshace limpia y se vuelve a aplicar.
//
//   npm run pruebas:clasificacion-oficial-rls
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arrancar } from './pila.mjs';
import { migrar } from './infra/migrar.mjs';
import { revertirPosteriores } from './revertir_posteriores.mjs';
import { ultimaPorGrupo } from '../src/lib/clasificacionOficial.ts';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const MIGS = path.join(AQUI, '..', 'supabase', 'migrations');
const MIG = '20261214100000';
const T = '2026-27';
let fallos = 0;
const ok = (cond, que, detalle = '') => {
  if (cond) console.log(`  OK    ${que}`);
  else { fallos++; console.log(`  FALLO ${que}${detalle ? ` -> ${detalle}` : ''}`); }
};

const pila = await arrancar();
try {
  const { sql, url, anonKey } = pila;
  const api = async (ruta, { metodo = 'GET', cuerpo, token } = {}) => {
    const r = await fetch(`${url}/rest/v1${ruta}`, {
      method: metodo,
      headers: { apikey: anonKey, authorization: `Bearer ${token ?? anonKey}`, 'content-type': 'application/json', prefer: 'return=representation' },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    let datos = null;
    try { datos = await r.json(); } catch {}
    return { status: r.status, datos };
  };
  const rpc = (f, args, token) => api(`/rpc/${f}`, { metodo: 'POST', cuerpo: args, token });
  const error = (r) => (r.datos && (r.datos.message || r.datos.msg)) || '';
  const bloqueado = (r) => r.status === 401 || r.status === 403 || (Array.isArray(r.datos) && r.datos.length === 0);

  const gUid = await pila.crearUsuario('gestor@pruebas.local', 'no-se-usa');
  await sql`insert into public.gestores (user_id, nombre, email) values (${gUid}, 'Gestor', 'gestor@pruebas.local')`;
  const tG = await pila.firmar({ sub: gUid, role: 'authenticated', email: 'gestor@pruebas.local' });
  await sql`insert into public.jugadores (person_id, nombre_oficial, nombre_visible, ficha_mda, ficha_mdl, rol, entrena, email) values
    ('sint-clas-ana', 'Prueba, Ana', 'Ana', true, false, 'jugador', true, 'ana@pruebas.local')`;
  const aUid = await pila.crearUsuario('ana@pruebas.local', 'no-se-usa');
  const tA = await pila.firmar({ sub: aUid, role: 'authenticated', email: 'ana@pruebas.local' });

  const f = (grupo, pos, equipo, pts, extra = {}) => ({ grupo, pos, equipo, pts, pj: 3, g: 2, p: 1, pf: 150 + pos, pc: 100, sanc: 0, ...extra });
  const J3 = [f('G1', 1, 'EQUIPO ALFA', 6), f('G1', 2, 'EQUIPO BETA', 5, { sanc: 1 }), f('G2', 1, 'EQUIPO GAMMA', 6)];
  const guardar = (t, jornada, filas) => rpc('guardar_clasificacion_oficial', { p_temporada: T, p_jornada: jornada, p_filas: filas }, t);

  console.log('\n== Quién guarda');
  let r = await guardar(undefined, 3, J3);
  ok(r.status >= 400, 'anon: no puede guardar', `${r.status} ${error(r)}`);
  r = await guardar(tA, 3, J3);
  ok(r.status >= 400 && /solo_gestores/.test(error(r)), 'un jugador: «solo_gestores»', `${r.status} ${error(r)}`);
  r = await guardar(tG, 3, J3);
  ok(r.status < 300 && r.datos === 3, 'un gestor guarda la J3 de G1 y G2 (3 filas)', `${r.status} ${JSON.stringify(r.datos)}`);
  r = await api('/liga_clasificacion_oficial', { metodo: 'POST', cuerpo: { temporada: T, grupo: 'G1', jornada: 9, pos: 1, equipo: 'X', pts: 0, pj: 0, g: 0, p: 0, pf: 0, pc: 0 }, token: tG });
  ok(r.status >= 400, 'ni un gestor escribe directamente en la tabla', `${r.status}`);
  r = await api(`/liga_clasificacion_oficial?temporada=eq.${T}`, { metodo: 'DELETE', token: tG });
  ok(bloqueado(r) && (await sql`select count(*)::int n from public.liga_clasificacion_oficial`)[0].n === 3, 'ni borra', `${r.status}`);
  r = await guardar(tG, 0, J3);
  ok(r.status >= 400 && /jornada_mal/.test(error(r)), 'jornada 0: «jornada_mal»', error(r));
  r = await guardar(tG, 3, []);
  ok(r.status >= 400 && /sin_filas/.test(error(r)), 'sin filas: «sin_filas»', error(r));
  r = await guardar(tG, 3, [f('G1', 1, 'EQUIPO ALFA', 6), f('G1', 1, 'EQUIPO BETA', 5)]);
  ok(r.status >= 400 && (await sql`select count(*)::int n from public.liga_clasificacion_oficial`)[0].n === 3, 'dos equipos en el mismo puesto: error y no se toca lo guardado (todo o nada)', `${r.status} ${error(r)}`);

  console.log('\n== Quién lee');
  r = await api(`/v_clasificacion_oficial_publica?temporada=eq.${T}&order=grupo,pos`);
  ok(r.status === 200 && r.datos.length === 3 && r.datos[1].sanc === 1, 'anon lee la vista pública', `${r.status} ${JSON.stringify(r.datos)}`);
  ok(r.datos.every((x) => !('guardada_por' in x) && !('guardada_en' in x)), 'la vista no dice quién ni cuándo');
  r = await api(`/v_clasificacion_oficial_publica?temporada=eq.${T}`, { token: tA });
  ok(r.status === 200 && r.datos.length === 3, 'un jugador también');
  ok(bloqueado(await api('/liga_clasificacion_oficial')), 'anon no lee la tabla');
  ok(bloqueado(await api('/liga_clasificacion_oficial', { token: tA })), 'un jugador no lee la tabla');
  r = await api('/liga_clasificacion_oficial', { token: tG });
  ok(r.status === 200 && r.datos.length === 3 && r.datos.every((x) => x.guardada_por === gUid), 'un gestor lee la tabla, con quién la guardó', JSON.stringify(r.datos?.[0]));

  console.log('\n== Sustituir una jornada');
  r = await guardar(tG, 3, [f('G1', 1, 'EQUIPO BETA', 6), f('G1', 2, 'EQUIPO ALFA', 5)]);
  ok(r.status < 300 && r.datos === 2, 'la J3 de G1 otra vez', `${r.status} ${error(r)}`);
  const g1 = await sql`select equipo from public.liga_clasificacion_oficial where grupo = 'G1' and jornada = 3 order by pos`;
  const g2 = await sql`select equipo from public.liga_clasificacion_oficial where grupo = 'G2' and jornada = 3`;
  ok(g1.map((x) => x.equipo).join() === 'EQUIPO BETA,EQUIPO ALFA' && g2.length === 1, 'sustituye la de G1 y deja la de G2', `${g1.map((x) => x.equipo)} | ${g2.length}`);
  r = await guardar(tG, 4, [f('G1', 1, 'EQUIPO ALFA', 8, { pj: 4 }), f('G1', 2, 'EQUIPO BETA', 7, { pj: 4 })]);
  ok(r.status < 300 && (await sql`select count(*)::int n from public.liga_clasificacion_oficial`)[0].n === 5, 'otra jornada se añade (la J3 se queda)');

  console.log('\n== La lectura de la web (clasificacionOficialFuente.ts)');
  r = await api(`/v_clasificacion_oficial_publica?select=grupo,jornada,pos,equipo,pts,pj,g,p,pf,pc,sanc&temporada=eq.${T}&grupo=in.(G1,G2)&order=jornada.desc&limit=200`);
  const u = ultimaPorGrupo(r.datos ?? []);
  ok(u.G1?.jornada === 4 && u.G1.filas.map((x) => x.equipo).join() === 'EQUIPO ALFA,EQUIPO BETA' && u.G2?.jornada === 3, 'la última jornada de cada grupo, en el orden oficial', JSON.stringify(u));

  console.log(`\n== Migración ${MIG} reversible (D111)`);
  const existe = async () => (await sql`select to_regclass('public.liga_clasificacion_oficial') t, to_regclass('public.v_clasificacion_oficial_publica') v`)[0];
  const func = async () => (await sql`select count(*)::int n from pg_proc where proname = 'guardar_clasificacion_oficial'`)[0].n;
  let e = await existe();
  ok(e.t && e.v && (await func()) === 1, 'aplicada: tabla, vista y función');
  await revertirPosteriores(sql, MIGS, MIG);
  await sql.unsafe(fs.readFileSync(path.join(MIGS, `${MIG}_clasificacion_oficial.revertir.sql`), 'utf8'));
  e = await existe();
  ok(!e.t && !e.v && (await func()) === 0 && !(await sql`select 1 from supabase_migrations.schema_migrations where version = ${MIG}`).length, 'revertir.sql quita tabla, vista, función y su registro');
  await migrar(sql, { log: () => {} });
  e = await existe();
  ok(e.t && e.v && (await func()) === 1, 'se vuelve a aplicar');
  await sql`notify pgrst, 'reload schema'`;
  const enCache = async () => (await guardar(tG, 5, [f('G1', 1, 'EQUIPO ALFA', 10, { pj: 5 })])).status < 300;
  let vale = false;
  for (let i = 0, seguidas = 0; i < 80 && seguidas < 3; i++) { vale = await enCache(); seguidas = vale ? seguidas + 1 : 0; if (seguidas < 3) await new Promise((ya) => setTimeout(ya, 250)); }
  ok(vale, 'y vuelve a guardar');
} catch (err) {
  fallos++;
  console.log(`  FALLO ${err.stack}`);
} finally {
  await pila.parar();
}
console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK');
process.exit(fallos ? 1 : 0);
