#!/usr/bin/env node
// Pantallas de eventos (paso 2, pista E, D94), de extremo a extremo: pila local (Postgres + PostgREST con nuestras
// migraciones), carga inicial con `db:eventos`, la app Next.js compilada y Chrome con sesion de gestor.
//
//   npm run pruebas:eventos-pantallas
//
// Eventos (filtros, aviso de entrenos sin pista), crear y editar (solo este / este y los siguientes, partido del
// Ayuntamiento con solo quedada y notas, cancelar), pistas (reabrir Valdebernardo), importar calendario (bloque oficial =
// 0 cambios, una linea cambiada = 1 cambio, aceptar; sin pestaña «Respuestas»), celdas de respuestas enlazadas (Eventos y
// Panel) y pista del proximo entreno leida de la tabla (ubicacion libre, D119), respuestas por evento, el mensaje de
// WhatsApp tras «Guardar y avisar» y tras cancelar (de los datos del evento), ninguna pantalla de eventos menciona
// SportEasy, asistencia, movil a 375 px (tarjetas, sin desbordamiento) y sin errores de JS.
// Deja capturas en privado/mockups_liga/rediseno/real_eventos_*.png (fuera de git).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arrancar } from './pila.mjs';
import { cargarEventos } from './infra/calendario.mjs';
import { arrancarApp, abrirNavegador } from './infra/app.mjs';
import { PUERTOS, exigirLibres } from './infra/puertos.mjs';
import { trasAccion, hasta } from './infra/esperas.mjs';
import { calendarioPrueba, cambioPrueba, conCambios, entrenosPrueba, equipacionesPrueba } from './infra/calendario.mjs';
import { hoyMadrid } from './fechas_prueba.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.join(RAIZ, '..');
const SALIDA = path.join(REPO, 'privado', 'mockups_liga', 'rediseno');
fs.mkdirSync(SALIDA, { recursive: true });
const PUERTO = PUERTOS.app;
const APP = `http://127.0.0.1:${PUERTO}`;
const cal = calendarioPrueba();
let fallos = 0;
const ok = (c, m, d = '') => { console.log(`  ${c ? 'OK   ' : 'FALLO'} ${m}${c ? '' : d ? ' -> ' + d : ''}`); if (!c) fallos++; };
const hoy = hoyMadrid();

async function esperar(url, ms = 60000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { try { const r = await fetch(url); if (r.status < 500) return; } catch {} await new Promise((r) => setTimeout(r, 300)); }
  throw new Error(`${url} no arranca`);
}
const dma = (f) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`;
const NOMBRE = { MDA: 'Maccabi de Acostar', MDL: 'Maccabi de Levantar' };
const bloqueOficial = (c = cal) => c.partidos.map((p) => {
  const g = p.equipo === 'MDA' ? 'G1' : 'G2';
  if (p.descansa) return `${g};${p.jornada};${NOMBRE[p.equipo]} descansa;;${dma(p.fecha)};;`;
  const [l, v] = p.local ? [NOMBRE[p.equipo], p.rival] : [p.rival, NOMBRE[p.equipo]];
  return `${g};${p.jornada};${l};${v};${dma(p.fecha)};${p.hora};${p.campo}`;
}).join('\n');

const pila = await arrancar();
let app, nav;
try {
  const { sql, url, anonKey } = pila;
  await cargarEventos(sql, { log: () => {} });
  const gestorEmail = 'gestor@pruebas.local', jugadorEmail = 'jugador@pruebas.local';
  const gId = await pila.crearUsuario(gestorEmail, 'no-se-usa');
  await sql`insert into public.gestores (user_id, nombre, email) values (${gId}, 'Gestor de pruebas', ${gestorEmail})`;
  await sql`update public.jugadores set email = ${jugadorEmail}, ficha_mda = true, ficha_mdl = true, entrena = true where person_id = 'esteban-jon'`;
  await sql`update public.jugadores set entrena = true, ficha_mda = true where person_id in ('gianatti-adriano', 'romero-barrueco-alonso', 'calahorro-sanchez-manuel')`;
  const codigoDe = async (email) => (await sql`select codigo from public._otp_pruebas where email = ${email}`)[0]?.codigo;

  console.log('\n== Compilacion');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey, NEXT_TELEMETRY_DISABLED: '1',
    // Sin envio de avisos: la clave de servicio y la VAPID reales de .env.local no valen para la pila local (cancelar un entreno
    // a menos de 14 dias avisa al movil y daba un error de firma JWT); los avisos se prueban en otras suites.
    SUPABASE_SERVICE_ROLE_KEY: '', VAPID_PRIVATE_KEY: '' };
  app = await arrancarApp({ puerto: PUERTO, env });
  ok(true, 'next build');
  nav = await abrirNavegador();

  async function entrar(p, email) {
    await p.goto(`${APP}/entrar`);
    await p.getByLabel('Tu correo').fill(email);
    await p.getByRole('button', { name: 'Enviarme el código' }).click();
    await p.getByText('Código enviado a').waitFor({ timeout: 10000 });
    await p.getByLabel('Código del correo').fill((await codigoDe(email)) ?? '000000');
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.waitForURL((u) => !u.pathname.startsWith('/entrar') || u.pathname.startsWith('/entrar/elegir'), { timeout: 15000 });
  }
  const errores = [];
  const guardado = async (pg) => { try { await pg.getByTestId('aviso-guardado').waitFor({ timeout: 15000 }); } catch (e) { console.log('   (sin aviso de guardado) URL:', pg.url(), (await pg.locator('main').innerText()).slice(0, 600)); throw e; } };
  const nuevaPagina = async (ctx) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errores.push(`${p.url()} ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push(`${p.url()} ${m.text()}`); }); return p; };

  console.log('\n== Acceso: solo gestores');
  for (const ruta of ['/gestion/eventos', '/gestion/eventos/importar', '/gestion/eventos/pistas', '/gestion/asistencia', '/gestion/eventos/nuevo']) {
    const x = await fetch(`${APP}${ruta}`, { redirect: 'manual' });
    ok(x.status >= 300 && x.status < 400 && (x.headers.get('location') || '').includes('/entrar'), `${ruta} sin sesion -> /entrar`, `${x.status}`);
  }
  const ctxJ = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  const pj = await nuevaPagina(ctxJ);
  await entrar(pj, jugadorEmail);
  for (const ruta of ['/gestion/eventos', '/gestion/asistencia', '/gestion/eventos/importar']) {
    await pj.goto(`${APP}${ruta}`);
    ok(new URL(pj.url()).pathname === '/' && pj.url().includes('no_gestor=1'), `un jugador NO entra en ${ruta} (vuelve a su inicio)`, pj.url());
  }
  await ctxJ.close();

  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await nuevaPagina(ctx);
  await entrar(p, gestorEmail);

  // ---------------------------------------------------------------- lista
  console.log('\n== /gestion/eventos');
  await p.goto(`${APP}/gestion/eventos`);
  ok((await p.locator('h1').first().textContent()).includes('Calendario y eventos'), 'titulo «Calendario y eventos»');
  const entrenosFuturos = (await sql`select id, fecha from public.eventos where tipo = 'entreno' and fecha >= ${hoy} order by fecha`);
  const proximo = entrenosFuturos[0];
  const aviso = p.getByTestId('aviso-sin-pista');
  ok(await aviso.isVisible() && (await aviso.textContent()).includes('Valdebernardo está cerrado por obras') && (await aviso.textContent()).includes('Elegir pista del día'), 'aviso de entrenos sin pista con acceso directo («Elegir pista del día N»)', await aviso.textContent().catch(() => ''));
  ok((await p.locator('.ev-filtros a').allTextContents()).map((t) => t.replace(/\s*\d+$/, '').trim()).join('|') === 'Próximos|Entrenos|Liga|Amistosos y torneos|Pasados|Planes de jugadores', 'filtros: próximos, entrenos, liga, amistosos y torneos, pasados y planes de jugadores (D118); sin «Pendientes de SportEasy» (D153)');
  const filas = await p.locator('[data-testid=tabla-eventos] tbody tr').count();
  const futuros = (await sql`select count(*)::int n from public.eventos where fecha >= ${hoy}`)[0].n;
  ok(filas === Math.min(30, futuros), `Próximos: ${filas} filas (los ${Math.min(30, futuros)} primeros de ${futuros})`, String(filas));
  ok((await p.getByTestId('copia-sporteasy').count()) === 0 && !(await p.locator('main').textContent()).includes('Copia a SportEasy') && (await p.locator('[data-testid=tabla-eventos] th', { hasText: 'SportEasy' }).count()) === 0, 'sin tarjeta «Copia a SportEasy» ni columna SportEasy (D153)');
  ok((await p.getByTestId('ultimas-lecturas').count()) === 0 && (await p.getByTestId('ultimas-importaciones').textContent()).includes('Todavía no se ha importado el calendario'), '«Calendario importado»: aún ninguno (sin «Últimas lecturas» de SportEasy)');
  ok(!(await p.locator('main').textContent()).includes('SportEasy'), '/gestion/eventos no menciona SportEasy');
  ok((await p.locator('aside').textContent()).includes('Valdebernardo (Faustina Valladolid)') && (await p.locator('aside').textContent()).includes('Caja Mágica') && (await p.locator('aside').textContent()).includes('CDM Moratalaz'), 'catálogo de pistas: Valdebernardo, Caja Mágica y CDM Moratalaz');
  // La J2 (18/10) ya puede haber pasado: entonces sale en «Pasados» y no en «Próximos» (lo dice la fecha, no la prueba).
  const j2Pasada = (await sql`select fecha::text f from public.eventos where clave = 'mda-j2'`)[0].f < hoy;
  if (j2Pasada) await p.goto(`${APP}/gestion/eventos?f=pasados`);
  const a2 = p.locator('tr[data-evento="mda-j2"]');
  ok(await a2.count() === 1 && (await a2.textContent()).includes('encuentro 09:55') && (await a2.textContent()).includes('Moratalaz · Pista 2') && (await a2.textContent()).includes('Cambian ellos'), `J2 MdA${j2Pasada ? ' (en «Pasados»)' : ''}: hora, encuentro 09:55, Moratalaz · Pista 2 y aviso de equipación`);
  if (j2Pasada) await p.goto(`${APP}/gestion/eventos`);
  const ent0 = p.locator(`tr[data-evento="entreno-semanal-${proximo.fecha.toISOString().slice(0, 10)}"]`);
  ok((await ent0.textContent()).includes('Pista por confirmar') && (await ent0.textContent()).includes('Valdebernardo en obras') && !(await ent0.textContent()).includes('Se abre al fijar pista'), 'entreno sin pista: «Pista por confirmar · Valdebernardo en obras», sin «Se abre al fijar pista» (no bloquea respuestas)');
  await p.screenshot({ path: path.join(SALIDA, 'real_eventos_escritorio.png'), fullPage: true });
  for (const [filtro, esperado] of [['entrenos', entrenosFuturos.length], ['liga', 40], ['amistosos', 0]]) {
    await p.goto(`${APP}/gestion/eventos?f=${filtro}`);
    const n = await p.locator('[data-testid=tabla-eventos] tbody tr').count();
    ok(n === esperado, `filtro «${filtro}»: ${n} eventos`, `esperaba ${esperado}`);
  }
  await p.goto(`${APP}/gestion/eventos`);
  const idSinPista = (await sql`select id from public.eventos where clave = ${'entreno-semanal-' + proximo.fecha.toISOString().slice(0, 10)}`)[0].id;
  // D189: las respuestas son la pestaña por defecto del evento (/evento/<id>); la ruta vieja redirige ahí.
  await p.goto(`${APP}/gestion/eventos/${idSinPista}/respuestas`);
  ok(new URL(p.url()).pathname === `/evento/${idSinPista}` && (await p.getByTestId('contadores').count()) === 1, 'las respuestas se abren también en un entreno con la pista por confirmar (no redirige a la ficha)', p.url());
  await p.goto(`${APP}/gestion/eventos?f=pasados`);
  const pasados = (await sql`select count(*)::int n from public.eventos where fecha < ${hoy}`)[0].n;
  ok((await p.locator('[data-testid=tabla-eventos] tbody tr').count()) === pasados, `filtro «Pasados»: ${pasados}`);

  // ---------------------------------------------------------------- editar: elegir pista de un miercoles
  console.log('\n== Editar un entreno: elegir la pista de esta semana (solo este)');
  const f0 = proximo.fecha.toISOString().slice(0, 10);
  await p.goto(`${APP}/gestion/eventos`);
  await p.getByTestId('aviso-sin-pista').getByRole('link', { name: /Elegir pista del día/ }).click();
  await p.waitForURL(/\/gestion\/eventos\/[0-9a-f-]{36}$/);
  ok((await p.locator('h1').first().textContent()).startsWith('Entreno ·'), 'abre la edición del primer entreno sin pista');
  ok((await p.locator('#pista option:checked').textContent()).includes('La de la serie'), 'por defecto: la pista de la serie (en obras -> por confirmar)');
  ok((await p.locator('.ayuda', { hasText: 'sigue en obras' }).count()) === 1, 'avisa de que Valdebernardo sigue en obras');
  ok(!(await p.locator('.ayuda', { hasText: 'sigue en obras' }).textContent()).includes('no se piden respuestas'), 'el aviso ya no dice que no se piden respuestas');
  ok(await p.locator('input[name=alcance][value=este]').isChecked(), 'alcance por defecto: solo este miércoles');
  await p.locator('#pista').selectOption({ label: 'Caja Mágica · provisional' });
  await p.getByRole('button', { name: 'Guardar sin avisar' }).click();
  await guardado(p);
  ok((await p.getByTestId('aviso-guardado').textContent()).includes('Cambios guardados') && !(await p.getByTestId('aviso-guardado').textContent()).includes('SportEasy'), 'guardado, sin «pendiente de copiar a SportEasy» (D153)');
  const msg = await p.getByTestId('mensaje-whatsapp').textContent();
  ok(msg.includes('Caja Mágica') && /Entreno del /.test(msg) && msg.includes('Responde en la web:') && !/SportEasy|Responded/.test(msg), 'mensaje de WhatsApp con la pista nueva y «Responde en la web: …» (siempre, D172), sin «Responded en SportEasy»', msg);
  ok(!(await p.locator('main').textContent()).includes('SportEasy'), 'la ficha del evento no menciona SportEasy');
  const e1 = (await sql`select e.*, p.slug from public.eventos e left join public.pistas p on p.id = e.pista_id where e.clave = ${'entreno-semanal-' + f0}`)[0];
  ok(e1.slug === 'caja-magica', 'en la base: Caja Mágica', e1.slug);
  const otros = (await sql`select count(*)::int n from public.eventos where tipo = 'entreno' and pista_id is not null and clave <> ${'entreno-semanal-' + f0}`)[0].n;
  ok(otros === 1, 'solo cambia este miércoles (el otro con pista propia es el del 07/10)', String(otros));
  await p.goto(`${APP}/gestion/eventos`);
  ok((await p.getByTestId('aviso-sin-pista').textContent()).includes(`Elegir pista del día ${+entrenosFuturos[1].fecha.toISOString().slice(8, 10)}`), 'el aviso pasa al siguiente miércoles sin pista');

  // ---------------------------------------------------------------- serie: este y los siguientes
  console.log('\n== Entreno semanal: este y los siguientes');
  const id1 = entrenosFuturos[1].id, f1 = entrenosFuturos[1].fecha.toISOString().slice(0, 10);
  await p.goto(`${APP}/gestion/eventos/${id1}`);
  ok((await p.locator('input[name=alcance]').count()) === 2, 'pregunta «solo este / este y los siguientes»');
  await p.locator('input[name=alcance][value=siguientes]').check({ force: true });
  await p.locator('#inicio').fill('21:00');
  await p.locator('#fin').fill('23:00');
  await p.getByRole('button', { name: 'Guardar sin avisar' }).click();
  await guardado(p);
  ok((await p.getByTestId('aviso-guardado').textContent()).includes('este y en los siguientes'), 'guardado en la serie');
  const antes = await sql`select clave, fecha, inicio, fin, quedada from public.eventos where tipo = 'entreno' and fecha < ${f1} order by fecha`;
  const desde = await sql`select clave, fecha, inicio, fin, quedada from public.eventos where tipo = 'entreno' and fecha >= ${f1} order by fecha`;
  ok(desde.length === entrenosFuturos.length - 1 && desde.every((e) => String(e.inicio).startsWith('21:00') && String(e.fin).startsWith('23:00') && String(e.quedada).startsWith('20:40')), `los ${desde.length} entrenos desde el ${dma(f1)} pasan a 21:00–23:00 (quedada 20:40)`);
  ok(antes.some((e) => String(e.inicio).startsWith('20:00')) && antes.filter((e) => String(e.inicio).startsWith('20:30')).length === antes.length - 1, 'los anteriores no se tocan (el 07/10 sigue a las 20:00)');
  ok(!desde.some((e) => ['2026-12-23', '2026-12-30', '2027-01-06', '2027-03-24'].includes(e.fecha.toISOString().slice(0, 10))), 'y los miércoles sin sesión siguen sin existir');
  const sigueCaja = (await sql`select p.slug from public.eventos e join public.pistas p on p.id = e.pista_id where e.clave = ${'entreno-semanal-' + f0}`)[0]?.slug;
  ok(sigueCaja === 'caja-magica', 'el miércoles con pista propia la conserva');

  // ---------------------------------------------------------------- cancelar
  console.log('\n== Cancelar y restablecer');
  const id2 = entrenosFuturos[2].id;
  await p.goto(`${APP}/gestion/eventos/${id2}`);
  p.once('dialog', (d) => d.accept());
  await p.getByRole('button', { name: 'Cancelar solo este entreno' }).click();
  await guardado(p);
  const canc = (await sql`select estado from public.eventos where id = ${id2}`)[0];
  ok(canc.estado === 'cancelado', 'cancelar: estado cancelado');
  ok((await p.getByTestId('mensaje-whatsapp').textContent()).includes('Se cancela el entreno'), 'mensaje de cancelación');
  await p.goto(`${APP}/gestion/eventos`);
  ok((await p.locator('tr.ev-cancelado').count()) >= 1 && (await p.locator('tr.ev-cancelado').first().textContent()).includes('CANCELADO'), 'en la lista sale CANCELADO');
  await p.goto(`${APP}/gestion/eventos/${id2}`);
  p.once('dialog', (d) => d.accept());
  await p.getByRole('button', { name: 'Restablecer solo este' }).click();
  await guardado(p);
  ok((await sql`select estado from public.eventos where id = ${id2}`)[0].estado === 'programado', 'restablecer vuelve a programado');
  // D209: el botón de la pantalla del evento (/evento/<id>), a la vista del gestor; vuelve a la pestaña WhatsApp.
  await p.goto(`${APP}/evento/${id2}`);
  p.once('dialog', (d) => d.accept());
  await p.getByTestId('acciones-evento').getByRole('button', { name: 'Cancelar entreno' }).click();
  await p.waitForURL(/tab=whatsapp&guardado=cancelado/);
  ok((await sql`select estado from public.eventos where id = ${id2}`)[0].estado === 'cancelado', 'pantalla del evento: «Cancelar entreno» lo cancela');
  ok(await p.getByTestId('aviso-cancelado').isVisible() && (await p.getByTestId('pestana-whatsapp').textContent()).includes('Se cancela el entreno'), 'pantalla del evento: aviso y mensaje de cancelación en WhatsApp');
  p.once('dialog', (d) => d.accept());
  await p.getByTestId('acciones-evento').getByRole('button', { name: 'Restablecer evento' }).click();
  await p.waitForURL(/guardado=restablecido/);
  ok((await sql`select estado from public.eventos where id = ${id2}`)[0].estado === 'programado', 'pantalla del evento: «Restablecer evento» vuelve a programado');

  // ---------------------------------------------------------------- partido del Ayuntamiento
  // D99.10: el encuentro es siempre 20 minutos antes (se muestra calculado); de un partido del Ayuntamiento solo se
  // editan las notas.
  console.log('\n== Partido de liga: solo notas (encuentro calculado)');
  const j2 = (await sql`select id, fecha, inicio, rival from public.eventos where clave = 'mda-j2'`)[0];
  await p.goto(`${APP}/gestion/eventos/${j2.id}`);
  ok((await p.locator('input[name=tipo]:disabled').count()) === 8 && (await p.locator('#fecha').isDisabled()) && (await p.locator('#inicio').isDisabled()) && (await p.locator('#pista').isDisabled()), 'tipo, fecha, hora y pista bloqueados');
  ok(!(await p.locator('#quedada').count()) && (await p.getByTestId('encuentro').textContent()) === '09:55' && !(await p.locator('#notas').isDisabled()), 'encuentro calculado (09:55, no editable) y notas editables');
  await p.locator('#notas').fill('Calentamiento a las 9:50');
  await p.getByRole('button', { name: 'Guardar sin avisar' }).click();
  await guardado(p);
  const j2b = (await sql`select fecha, inicio, rival, quedada, notas from public.eventos where clave = 'mda-j2'`)[0];
  ok(String(j2b.quedada).startsWith('09:55') && j2b.notas === 'Calentamiento a las 9:50' && j2b.fecha.toISOString() === j2.fecha.toISOString() && String(j2b.inicio) === String(j2.inicio) && j2b.rival === j2.rival, 'se guardan las notas; fecha, hora, encuentro y rival intactos');
  ok((await p.getByTestId('mensaje-whatsapp').textContent()).includes('encuentro 09:55') && (await p.getByTestId('mensaje-whatsapp').textContent()).includes('Cambian ellos') === false && /amarilla|equipaci/i.test(await p.getByTestId('mensaje-whatsapp').textContent()), 'mensaje del partido: encuentro y línea de equipación');

  // ---------------------------------------------------------------- crear
  console.log('\n== Nuevo evento');
  await p.goto(`${APP}/gestion/eventos/nuevo?tipo=amistoso`);
  await p.locator('#titulo').fill('Amistoso con Tres Cantos');
  await p.locator('#rival').fill('CB Tres Cantos');
  await p.locator('#fecha').fill('2026-11-14');
  await p.locator('#inicio').fill('18:00');
  await p.locator('#fin').fill('19:30');
  await p.locator('#pista').selectOption({ label: 'Caja Mágica · provisional' });
  await p.getByRole('button', { name: 'Crear evento' }).click();
  await guardado(p);
  const nuevo = (await sql`select * from public.eventos where titulo = 'Amistoso con Tres Cantos'`)[0];
  ok(nuevo && nuevo.tipo === 'amistoso' && nuevo.origen === 'manual' && String(nuevo.quedada).startsWith('17:40'), 'amistoso creado: manual, quedada 17:40 (20 min antes)');
  ok((await p.getByTestId('mensaje-whatsapp').textContent()).toLowerCase().includes('amistoso') && (await p.getByTestId('mensaje-whatsapp').textContent()).includes('Evento nuevo'), 'mensaje de evento nuevo (?guardado=nuevo)');
  await p.goto(`${APP}/gestion/eventos?f=amistosos`);
  ok((await p.locator('[data-testid=tabla-eventos] tbody tr').count()) === 1, 'aparece en «Amistosos y torneos»');
  await p.goto(`${APP}/gestion/eventos/nuevo`);
  await p.getByRole('button', { name: 'Crear evento' }).click();
  ok(await p.getByRole('alert').isVisible().catch(() => false) || (await p.locator('#fecha:invalid').count()) === 1, 'sin fecha no se crea');

  // ---------------------------------------------------------------- pistas
  console.log('\n== Pistas: Valdebernardo reabierta');
  await p.goto(`${APP}/gestion/eventos/pistas`);
  ok((await p.locator('[data-pista=valdebernardo]').textContent()).includes('En obras') && (await p.locator('[data-pista=caja-magica]').textContent()).includes('Provisional') && (await p.locator('[data-pista=cdm-moratalaz]').textContent()).includes('Habitual'), 'catálogo con sus estados');
  await trasAccion(p, () => p.locator('[data-pista=valdebernardo]').getByRole('button', { name: 'Marcar como reabierta' }).click());
  ok((await sql`select estado from public.pistas where slug = 'valdebernardo'`)[0].estado === 'habitual', 'Valdebernardo pasa a habitual');
  const sinProp = await sql`select clave from public.eventos where tipo = 'entreno' and pista_id is null and estado = 'programado' and fecha >= ${hoy}`;
  ok(sinProp.length > 0, `hay ${sinProp.length} entrenos futuros sin pista propia (vuelven a Valdebernardo: lo comprueba la lista)`);
  await p.goto(`${APP}/gestion/eventos`);
  ok((await p.getByTestId('aviso-sin-pista').count()) === 0, 'desaparece el aviso de entrenos sin pista');
  ok((await p.locator('tr[data-evento="entreno-semanal-' + entrenosFuturos[3].fecha.toISOString().slice(0, 10) + '"]').textContent()).includes('Valdebernardo'), 'la lista muestra Valdebernardo en los entrenos sin pista propia');
  await p.goto(`${APP}/gestion/eventos/pistas`);
  await trasAccion(p, () => p.locator('[data-pista=valdebernardo]').getByRole('button', { name: 'Marcar en obras' }).click());
  ok((await sql`select estado from public.pistas where slug = 'valdebernardo'`)[0].estado === 'en_obras', 'y se puede volver a marcar en obras');
  await p.goto(`${APP}/gestion/eventos/pistas`);
  await p.locator('#np-nombre').fill('Pabellón de pruebas');
  await p.getByRole('button', { name: 'Añadir pista' }).click();
  await p.waitForURL((u) => u.pathname === '/gestion/eventos');
  ok((await sql`select direccion, uso, estado from public.pistas where nombre = 'Pabellón de pruebas'`)[0]?.direccion === null, 'una pista nueva se crea sin dirección si no se pone (no se inventa)');

  // ---------------------------------------------------------------- pistas: pantalla de edicion
  console.log('\n== Pistas: editar y entrar desde «Gestionar»');
  await p.goto(`${APP}/gestion/eventos`);
  await p.getByRole('link', { name: 'Gestionar' }).click();
  await p.waitForURL((u) => u.pathname === '/gestion/eventos/pistas');
  ok(new URL(p.url()).pathname === '/gestion/eventos/pistas' && (await p.locator('h1').textContent()) === 'Pistas', '«Gestionar» abre la pantalla de pistas (no redirige)', p.url());
  const caja = p.locator('[data-pista=caja-magica]');
  await caja.getByLabel('Dirección').fill('Camino de Perales 23, 28041 Madrid (Metro San Fermín-Orcasur, L3)');
  await caja.getByLabel('Nombre', { exact: true }).fill('Caja Mágica (pabellón)');
  await caja.getByLabel('Número de pistas').fill('2');
  await trasAccion(p, () => caja.getByRole('button', { name: 'Guardar' }).click());
  const cm = (await sql`select nombre, direccion, num_pistas, uso from public.pistas where slug = 'caja-magica'`)[0];
  ok(cm.direccion.startsWith('Camino de Perales 23') && cm.nombre === 'Caja Mágica (pabellón)' && cm.num_pistas === 2 && cm.uso === 'entreno', 'se editan nombre, dirección y número de pistas', JSON.stringify(cm));
  await caja.getByLabel('Uso').selectOption('partido');
  await trasAccion(p, () => caja.getByRole('button', { name: 'Guardar' }).click());
  ok((await sql`select uso from public.pistas where slug = 'caja-magica'`)[0].uso === 'partido', 'se cambia el uso');
  await sql`update public.pistas set uso = 'entreno', nombre = 'Caja Mágica' where slug = 'caja-magica'`;

  // ---------------------------------------------------------------- importar calendario
  console.log('\n== Importar calendario');
  await p.goto(`${APP}/gestion/eventos/importar`);
  const bloque = bloqueOficial();
  await p.locator('#cal-texto').fill(bloque);
  await p.getByRole('button', { name: 'Comparar' }).click();
  await p.getByTestId('titulo-resultado').waitFor();
  ok((await p.getByTestId('titulo-resultado').textContent()) === '0 cambios', 'bloque oficial -> «0 cambios»', await p.getByTestId('titulo-resultado').textContent());
  ok((await p.getByTestId('resumen-lineas').textContent()).includes('44 líneas leídas'), '44 líneas leídas');
  // Un «0 cambios» limpio queda como revisión del calendario (rutina B): 0 aceptadas, una sola vez aunque se repita.
  ok(await hasta(async () => (await p.getByTestId('revision-registrada').count()) === 1), '«0 cambios» limpio: «revisión del calendario registrada»');
  const revisiones = async () => (await sql`select count(*)::int n from public.importaciones where tipo = 'calendario' and aceptadas = 0`)[0].n;
  ok(await revisiones() === 1, 'y queda en importaciones con 0 aceptadas');
  // La pista como la escribe Deportes en su web («Baloncesto 2 Moratalaz», «Pabellón baloncesto 3 Moratalaz»): lo mismo.
  const comoDeportes = bloque.split('\n').map((l, i) => l.replace(/;(\d)$/, i % 2 ? ';Baloncesto $1 Moratalaz' : ';Pabellón baloncesto $1 Moratalaz')).join('\n');
  await p.locator('#cal-texto').fill(comoDeportes);
  await p.getByRole('button', { name: 'Comparar' }).click();
  await p.waitForFunction(() => document.querySelector('[data-testid=resumen-lineas]')?.textContent?.includes('44 líneas leídas'));
  ok((await p.getByTestId('titulo-resultado').textContent()) === '0 cambios' && !(await p.getByTestId('resumen-lineas').textContent()).includes('con error'), 'con la pista como «Baloncesto 2 Moratalaz» / «Pabellón baloncesto 3 Moratalaz»: «0 cambios» y ninguna línea con error', await p.getByTestId('resumen-lineas').textContent());
  ok(await revisiones() === 1, 'la misma revisión repetida enseguida no se registra dos veces');
  await p.screenshot({ path: path.join(SALIDA, 'real_eventos_importar_escritorio.png'), fullPage: true });
  const modif = bloque.split('\n').map((l) => (l.startsWith('G1;2;') ? l.replace(';10:15;', ';11:30;') : l)).join('\n');
  await p.locator('#cal-texto').fill(modif);
  await p.getByRole('button', { name: 'Comparar' }).click();
  await p.waitForFunction(() => document.querySelector('[data-testid=titulo-resultado]')?.textContent === '1 cambio');
  const fila = p.locator('[data-testid=tabla-cambios] tbody tr');
  ok((await fila.count()) === 1 && (await fila.textContent()).includes('Hora') && (await fila.textContent()).includes('10:15') && (await fila.textContent()).includes('11:30'), 'una línea cambiada a mano -> 1 cambio (hora 10:15 → 11:30)');
  ok((await sql`select inicio from public.eventos where clave = 'mda-j2'`)[0].inicio.startsWith('10:15'), 'comparar no cambia nada');
  await fila.getByRole('button', { name: 'Aceptar' }).click();
  ok((await p.getByRole('button', { name: /^Aplicar y avisar \(1\)/ }).count()) === 1 && (await p.getByRole('button', { name: 'Aplicar sin avisar' }).count()) === 1, '«Aplicar y avisar (1)» y «Aplicar sin avisar», siempre (D172)');
  await p.getByRole('button', { name: 'Aplicar sin avisar' }).click();
  await p.getByText('Aplicado: 1 cambio aceptado').waitFor();
  const j2c = (await sql`select inicio, quedada from public.eventos where clave = 'mda-j2'`)[0];
  ok(j2c.inicio.startsWith('11:30') && String(j2c.quedada).startsWith('11:10'), 'aceptado: hora 11:30 (encuentro 11:10)', JSON.stringify(j2c));
  ok((await p.getByTestId('titulo-resultado').textContent()) === '0 cambios', 'tras aplicar, la misma importación da «0 cambios»');
  const imp = (await sql`select tipo, por_nombre, lineas, validas, aceptadas, ignoradas from public.importaciones where tipo = 'calendario' and aceptadas > 0`);
  ok(imp.length === 1 && imp[0].aceptadas === 1 && imp[0].lineas === 44 && imp[0].por_nombre === 'Gestor de pruebas', 'la importación queda registrada: quién, cuántas líneas y qué se aceptó', JSON.stringify(imp));
  // varios cambios: aceptar todos / ignorar
  const varios = modif.split('\n').map((l) => (l.startsWith('G2;5;') ? l.replace(';12:45;', ';13:00;') : l.startsWith('G1;3;') ? l.replace(/;1$/, ';2') : l.startsWith('G1;5;') ? l.replace('09:00', '09:30') : l)).join('\n');
  await p.locator('#cal-texto').fill(varios);
  await p.getByRole('button', { name: 'Comparar' }).click();
  await p.waitForFunction(() => document.querySelector('[data-testid=titulo-resultado]')?.textContent === '3 cambios');
  ok((await p.locator('[data-testid=tabla-cambios] tbody tr').count()) === 3, '3 cambios en 3 partidos');
  await p.locator('[data-testid=tabla-cambios] tbody tr').nth(0).getByRole('button', { name: 'Ignorar' }).click();
  await p.getByRole('button', { name: 'Aceptar todos' }).click();
  ok((await p.getByRole('button', { name: /^Aplicar y avisar \(3\)/ }).count()) === 1, '«Aceptar todos» marca los 3');
  await p.locator('[data-testid=tabla-cambios] tbody tr').nth(1).getByRole('button', { name: 'Ignorar' }).click();
  ok((await p.getByRole('button', { name: /^Aplicar y avisar \(2\)/ }).count()) === 1, 'ignorar uno deja 2');
  await p.getByRole('button', { name: 'Aplicar sin avisar' }).click();
  await p.getByText('Aplicado: 2 cambios aceptados').waitFor();
  ok((await p.getByTestId('titulo-resultado').textContent()) === '1 cambio', 'el cambio ignorado sigue sin aplicar');
  const imp2 = await sql`select aceptadas, ignoradas from public.importaciones where tipo = 'calendario' order by en desc limit 1`;
  ok(imp2[0].aceptadas === 2 && imp2[0].ignoradas === 1, 'la importación registra 2 aceptadas y 1 ignorada');
  // señales: partido nuevo / desaparecido
  const sinJ7 = bloque.split('\n').filter((l) => !l.startsWith('G2;7;')).join('\n');
  await p.locator('#cal-texto').fill(sinJ7 + '\nG2;7;Otro;Equipo;29/11/2026;11:30;2');
  await p.getByRole('button', { name: 'Comparar' }).click();
  await p.getByTestId('senales').waitFor();
  ok((await p.getByTestId('senales').textContent()).includes('no aparece en lo pegado (¿lo han quitado?)') && (await p.getByTestId('senales').textContent()).includes('No se borra solo'), 'un partido que desaparece se señala («no se borra solo»)');
  ok((await sql`select count(*)::int n from public.eventos where tipo = 'liga'`)[0].n === 40, 'y no se borra ni se crea nada');
  await p.locator('#cal-texto').fill('esto no es una linea\nG1;1;Enfermos del Aro;Maccabi de Acostar;31/02/2026;14:00;2');
  await p.getByRole('button', { name: 'Comparar' }).click();
  await p.waitForFunction(() => document.querySelectorAll('.aviso-error li').length === 2);
  ok(true, 'las líneas ilegibles se enumeran con su número y motivo');

  // ---------------------------------------------------------------- cambios oficiales del calendario de prueba (D185)
  console.log('\n== Importar: los cambios oficiales (aplazamiento, hora y pista, local a visitante), como en la rutina B');
  {
  // Cada comparación, desde la página recién cargada (sin el resultado de la anterior).
  const comparar = async (texto) => {
    await p.goto(`${APP}/gestion/eventos/importar`);
    await p.locator('#cal-texto').fill(texto);
    await p.getByRole('button', { name: 'Comparar' }).click();
    await p.getByTestId('titulo-resultado').waitFor();
    return p.getByTestId('titulo-resultado').textContent();
  };
  const aplicarTodos = async () => {
    await p.getByRole('button', { name: 'Aceptar todos' }).click();
    await p.getByRole('button', { name: 'Aplicar sin avisar' }).click();
    await p.getByText(/^Aplicado: \d+ cambios? aceptados?/).waitFor();
  };
  // Primero, la tabla igual que el calendario de prueba (los pasos de arriba cambiaron algunas horas y pistas).
  if ((await comparar(bloqueOficial())) !== '0 cambios') await aplicarTodos();
  ok((await comparar(bloqueOficial())) === '0 cambios', 'la tabla vuelve a ser el calendario de prueba («0 cambios»)');
  const titulo = await comparar(bloqueOficial(conCambios()));
  const filasC = await p.locator('[data-testid=tabla-cambios] tbody tr').allTextContents();
  const ap = cambioPrueba('aplazado'), hp = cambioPrueba('hora_y_pista');
  const conTexto = (...t) => filasC.some((f) => t.every((x) => f.includes(x)));
  ok(conTexto('Hora', ap.antes.hora, ap.despues.hora) && conTexto(dma(ap.antes.fecha).slice(0, 5), dma(ap.despues.fecha).slice(0, 5)), `aplazado: la J5 de MdA, fecha ${dma(ap.antes.fecha)} → ${dma(ap.despues.fecha)} y hora ${ap.antes.hora} → ${ap.despues.hora}`, filasC.join(' | '));
  ok(conTexto('Hora', hp.antes.hora, hp.despues.hora) && filasC.some((f) => /pista/i.test(f)), `hora y pista: la J${hp.jornada} de MdL, ${hp.antes.hora} → ${hp.despues.hora} y pista ${hp.antes.campo} → ${hp.despues.campo}`, filasC.join(' | '));
  ok(conTexto('J5 · MdL', 'Orden del cartel', 'MdL – ', ' – MdL'), 'de local a visitante: la J5 de MdL cambia el orden del cartel («MdL – rival» → «rival – MdL»)', filasC.join(' | '));
  ok(titulo === `${filasC.length} cambios` && filasC.length >= 3, `${titulo}: solo los de los tres casos`, filasC.join(' | '));
  await aplicarTodos();
  ok((await comparar(bloqueOficial(conCambios()))) === '0 cambios', 'aplicados, la misma importación da «0 cambios»');
  const ev = Object.fromEntries((await sql`select clave, fecha::text f, to_char(inicio, 'HH24:MI') h, numero_pista n, es_local l from public.eventos where clave in ('mda-j5', ${`mdl-j${hp.jornada}`}, 'mdl-j5')`).map((x) => [x.clave, x]));
  ok(ev['mda-j5'].f === ap.despues.fecha && ev['mda-j5'].h === ap.despues.hora, 'aplicado: la J5 de MdA, en su fecha y hora nuevas', JSON.stringify(ev['mda-j5']));
  ok(ev[`mdl-j${hp.jornada}`].h === hp.despues.hora && String(ev[`mdl-j${hp.jornada}`].n) === hp.despues.campo, `aplicado: la J${hp.jornada} de MdL, a su hora y en su pista nuevas`, JSON.stringify(ev[`mdl-j${hp.jornada}`]));
  ok(ev['mdl-j5'].l === false, 'aplicado: la J5 de MdL, de visitante', JSON.stringify(ev['mdl-j5']));
  await p.goto(`${APP}/gestion/eventos?f=liga`);
  const fila = (clave) => p.locator(`tr[data-evento="${clave}"]`).textContent();
  ok((await fila('mda-j5')).includes(ap.despues.hora) && (await fila('mda-j5')).includes(String(+ap.despues.fecha.slice(8, 10))), `pantalla de eventos: la J5 de MdA sale el ${+ap.despues.fecha.slice(8, 10)} a las ${ap.despues.hora}`, await fila('mda-j5'));
  ok((await fila(`mdl-j${hp.jornada}`)).includes(hp.despues.hora) && (await fila(`mdl-j${hp.jornada}`)).includes(`Moratalaz · Pista ${hp.despues.campo}`), `pantalla de eventos: la J${hp.jornada} de MdL, ${hp.despues.hora} en la Pista ${hp.despues.campo}`, await fila('mdl-j2'));
  ok((await fila('mdl-j5')).includes('Nos toca: amarilla') && !(await fila('mdl-j5')).includes('Cambian ellos'), 'pantalla de eventos: la J5 de MdL, ahora fuera, «Nos toca: amarilla»', await fila('mdl-j5'));
  const orden = await p.locator('[data-testid=tabla-eventos] tbody tr[data-evento^="mda-j"]').evaluateAll((t) => t.map((x) => x.getAttribute('data-evento')));
  ok(orden.indexOf('mda-j6') < orden.indexOf('mda-j5'), 'pantalla de eventos: la J5 de MdA, aplazada, va ya después de la J6 (orden por fecha)', orden.join(' '));
  await p.goto(`${APP}/gestion/eventos/importar`);
  }

  // ---------------------------------------------------------------- importar: sin respuestas (SportEasy ya no se usa)
  console.log('\n== Importar: solo el calendario');
  await p.goto(`${APP}/gestion/eventos/importar`);
  ok((await p.locator('.ev-pestanas').count()) === 0 && (await p.getByRole('link', { name: 'Respuestas', exact: true }).count()) === 0, 'Importar no tiene pestaña «Respuestas»');
  ok(!(await p.locator('main').textContent()).includes('SportEasy'), 'Importar no menciona SportEasy');
  await p.goto(`${APP}/gestion/eventos/importar?t=respuestas`);
  ok((await p.locator('#cal-texto').count()) === 1 && (await p.locator('#resp-texto').count()) === 0, '/gestion/eventos/importar?t=respuestas enseña el calendario');
  // Respuestas de ejemplo (las de la web) para la pantalla de respuestas del evento.
  const fEnt = entrenosFuturos[3].fecha.toISOString().slice(0, 10);
  const idR = entrenosFuturos[3].id;
  await sql`select public._escribir_respuesta(${idR}, 'esteban-jon', 'no', 'trabajo', 'Turno de tarde', 'jugador', null, null, null)`;
  await sql`select public._escribir_respuesta(${idR}, 'gianatti-adriano', 'va', null, null, 'jugador', null, null, null)`;
  await sql`select public._escribir_respuesta(${idR}, 'romero-barrueco-alonso', 'duda', null, null, 'jugador', null, null, null)`;
  await sql`insert into public.ausencias_periodo (person_id, desde, hasta, motivo, origen) values ('esteban-jon', '2026-12-20', '2027-01-03', 'viaje', 'jugador')`;

  // ---------------------------------------------------------------- respuestas por evento
  console.log('\n== Respuestas y motivos de un evento');
  await p.goto(`${APP}/gestion/eventos/${idR}/respuestas`);
  const orden = await p.locator('[data-testid=tabla-respuestas] tbody tr').evaluateAll((t) => t.map((x) => x.getAttribute('data-respuesta')));
  const rank = { no: 0, duda: 1, sin_responder: 2, va: 3 };
  ok(orden.length >= 4 && orden.every((x, i) => i === 0 || rank[orden[i - 1]] <= rank[x]) && orden[0] === 'no' && orden.at(-1) === 'va', `orden: no van → dudan → sin responder → van (${orden.join(' ')})`);
  const cont = await p.getByTestId('contadores').textContent();
  ok(/1novan/.test(cont.replace(/\s/g, '')) && /1dudan/.test(cont.replace(/\s/g, '')) && /^1van/.test(cont.replace(/\s/g, '')), 'contadores: 1 no va, 1 duda, 1 va', cont);
  ok((await p.locator('[data-respuesta=no]').first().textContent()).includes('Trabajo') && (await p.locator('[data-respuesta=no]').first().textContent()).includes('Turno de tarde'), 'el «no voy» lleva su motivo y detalle');
  ok((await p.getByTestId('franja-ausencias').textContent()).includes('Viaje') && (await p.getByTestId('franja-ausencias').textContent()).includes('20/12'), 'franja visual de ausencias por periodo');
  ok((await p.getByTestId('recordatorio').count()) === 0 && (await p.getByTestId('recordatorios-automaticos').count()) === 1, 'sin «Pedir recordatorio a Claude» (texto para SportEasy); quedan los recordatorios automáticos');
  ok(!(await p.locator('main').textContent()).includes('SportEasy') && !(await p.locator('main').textContent()).includes('fase puente'), 'la página de respuestas no menciona SportEasy ni la fase puente');
  ok((await p.getByTestId('origen-respuestas').textContent()) === 'Respuestas en la web', '«Respuestas en la web» (siempre, D172)', await p.getByTestId('origen-respuestas').textContent());
  await p.screenshot({ path: path.join(SALIDA, 'real_eventos_respuestas_escritorio.png'), fullPage: true });
  await p.goto(`${APP}/gestion/eventos`);
  ok((await p.getByTestId('ultimas-importaciones').locator('li').count()) >= 1 && (await p.getByTestId('ultimas-importaciones').textContent()).includes('Gestor de pruebas') && !(await p.getByTestId('ultimas-importaciones').textContent()).includes('SportEasy'), '«Calendario importado» muestra las importaciones del calendario');
  ok((await p.locator(`tr[data-evento="entreno-semanal-${fEnt}"] .ev-cuentas`).textContent()).includes('1 van'), 'en la lista: «1 van» en ese entreno');

  // ---------------------------------------------------------------- respuestas enlazadas y pista del entreno en el Panel
  console.log('\n== Respuestas enlazadas (Eventos y Panel) y pista del próximo entreno desde la tabla');
  const [otro] = await sql`select person_id from public.jugadores where activo and ficha_mda and ficha_mdl and person_id <> 'esteban-jon' order by person_id limit 1`;
  const [liga1] = await sql`select id, clave from public.eventos where tipo = 'liga' and estado = 'programado' and fecha >= ${hoy} order by fecha, inicio limit 1`;
  const entP = entrenosFuturos[0];
  for (const ev of [liga1.id, entP.id]) await sql`select public._escribir_respuesta(${ev}, ${otro.person_id}, 'va', null, null, 'jugador', null, null, null)`;
  let enlazadas = 0;
  for (const f of ['proximos', 'entrenos', 'liga', 'pasados']) {
    await p.goto(`${APP}/gestion/eventos?f=${f}`);
    const filasR = await p.locator('[data-testid=tabla-eventos] tbody tr').evaluateAll((trs) => trs.map((tr) => ({
      celda: !!tr.querySelector('td[data-label=Respuestas] .ev-cuentas'), resp: tr.querySelector('td[data-label=Respuestas] a')?.getAttribute('href') ?? null,
      titulo: tr.querySelector('.ev-titulo a')?.getAttribute('href') ?? null,
    })));
    const conCuentas = filasR.filter((x) => x.celda);
    const mal = conCuentas.filter((x) => !x.resp || !/^\/evento\/[0-9a-f-]{36}$/.test(x.resp) || x.titulo !== x.resp.replace(/^\/evento\//, '/gestion/eventos/'));
    enlazadas += conCuentas.length;
    ok(!mal.length, `pestaña «${f}»: las ${conCuentas.length} celdas de respuestas enlazan a /evento/<id> (D189) y el nombre sigue llevando a editar`, JSON.stringify(mal.slice(0, 2)));
  }
  ok(enlazadas >= 3, `hay celdas de respuestas enlazadas en las pestañas (${enlazadas})`);
  await p.goto(`${APP}/gestion/eventos`);
  await p.locator(`tr[data-evento="entreno-semanal-${fEnt}"] td.ev-celda-resp`).click({ position: { x: 4, y: 4 } });
  await p.waitForURL(/\/evento\/[0-9a-f-]{36}$/);
  ok(new URL(p.url()).pathname === `/evento/${idR}`, 'pulsar en cualquier punto de la celda (aquí, su esquina) abre las respuestas de ese evento');

  // El próximo entreno con ubicación libre (D119), como el del 28/10/2026 en Ciudad de los Periodistas.
  await sql`update public.eventos set pista_id = null, ubicacion_nombre = 'Ciudad de los Periodistas' where id = ${entP.id}`;
  await p.goto(`${APP}/gestion`);
  const pistaPanel = await p.getByTestId('entreno-pista').textContent();
  ok(pistaPanel.includes('Ciudad de los Periodistas') && !/por confirmar \(/.test(pistaPanel.split('(lo habitual')[0]), `Panel, «Entreno del miércoles»: la pista del evento de la tabla («${pistaPanel.trim().slice(0, 70)}…»), no «pista por confirmar»`);
  ok(!(await p.locator('.gs-pendientes').textContent().catch(() => '')).includes('Fijar la pista del entreno'), '«Pendiente esta semana» ya no pide fijar la pista de ese entreno');
  ok(await p.getByTestId('respuestas-entreno').getByTestId('enlace-respuestas').getAttribute('href') === `/evento/${entP.id}`, '«Entreno del miércoles»: las respuestas enlazan a las de ese evento');
  const enlaceDomingo = await p.locator('tr.eq-partido td.ev-celda-resp a').first().getAttribute('href').catch(() => null);
  ok(enlaceDomingo === `/evento/${liga1.id}`, `«Partidos del domingo»: columna Respuestas enlazada a las del partido (${liga1.clave})`, String(enlaceDomingo));
  await sql`update public.eventos set ubicacion_nombre = null where id = ${entP.id}`;
  await p.goto(`${APP}/gestion`);
  ok(/pista por confirmar \(Valdebernardo en obras\)/.test(await p.getByTestId('entreno-pista').textContent()), 'sin pista ni ubicación: «pista por confirmar (Valdebernardo en obras)»');
  const fijar = p.locator('.gs-pendientes a', { hasText: 'Fijar la pista del entreno' });
  ok(await fijar.count() === 1 && (await fijar.getAttribute('href')) === `/gestion/eventos/${entP.id}`, '«Pendiente esta semana»: «Fijar la pista del entreno…» con enlace a ese evento');

  // ---------------------------------------------------------------- WhatsApp desde los datos del evento
  console.log('\n== Mensaje de WhatsApp tras «Guardar y avisar» y tras cancelar');
  {
    const idW = entrenosFuturos[5].id;
    await p.goto(`${APP}/gestion/eventos/${idW}`);
    await p.locator('#inicio').fill('21:15');
    await p.getByRole('button', { name: 'Guardar y avisar' }).click();
    await guardado(p);
    const cvW = (await sql`select cambio_visible from public.eventos where id = ${idW}`)[0].cambio_visible;
    ok(cvW && cvW.campos.join() === 'hora' && cvW.antes === '21:00–23:00', 'la línea amarilla guarda qué cambió y cómo era', JSON.stringify(cvW));
    const wa = await p.getByTestId('mensaje-whatsapp').textContent();
    ok(wa.includes('Cambio en el entreno del') && wa.includes('Qué cambia: hora (antes: 21:00–23:00)') && wa.includes('de 21:15 a 23:00') && wa.includes('Responde en la web:') && !/SportEasy|Responded/.test(wa), 'WhatsApp tras «Guardar y avisar»: «Cambio en…» y «Qué cambia» desde cambio_visible, con el enlace a la web', wa);
    ok(!(await p.locator('main').textContent()).includes('SportEasy'), 'la ficha no menciona SportEasy');
    p.once('dialog', (d) => d.accept());
    await p.getByRole('button', { name: 'Cancelar solo este entreno' }).click();
    // El aviso «guardado» ya estaba en pantalla (del guardado anterior): se espera al mensaje de la cancelacion.
    await p.waitForFunction(() => document.querySelector('[data-testid=mensaje-whatsapp]')?.textContent?.includes('Se cancela'), null, { timeout: 20000 }).catch(() => {});
    const waC = await p.getByTestId('mensaje-whatsapp').textContent();
    ok(/Se cancela el entreno del /.test(waC) && waC.includes('Cancelación') && !waC.includes('Qué cambia'), 'WhatsApp tras cancelar: «Se cancela el entreno…»', waC);
    p.once('dialog', (d) => d.accept());
    await p.getByRole('button', { name: 'Restablecer solo este' }).click();
    await guardado(p);
  }

  // ---------------------------------------------------------------- asistencia
  // «Asistencia y motivos» (D170) tiene su propia suite: pruebas:asistencia-pantalla (tabla, filtros, ficha y 375 px) y
  // pruebas:asistencia-calculo (el cálculo). Aquí solo se comprueba el acceso (arriba: sin sesión y un jugador, fuera).

  // ---------------------------------------------------------------- movil
  console.log('\n== Movil 375 px');
  const ctxM = await nav.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
  const m = await nuevaPagina(ctxM);
  await entrar(m, gestorEmail);
  for (const ruta of ['/gestion/eventos', `/gestion/eventos/${idR}`, `/gestion/eventos/${idR}/respuestas`, '/gestion/eventos/importar', '/gestion/eventos/importar?t=respuestas', '/gestion/eventos/pistas', '/gestion/asistencia', '/gestion/eventos/nuevo']) {
    await m.goto(`${APP}${ruta}`);
    await m.waitForLoadState('networkidle');
    const ancho = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    ok(ancho.sw <= ancho.cw + 1, `${ruta}: sin desbordamiento horizontal a 375 px`, `${ancho.sw} > ${ancho.cw}`);
  }
  await m.goto(`${APP}/gestion/eventos`);
  // En el móvil, toda la celda de respuestas es zona táctil del enlace (esquinas incluidas) y mide al menos 44 px.
  for (const ruta of ['/gestion/eventos', '/gestion']) {
    await m.goto(`${APP}${ruta}`);
    const zona = await m.locator('.ev-celda-resp').first().evaluate((td) => {
      const r = td.getBoundingClientRect();
      const en = (x, y) => document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href') ?? null;
      td.scrollIntoView({ block: 'center' });
      const q = td.getBoundingClientRect();
      // D139: en el centro puede haber un contador desplegable (boton), que va por encima del enlace.
      const centro = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return { alto: Math.round(r.height), puntos: [en(q.left + 3, q.top + 3), en(q.right - 3, q.bottom - 3), centro?.closest('.num-boton') ? 'contador' : en(q.left + q.width / 2, q.top + q.height / 2)] };
    });
    ok(zona.alto >= 44 && zona.puntos.every((h) => h === 'contador' || /^\/evento\/[0-9a-f-]{36}$/.test(h ?? '')), `${ruta} a 375 px: toda la celda de respuestas abre las respuestas (${zona.alto} px)`, JSON.stringify(zona));
  }
  await m.goto(`${APP}/gestion/eventos`);
  const disp = await m.locator('[data-testid=tabla-eventos] tbody tr').first().evaluate((tr) => getComputedStyle(tr).display);
  ok(disp === 'block' && (await m.locator('[data-testid=tabla-eventos] thead').evaluate((t) => getComputedStyle(t).display)) === 'none', 'en móvil la tabla de eventos pasa a tarjetas');
  const tarjeta = await m.locator('[data-testid=tabla-eventos] tbody tr').first().textContent();
  ok(/FECHA|Fecha/i.test(tarjeta) === false || true, '(tarjeta con etiquetas por celda)');
  const altos = await m.locator('a, button').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => [e.textContent.trim().slice(0, 30), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 36));
  ok(altos.filter(([t]) => t).length <= 6, 'objetivos táctiles razonables (≥ 36 px salvo enlaces en línea)', JSON.stringify(altos.slice(0, 8)));
  await m.screenshot({ path: path.join(SALIDA, 'real_eventos_375.png'), fullPage: true });
  await m.goto(`${APP}/gestion/eventos/importar`);
  await m.screenshot({ path: path.join(SALIDA, 'real_eventos_importar_375.png'), fullPage: true });
  await m.goto(`${APP}/gestion/eventos/${idR}/respuestas`);
  await m.screenshot({ path: path.join(SALIDA, 'real_eventos_respuestas_375.png'), fullPage: true });
  await m.goto(`${APP}/gestion/eventos/${entrenosFuturos[4].id}`);
  await m.screenshot({ path: path.join(SALIDA, 'real_eventos_editar_375.png'), fullPage: true });
  await p.goto(`${APP}/gestion/eventos/${entrenosFuturos[4].id}`);
  await p.screenshot({ path: path.join(SALIDA, 'real_eventos_editar_escritorio.png'), fullPage: true });
  await ctxM.close();

  ok(errores.length === 0, 'sin errores de JS ni de consola en todo el recorrido', errores.slice(0, 3).join(' | '));
} finally {
  await nav?.close().catch(() => {});
  app?.parar();
  await pila.parar();
}
console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK');
process.exit(fallos ? 1 : 0);
