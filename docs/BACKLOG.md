# BACKLOG — Proyecto Maccabis

> Lo pendiente, por quién lo tiene que hacer. **«Orden vigente» nuevo el 31/10/2026.** **Auditado y reescrito el 30/10/2026** (`docs/auditoria-backlog`): cada «[ ]» se
> repasó contra `ESTADO.md`, `DECISIONS.md` y git. Lo hecho y lo obsoleto está en **«Histórico»** (abajo), con la prueba o la
> decisión que lo cierra; lo pendiente, aquí arriba, con su texto original. Convención del histórico: `[x]` hecho, `[~]`
> obsoleto (superado por una decisión posterior). Las líneas nuevas se añaden en su sección, no en el histórico.

## ORDEN VIGENTE (31/10/2026)

> Lo que se hace ahora, en este orden. Sustituye al «Orden vigente» del 26/09/2026 (en el «Histórico»).

**0. Estructura nueva de la web (Iván, 06/11/2026; diseño aprobado el 05/11, especificación en `docs/ESTRUCTURA_NUEVA.md`).** Por fases; **cada fase se mergea con el OK de Iván**, con el protocolo (a)–(h) de la especificación el día del merge. **Cambio del 06/11/2026 (Iván): las fases 2, 3 y 4 van juntas el mismo día, con merge sin su OK y las barreras (a)–(h) (D189).**
- [x] **Fase 1 · guardia, analítica y especificación** (`chore/guardia-y-analitica`, D187 y D188): la norma 19 aplicada en todos los scripts que escriben, revierten o crean cuentas; `db:revertir`; `d111_liga.mjs` en el repositorio; la analítica lista **sin activar** (bloque 0); `ESTRUCTURA_NUEVA.md`. **Mergeada (PR #59, `731cc80`, OK de Iván, 06/11/2026).**
- [x] **Fases 2, 3 y 4 · bloques 1 a 6 y «Yo»** (`feat/estructura-nueva`, D189, 06/11/2026): navegación, Semana, Calendario y Evento, Gestión, convocatoria con el registro de no convocados (desempate APAGADO) y el pedido de ropa activable (cerrado), Yo, Liga y Club. Estado del merge y de producción en `ESTADO.md`.
- [x] **Lo que no entró de la especificación (D189):** cerrado el 10/11/2026 (PR #72 a #76; ver «Histórico»).

**MdFantasy (D196) — en el real desde el 22/11/2026 (migraciones aplicadas, PR #88 y #89 mergeados); ABIERTO A TODOS desde el 23/11/2026 a las 11:57**
- [ ] **Iván: probarlo en el staging local** (`npm run fantasy:probar -- --confirmar <ref>`; pasos en `ESTADO.md`).
- [x] Dudas contestadas por Iván (20/11/2026): en `ESTADO.md` y D196.
- [x] Porra de los gestores abierta durante el bloqueo (Iván, 20/11/2026) y retoques de aspecto hechos (pista de fondo, podio con escalones, jornada frente a la media).
- [x] Corrección de asistencia sin mover el valor hasta la siguiente jornada; pesos de compromiso nuevos con tope semanal 6 y economía recalibrada (Iván, 20/11/2026).
- [x] Confirmado por Iván (22/11/2026): si un equipo juega dos partidos el mismo domingo (uno aplazado), la porra de ese equipo se decide con el partido de la jornada de ese día.
- [ ] **Iván: ver la pista a 1280 px** (las tarjetas la tapan casi entera; nota en `ESTADO.md`).
- [x] Nombre casado por aproximación («MENDEZ ESCANDON, FERNANDO ANTONIO» = `mendez-escandon-fernando`): confirmado por Iván (20/11/2026).
- [x] **Hecho el 22/11/2026 con su OK:** migración `20261121100000_mdfantasy` en el real con D111 y merge (PR #88).
- [x] **Hecho por Iván el 23/11/2026:** comprobaciones de la web y juego en «Abierto a todos» (11:57), sin pasar por «Solo gestores». Primera jornada que puntúa para los mánagers: 29/11.
- [ ] **Fallo:** Ajustes dice «Jornadas puntuadas: 0» con seis puntuadas.
- [ ] **Alineación de salida:** coge a los de más valor aunque hayan dicho «No va»; debería preferir a los que van.
- [ ] **«Cómo se juega»:** indicar el plazo de respuesta (martes a las 12:00) y que los gestores tampoco pueden cambiar la alineación mientras preparan la convocatoria.
- [x] **Hecho el 22/11/2026 (PR #89):** `feat/mdfantasy-respuestas` (marca de respuesta, aviso del lunes a las 20:30 a los mánagers, interruptor apagado) con su migración `20261122100000_mdfantasy_respuestas`, también con D111 y el OK de Iván.
- [ ] **Iván, tras la jornada del 13/12/2026 (tres jornadas):** repetir `npm run fantasy:respuestas -- --confirmar <ref>`, comparar con el dato de partida (9 %, 32 %, 54 %) y decidir sobre el interruptor de «rendimiento a la mitad».
- [ ] **Tras 3 o 4 jornadas jugadas de verdad:** revisar caja, ingresos y multiplicador del clausulazo en Ajustes (`docs/MDFANTASY.md`, «A revisar»).
- [ ] **Más adelante:** avisos al móvil del fantasy para los jugadores (hoy solo el del clausulazo): «cierra la jornada en 24 h y no tienes alineación», «ya están los puntos». No se han hecho para no añadir avisos sin que Iván los pida.
- [ ] **Más adelante:** premios del mes con historial (hoy se calculan al vuelo) y más logros.
- [ ] **Más adelante:** que el desempate de la convocatoria por entrenos use la asistencia real (pendiente 6 de «Pendiente de Code»), ahora que los gestores la van a responder cada semana.

**1. Bloque «Tablero, asistencias, convocatoria, scouting y migración» (31/10/2026, un PR por apartado)**
- [x] **A. Marca «reserva»** (`feat/reserva`, D158; #9, mergeada y aplicada el 01/11): `jugadores_privado.reserva`; el motor solo mete a un reserva si sin él no se cubren los mínimos o el número compensado; casilla en Gestión → Jugadores. _Migración y carga (Fernando M. y Guillermo) con el OK de Iván._
- [x] **B. Tablero y asistencia a mano** (`feat/tablero-asistencia-mano`, D159; #10, mergeada y aplicada el 01/11): el selector «Ver» con todos los eventos de la temporada; «Van / Disponible» en la barra de acciones; cambiar a mano la respuesta de cada invitado en la ficha del evento.
- [x] **C. Mensaje de convocatoria** (`feat/equipacion-convocatoria`, D160; #11, mergeada el 01/11): línea de equipación siempre presente (Bases 47 JDM 5.11), la misma en el aviso push, el WhatsApp y Scouting. (La salida «SportEasy» se va con el PR #3, `feat/cierre-sporteasy`.)
- [x] **D. Asistencias históricas de SportEasy** (`feat/asistencia-sporteasy`, D161; #7, mergeada y cargada el 01/11): SportEasy hasta el 23/10, la plataforma desde el 24/10. _Carga en el real con el OK de Iván._
- [x] **E. Scouting y Liga** (`feat/scouting-liga-fuente-unica`, D162; #14, mergeada y aplicada el 01/11): fuente única = tabla de eventos; Scouting rivales y Liga consolidada para cualquier jugador con sesión (matiza D73).
- [x] **F. Migración de GitHub Pages** (`feat/migracion-liga-equipo`, #8; mergeado el 01/11/2026): **no queda nada por migrar**: las diez pestañas (Liga, Equipo, Jugadores, Ficha, Rankings, Cuartos, Rivales, El Club, MdA y Asistencia) están en la web nueva desde el 07/10/2026 y las redirecciones están activas (`docs/MIGRACION_WEB.md`, «Estado»). Lo único abierto es decidir cuándo retirar GitHub Pages del todo (hoy solo redirige; recomendación: a final de temporada) — va en «Pendiente de Iván».
- [x] **G. Pendientes menores** (`feat/pendientes-menores`, D164; #12, mergeada el 01/11): Panel en móvil con tarjetas, «Partidos» activo, contraste de la clasificación oficial en la rutina B (D74), lienzo de EventoRespuestas/EventoImportar, textos «de noche solo si el partido es en pocas horas» (D155).
- [x] **H. Limpieza de docs** (`docs/orden-vigente-31-10`, #6; mergeado el 01/11/2026): este orden, SMTP y ESTADO.
- [x] **I. Sin ventanas de consola en Windows** (`fix/ventanas-consola`, #13, pedido por Iván el 31/10; mergeado el 01/11/2026): `windowsHide: true` en todos los procesos hijos de pruebas y utilidades, y que se cierren al terminar cada suite, también si falla. Sin cambios de comportamiento.

**2. [x] Rutina C automática** (`feat/rutina-c-automatica`, D173, 02/11/2026; PR #32 mergeado y migración aplicada): plazo el martes a las 12:00, propuesta automática tras el cierre con push a Iván, «Aprobar y avisar», recambios tras aprobar; `RUTINAS/C_CONVOCATORIA.md` v3 (la plataforma lo hace sola; Iván revisa y aprueba).

**2 bis. [x] «Claves del partido»** (`feat/scouting-claves`, D174, 02/11/2026; PR #34 mergeado con el OK de Iván): Scouting dice qué hay que saber de cada rival en dos vías («Del equipo» y «Jugadores a vigilar», reglas fijas, sin IA), con la primera de cada vía en el Panel y en «Tu próximo partido»; y la página de partido de la liga enseña «Rival por jugador» a cualquier jugador con sesión (cumple D162). Pendiente de Iván: revisar el catálogo y los umbrales (D174). Ideas para más adelante: clave de casa/fuera si se quiere (D129 la quitó de lo público), faltas recibidas si la hoja las trae, y repasar los umbrales cuando haya más jornadas (con 3 partidos, de 2 a 8 temas por rival superan el 20 %; la página enseña 3).

- [ ] **Revisar los umbrales de picos (4 triples / 20 puntos) y de la vía B de las claves del partido tras la J6**, cuando haya más partidos (D174): con 3 partidos los picos y los empates en el puesto llenan la lista.

**3. Tesorería / cuentas** (Eduardo; datos sensibles → zona protegida; D52).

## Pendiente de Code

_(D178 —contacto de WhatsApp en Gestión › Jugadores y el texto del push del «no vas por defecto»—, cerrado el 10/11/2026: ver «Histórico».)_

> Ordenado por lo que más trabajo manual le quita a Iván. Lo que necesita su OK (esquema, datos del real) lo dice.

- [ ] **D206 ampliada: una hoja con el bloque del no presentado entero a cero (0 puntos, 00:00) cuenta como vacía** cuando hay una incomparecencia apuntada en `jornadas_hojas.csv`. Hoy para la rutina (G5 J8 Barteam Osborne – Estudiabantes, 14/12/2026: se apartó la hoja a mano a `privado/hojas_apartadas/`). Con su caso en `test:hojas-ajenas`.


2. [ ] _(El contraste automático de la clasificación calculada con la oficial va en el apartado G del «Orden vigente».)_ **Evaluar los CSV de gesdeportiva.fbm.es/clubes** (clasificación y listado completo de partidos, D106) para la **rutina B**: contraste de la clasificación calculada con la oficial (D74) y posible calendario de los dos grupos sin Deportes/web.
   - Junto con: **Contrastar la clasificación calculada con la oficial** de Deportes/web (jueves 20:00) y, si hay incomparecencias, anotar sus puntos oficiales (D74).
6. [ ] Más adelante: entrenos de 4 semanas (desempate de la convocatoria) con el **pase de lista** cuando lo haya (D192; hoy cuentan las respuestas). _(«Partidos convocado» con las convocatorias aprobadas, cerrado el 10/11/2026: ver «Histórico».)_
_(9, aviso del plan con menos de un día de margen, cerrado el 10/11/2026: ver «Histórico».)_
10. [ ] D129: pista de los partidos entre rivales (el calendario que tenemos solo trae la de MdA y MdL); si se carga el calendario completo del Ayuntamiento, la página de partido la enseña. _(Puede salir del listado completo de partidos de gesdeportiva, punto 2.)_
_(11, cerrado el 10/11/2026: ver «Histórico».)_
12. [ ] **Refrescar el 211549** cuando arranque la 26/27: el dataset "temporada en curso" pasará a la nueva temporada y la 2025/26 debería aparecer en el histórico 300257. Guardar antes otra copia bruta con fecha.
13. [ ] **Agrupar las hojas de inscripción también por Nº de equipo** en `scripts/consolidar_fichas.js`. Hoy agrupa por año + equipo + competición y dentro de cada grupo se queda con la hoja de más jugadores; dos inscripciones distintas del mismo torneo caen en la misma clave y la más corta se descarta entera. Si algún año apareciera un caso donde la hoja corta tuviera a alguien que la larga no, se perdería en silencio. **Hoy no ocurre** —el único caso conocido, la 120202 de 2017, es subconjunto de la 119823 y no tiene exclusivos—, así que no corre prisa. El arreglo es incluir el Nº de equipo en la clave para que dos inscripciones **sumen**, igual que ya suman liga y torneo. No hay riesgo de doble conteo: la unión de nombres deduplica.
14. [ ] **Confirmar 2022/23** (bloque futuro): es la única temporada que quedó **sin validar** —no hay `season_2022-23.json` con el que contrastar—, así que su código se aceptó sólo por nombre dentro de Moratalaz. La 2016/17 sí quedó respaldada por los códigos de ficha.
15. [ ] **Clasificaciones**: no se han tocado en el sondeo. Criterio ya acordado: la clasificación **de la fase donde acabó Maccabi** cada año. Los recursos de clasificaciones del dataset son los n impares (1, 5, 9, 13, 16, 20, 24, 28, 32).
16. [ ] **Cruzar la fuente JDM con el histórico propio** (`season_*.json`, `personas.json`, la matriz): bloque futuro, sólo cuando la fuente JDM esté cerrada.
17. [ ] **Tapar 2013/14, 2019/20 y 2025/26 desde las actas propias**: no están en el histórico del portal (2025/26 vive en el dataset 211549 de temporada en curso).
_(18, 19 y 20, cerrados el 02/11/2026 con D172: ver «Histórico».)_


_(22, cerrado el 10/11/2026: ver «Histórico».)_
22b. [ ] **D173, primera propuesta automática REAL** (sustituye al 22): **martes 17/11/2026, 12:00, J6 del 22/11** (juegan MdA y MdL; no hay borrador previo de esa fecha). En `avisos_registro`, `conv-auto:2026-11-22:<Iván>`; en `convocatorias`, el borrador con `automatica_en`. Si en cambio sale `conv-mano:…`, es que alguien empezó el borrador a mano (regla del 10/11, ESTADO).
23. [ ] **Historial corto de las respuestas** (propuesta del 10/11/2026, caso del 22/11; necesita OK de Iván, es esquema): hoy `respuestas` guarda solo el último estado y no se puede ver si alguien cambió dos veces seguidas. Propuesta mínima: tabla `respuestas_historial` llenada por un disparador (evento, persona, respuesta, motivo, origen, quién y cuándo; **sin el detalle libre**), solo para gestores, que se borre sola a los 60 días. No recoge datos nuevos, solo conserva los cambios un tiempo. Un toque perdido en la hoja no llega al servidor y ni así se vería: para eso bastaría guardar con la respuesta cuántas veces se cambió de motivo antes de «Guardar» (un número), si Iván lo quiere.
24. [x] **Reescribir las `-real` que dependen de recuentos fijos** _(hecho el 25/11/2026, D201, `fix/real-propiedades`: comprueban propiedades contra la base del momento; `pruebas:real-mutaciones` demuestra que detectan los errores)_ (Iván, 24/11/2026, D198): `pruebas:eventos-real` e `pruebas:inicio-real` esperan un número fijo de eventos públicos (67; en el real ya hay 68) y `pruebas:solo-ficha-real` compara con la foto del 01/11 (un plan creado después la hace fallar). Fallan cada vez que alguien crea un evento o un plan, sin que el código tenga la culpa. Que comprueben propiedades (cada evento público cumple X, ninguno privado se ve) o que comparen solo lo que la migración probada pudo cambiar, no un total.
25. [x] **Salida de emergencia en otros enlaces importantes** (D198). **Hecho con D203 (25/11/2026, `fix/enlaces-sin-salida`):** todos los enlaces a `/evento/…` y `/planes/…` tienen la salida de emergencia y la comprobación de versión, con una guarda común en el layout (`GuardaEnlaces`) y sin tocar los enlaces; `pruebas:enlaces`. **Las respuestas, hechas con D199 (24/11/2026, `fix/respuesta-nunca-perdida`):** Voy / No voy / Duda, el domingo, los planes y la preferencia comprueban la versión antes de guardar, recargan si falla, y el botón se marca solo con la confirmación. También el esqueleto colgado y la vuelta a una pestaña vieja. Era lo que quedaba: los enlaces normales al evento y a los planes, sin salida propia si la navegación se colgaba sin cambiar de ruta.
26. [ ] **Prioridad baja: `refresh_token_already_used` en `GET /`** (Supabase Auth, visto el 24/11/2026 en los registros de Vercel: 3 peticiones entre el 19 y el 23/11, cada una con dos avisos). Dos peticiones a la vez renuevan la misma sesión (el proxy y la página, o dos pestañas). La segunda encuentra el token ya usado. **Riesgo:** que se le cierre la sesión a un jugador sin motivo. En los tres casos la página se sirvió igual. Mirar si el proxy y `/api/sesion` renuevan a la vez, y la opción de reutilización de Supabase (`refresh token reuse interval`).
27. [x] ~~**Aviso a los mánagers de «sin responder» (`fantasy_sin_responder`) con las importadas del 29/11**~~ **No aplica** (D200, 25/11/2026): las importadas son respuestas válidas, así que contarlas como respondidas es lo correcto.
28. [ ] **PRIORIDAD ALTA (Iván, 25/11/2026, D202), como tarde antes de septiembre de 2027 (arranque de la 2027/28): `verificar_real.mjs` por propiedades y sin restos en el real** (sigue a D201). **PROHIBIDA contra el real hasta resolver este punto:** el script se niega a arrancar sin `--pila` (código 2, con un mensaje que lo explica). Sube a prioridad alta por el riesgo de dejar sin acceso a jugadores reales. **Vía elegida (Iván): el jugador sintético.** El 25/11 se comprobó, en solo lectura, que ningún jugador real tiene hoy el correo alterado (ni rastro de `prueba-…@maccabis.invalid`, ni gestores ni campañas «PRUEBA», y los dos jugadores que toca tienen el mismo correo en los 43 volcados). Es manual y escribe en el real: crea 5 cuentas `prueba-…@maccabis.invalid` y una campaña «PRUEBA temporal», y **cambia a mano el correo de dos jugadores reales**. Lo deshace todo en un `finally`, que no se ejecuta si el proceso muere de golpe (Ctrl+C dos veces, cierre de la ventana, falta de memoria); los dos jugadores se quedarían sin poder entrar con su correo.
   - **Propiedades, no números:**
     - quitar «44» filas de calendario y «22» de clasificación de la liga (valen para la 2026/27);
     - quitar el mote «Manu» escrito en el código (el del jugador que elige);
     - comparar con la base en el momento, como las `-real` (D201).
   - **La huella de todas las tablas de `public` antes y después:** también falla si el club escribe algo mientras corre. Ceñirla a las filas que toca la prueba, o al menos decir qué tabla cambió y si fue por ella.
   - **Limpieza garantizada aunque se corte:**
     - antes de crear nada, apuntar en un fichero de `privado/tmp/` qué va a crear y qué correos cambia (con el original);
     - una segunda ejecución, o una orden propia, lee ese registro y lo deshace;
     - borrarlo solo al acabar la limpieza;
     - Ctrl+C y SIGTERM llevan a la limpieza;
     - **vía elegida: no tocar correos de jugadores reales.** Un jugador sintético `sint-…` (con su cuenta `@maccabis.invalid`), creado y borrado en la propia prueba y apuntado en el registro de antes. Así un corte a medias solo deja restos sintéticos, que la orden de huérfanos encuentra; nunca a un jugador sin acceso.
   - **Orden para detectar huérfanos** (`npm run db:temporales`, solo lectura; borrar, con `--confirmar <ref>` y el OK de Iván, norma 20). Lista:
     - cuentas de auth con `@maccabis.invalid`;
     - gestores «PRUEBA temporal»;
     - campañas «PRUEBA temporal …» y sus pedidos;
     - el registro pendiente de `privado/tmp/`, si lo hay.
   - **Al acabar:** quitar la guarda de `verificar_real.mjs` (con el OK de Iván) y la prohibición de `CLAUDE.md`.
   - **Prueba:** en la pila local, cortar la verificación a medias (matar el proceso) y comprobar que la orden encuentra los restos y que la limpieza los quita. Recuento de cuentas de auth antes y después (norma 14).
29. [ ] **PRIORIDAD BAJA (Iván, 26/11/2026, D203): comprobar la sesión en el proxy para que el esqueleto del domingo quede por encima de todo el trabajo dinámico.** **Aparcado.** **Solo se retoma si**, con el indicador del #105, los jugadores siguen viendo pantallas en blanco o esperas largas.
    - **Qué se movería:**
      - la sesión (307 a `/entrar`) y la fecha mal escrita, del layout de `/mi-zona/domingo/[fecha]` a `src/proxy.ts`;
      - «ese día hay partido»: o en el proxy (una consulta a la base) o en la página, por debajo del esqueleto (sería un 404 suave: un 200 con la pantalla de «no encontrado»).
    - **Ventajas:**
      - el layout queda sin trabajo dinámico: el esqueleto va en el prefetch junto con el árbol y desaparece la causa del blanco que se ha visto (D199, ajuste del 26/11);
      - la sesión sale gratis: el proxy ya pide el usuario a Supabase en cada página de quien tiene la cookie;
      - lo mismo serviría para `/evento`, que no tiene esqueleto por esto mismo (D198).
    - **Riesgos:**
      - no se sabe si el blanco desaparece del todo (sin comprobar: un toque antes de cualquier prefetch); el indicador seguiría como red;
      - sin cookie, hoy el proxy ni se ejecuta (ver el `matcher`): habría que añadir una regla para `/mi-zona/domingo/…`;
      - el `matcher` lleva el nombre de la cookie escrito a mano: una regla más que cambiar si cambia el proyecto de Supabase;
      - el 404 desde el proxy (reescribir a una página de «no encontrado» con estado 404) está sin probar en Next 16;
      - la consulta del partido en el proxy correría en cada petición a esa ruta, también en los prefetch (hoy la hace el layout);
      - más lógica en el proxy, que corre en todas las páginas con sesión; una redirección del proxy en una navegación del cliente hay que probarla.
    - **Qué tocaría:**
      - `src/proxy.ts` (lógica y `matcher`);
      - `src/app/mi-zona/domingo/[fecha]/layout.tsx` (quitarlo o dejarlo sin esperas), con la sesión en `page.tsx` como defensa;
      - pruebas: los 307 y 404 de `pruebas:domingo`, `pruebas:cache-publica`, `pruebas:navegacion` y el caso de la pantalla en blanco, que habría que rehacer.
    - **Recomendación de Code, si se retoma:** solo la sesión al proxy, y decidir aparte si «sin partido ese día» puede ser un 404 suave.

## Pendiente de Iván

- [x] **Filas importadas de SportEasy en eventos futuros (D200, 25/11/2026):** decidido que son respuestas válidas. Las 117 de eventos desde el 06/12 se quitaron y se restauraron tal cual el mismo día (0 excepciones, 0 recordatorios entre medias). El importador no puede volver (disparador). MdFantasy no cambia.
- [~] **Skew Protection de Vercel (D199):** descartada por ahora (Iván, 24/11/2026) mientras no se decida conscientemente quedarse en Pro; la base es `/version.txt` (D199).
- [ ] **Visto bueno para mergear D197** (rama limpia `feat/asistencia-hoja-fbm`, 24/11/2026; el PR #92 se cerró sin mergear): en «Asistencia y motivos», los partidos de liga desde el 24/10 se cuentan con la hoja de la FBM y la convocatoria aprobada (D72), no solo con la respuesta. Sin migración ni datos que cargar; tras el merge, como mucho una carga de `/gestion/asistencia` en producción (D179). Cambian 21 filas de 16 personas (ESTADO, «Asistencia: hoja y convocatoria»).
- [ ] **Asistencia, regla pendiente: incomparecencia nuestra** (D197, 24/11/2026). Si no nos presentamos, el partido no tiene hoja (D29) y hoy manda la convocatoria aprobada: el convocado con «voy» contaría como «fue» (y saldría «pendiente de hoja»). **Propuesta de Iván:** ese partido no cuenta para nadie, y lo corrige a mano si hace falta. Por decidir cómo se marca el partido como incomparecencia (en la plataforma no hay hoy un campo para ello).
- **Preferencia de partido:** tras dos o tres jornadas, mirar si se respeta poco. Ahora solo cambia el equipo entre empatados en línea y nivel; si se quisiera más, habría que relajar ese empate, y sería decisión de Iván.

**Operativa de ahora**
- [ ] **Caso del 10/11, motivo:** confirmar con él que el motivo guardado en sus tres «no» del 10/11 (dos entrenos y el domingo 15/11) es el que quería (no se ha tocado; ESTADO, «Hoja «No voy»…»). Si falta varios días seguidos, una ausencia lo hace de una vez.
- [ ] **Tarea programada «Maccabis · hojas del lunes (S21)»** (creada el 09/11/2026; lunes a las 9:04): Claude baja del S21 (Afición FBM por Enlace Móvil) las hojas de la jornada de los seis grupos, antes de la pasada de las 9:45 de la rutina A (`RUTINAS/A_ACTAS.md`). La pasada espera si aún llegan hojas y avisa si no ve la unidad de Drive. La tarea no apunta nada en `jornadas_hojas.csv`: la jornada de G3–G6 se deduce de las cabeceras (D193). **Para que funcione el lunes 16/11 (y cada lunes), antes de las 9:04:** el PC encendido con tu sesión; la ventana **«Pantalla del teléfono»** (Enlace Móvil → «Abrir la pantalla del teléfono») abierta en la **mitad derecha del monitor principal** (no en el BenQ ni en el centro: Claude los ve vacíos o en negro); y **aprobar el acceso a «Enlace Móvil»** cuando la tarea lo pida (el permiso caduca a los 30 minutos sin uso). Si el lunes no salen las hojas, la rutina A avisa («no hay hoja de …»).
- [x] **Rutina A sin navegador** (`fix/verificacion-sin-navegador`, nota en D179): mergeado con el OK de Iván (PR #60, 06/11/2026). Tras el merge, `git pull` en la copia `Maccabis-rutina-a` lo hace la propia rutina.
- [ ] **Estructura nueva (D189): mirarla en el móvil** (qué mirar primero, en el informe de `ESTADO.md`).
- [ ] **Encender el desempate por no convocados** tras ver una propuesta (la automática del martes 10/11 no salió porque el borrador de la J5 estaba hecho a mano; la siguiente, la J6 del martes 17/11, Pendiente de Code 22b; vale también «Recalcular» en la pantalla): variable `CONVOCATORIA_DESEMPATE_NO_CONVOCADOS=1` en Vercel (producción) y desplegar. Apagado, el motor propone igual que antes.
- [x] ~~**Pedido de ropa:** la campaña «Ropa 2026/27» está en el real con el interruptor «abierto» y la fecha límite pasada (23/10)~~ **Cerrada por Claude a mano en el real el 06/11/2026** (`campanas_ropa.estado` de «abierta» a «cerrada»; la pantalla no lo permitía: con la fecha pasada solo ofrecía «Abrir»). Desde `fix/g5-rutina-s21-y-repaso`, «Cerrar el pedido a los jugadores» sale siempre que el interruptor esté encendido, también con la fecha pasada.
- [ ] **Analítica de Vercel (D188): se queda apagada; Iván la activa cuando el equipo pase a Hobby**, en este orden: 1) pasar el equipo «Web TCPC» a Hobby; 2) activar Web Analytics en el panel de Vercel (proyecto `maccabis`); 3) poner `NEXT_PUBLIC_ANALITICA=1` en producción (y desplegar). Al revés, cada página daría un error de consola.
- [ ] **Asistente (D142), comprobación tuya en el móvil:** con sesión, que el botón flotante sale en Inicio, Agenda, Mi zona y Gestión. (Lo de «sin sesión» ya está comprobado en producción el 02/11/2026: no sale en portada, Liga, Historia, Plantilla, El club, Privacidad ni Entrar.)
- [ ] **Retirar GitHub Pages del todo** (decide Iván; `docs/MIGRACION_WEB.md`): hoy solo redirige a la web nueva. Recomendación: mantenerla hasta final de temporada.
- [x] **D173 (rutina C automática):** OK de Iván («todo hoy»); migración aplicada en el real con D111 y PR #32 mergeado el 02/11/2026 a las 20:12.
- [x] **Hecho (01/11/2026, OK de Iván, con D111; 28 cuentas antes y después):** **OK a la marca «Reserva» (D158, `feat/reserva`):** aplicar en el real la migración `20261031180000_reserva` (con D111) y la carga `node plataforma/scripts/cargar_reserva.mjs --aplicar` (reserva para Fernando M. y Guillermo), **antes** de mergear la rama (la convocatoria lee la columna). Lo hace Code cuando Iván dé el OK.
- [ ] **Prueba de los avisos en iPhone y Android reales** (`docs/PRUEBA_AVISOS_MOVILES.md`; venía del paso 3, D99).
- [ ] Sanciones, si las hay (las pone un gestor en «Datos de los jugadores»).
- [ ] **En espera, sin fecha (decisión de Iván, 26/10/2026).** **Decidir el alta de Iván Canario** (`rodriguez-perez-ivan`, ya en `personas.json`; responde en SportEasy como «Iván Rodríguez Pérez»): posible incorporación a la plantilla 26/27; **a 24/10/2026 sigue fuera de la plantilla 26/27** (`nombres_sporteasy.json` sin cambios). **Plazo de la FBM para un alta: antes de las 20:00 del jueves previo al partido** (para la J4 del 08/11, el jueves 05/11). Al darle de alta: ficha, plantilla, `personas` y plataforma. _(D172: con SportEasy fuera, `nombres_sporteasy.json` solo sirve para la asistencia histórica hasta el 23/10/2026; para el alta no hace falta tocarlo, salvo que Iván quiera contar lo que respondió en SportEasy antes.)_
- [x] _(Resuelto el 04/11/2026, D182: S21 dedicado al club + FolderSync → Drive; la tablet quedó descartada.)_ **Explorar una tablet Android siempre encendida, vinculada a Enlace Móvil**, para automatizar también la descarga de las hojas de Afición FBM (hoy las baja Iván desde el móvil; D69/D70: la app no se instala en emuladores).
- [ ] **Una única consulta a Indalweb** (soporte@gesdeportiva.es) sobre una exportación oficial de actas y estadísticas; si dicen que no, se cierra (D49).
- [ ] **Corregir el delegado del MdA** en la organización (Varas → Barreiro; Barreiro también en el MdL).
- [ ] **Pendiente de Iván:** si quiere el texto exacto de cada intento de acceso fallido, mirar **Authentication → Logs** en el panel de Supabase (no es accesible por SQL; Claude no tiene acceso).

**Decisiones**
- [x] **Decidido (01/11/2026): 2025/26 no se toca; 2017/18–2024/25 sí se cargan (pestañas).** **Asistencia 2025/26 desde el export completo de SportEasy** (01/11/2026): elegir entre no tocarla, solo entrenos o completar las 8 personas que faltan (`docs/SPORTEASY_EXPORT.md`, cuadre en `privado/sporteasy/cuadre_asistencia_2025-26.md`). Y si se cargan como pestañas las temporadas 2017/18–2024/25 (propuesta en el mismo documento).
- [ ] Más adelante, decisión de Iván: retirar `asistencia_resumen` (sin uso desde D116; tiene 6 filas de 2026/27 con valores viejos; D170 tampoco la usa: la asistencia de 2026/27 sale de `asistencia_eventos`).
- [ ] **Retirar `asistencia_motivos`** («será otra decisión, más adelante»; venía del pendiente del paso 2, punto 6). _(D170, 02/11/2026: **aún no se puede**: los totales de 2025/26 siguen saliendo de ella y mandan sobre el detalle por evento de `asistencia_eventos`; solo sería posible si se decide cargar 2025/26 evento a evento.)_
- [ ] Más adelante: los pedidos de ropa de campañas cerradas ya no se ven en el inicio (D117); si se echan de menos, una página «Mis pedidos».
- [ ] **Tesorería / cuentas** (Eduardo). Datos sensibles → zona protegida. (D52; punto 3 del «Orden vigente» del 31/10/2026.)

**Histórico del club (cabos sueltos, ninguno bloquea; `ESTADO.md` → «Cabos sueltos del histórico»)**
- [ ] **Verificar la ficha de Ignacio Mateos Aparicio** ("Nacho S.", 23/24 y 24/25): la tabla MdA confirma que jugaba en las dos fichas (36 puntos en el MdA de 23/24), pero sigue sin aparecer en las fichas de inscripción MdL. Falta localizar en qué ficha constaba.
- [ ] **Resolver 3 motes sueltos del MdL**: `Paaco` y `Coach` (14/15, sin puntos) y `Víctor` (17/18, **6 puntos**). No se han deducido: hace falta una fila explícita en el diccionario.
- [ ] **Identificar a "Pupo" (2016/17)** — investigado el 04/08/2026 sin resultado: no aparece en ninguna estadística ni en ninguna hoja conservada. Se planteó que la hoja 120202 pudiera contenerlo; al resolverse que es un subconjunto de la 119823, **esa vía queda descartada**. Pupo y los otros tres con 2016 que no salen en ninguna hoja (Alan Venegas, Carlos Pérez Núñez y Juan Carlos Blázquez) siguen viniendo sólo del Excel de la Historia. La vía que queda es **localizar la hoja de inscripción de la liga 2016/17 (37 JDM)**, que falta en `docs/Fichas`; si aparece, el nombre que no esté en ninguna otra será Pupo. Alternativa: preguntar a Carlos o a quien jugara ese año.
- [ ] **Repasar las 4 hojas transcritas por visión** (2013/14 MdL, 2014/15 MdL y las dos de 2017/18): son escaneos sin texto, leídos de la imagen. En `docs/fichas_transcritas.json`.
- [ ] **Aclarar el caso de Adán Herrera Benzán**: jugó 3 partidos en 2017/18 sin constar en ninguna hoja de esa temporada.
- [ ] **Cabos del diccionario de la matriz** (`docs/HISTORIA_diccionario_matriz.md`): desambiguar 'Sam' (Rogaia vs Gruppo) por año, repartir 'Ignacio' entre Ferrando/Mileo/Mateos, y confirmar 'Jose' 2020 = Gil Fernández (confianza media).
- [ ] **Revisar 3 celdas del MdA 23/24** con decimales donde debería haber enteros (marcadas con "?" en el dashboard).
- [ ] **Recuperar, si existen, las actas de los partidos sin estadística individual**: 15/16 (5, 11, 18) y 21/22 (10 al 18).
- [ ] **Enriquecer las históricas** si aparecen las fuentes: fechas de partido, dorsales, parciales por cuarto del MdL y asistencia. Hoy no existen y por eso esas columnas y pestañas ni se muestran.
- [ ] **Localizar las 40 hojas XLSX de 25/26** que faltan (sólo si se quiere regenerar la 25/26 con hora, pista y las 3 correcciones; ver ESTADO). No es urgente.
- [ ] Opcional: sugerir al Ayuntamiento que publique los anotadores en datos abiertos (sondeo, apartado 6).

**Rivales y datos abiertos (JDM)**
- [ ] **Diccionario de nombres de rival** (bloque futuro, no ahora): decidir sobre 20 pares de nombres que podrían ser el mismo equipo escrito de dos formas (`SETTAS`/`CAFÉ HNOS. VELASCO SETTAS`, `CDCEBE`/`CD CEBE`, `SUIZA`/`SUIZA B.C`/`CARPASION SUIZA`…). **No se han fusionado**: la fuente guarda el nombre literal. Ver `docs/RIVALES_JDM.md`.
- [ ] **BLOQUE FUTURO — Corregir la etiqueta MdL/MdA de 2017/18, 2018/19 y 2020/21, y documentar los huecos.** **VERIFICADO con evidencia interna de los Excel** (04/08/2026, ver `docs/DIAGNOSTICO_MDL_MDA.md`): esas tres temporadas llevan etiqueta `equipo: "MDL"` pero contienen las estadísticas del equipo que compitió como **Maccabi de Acostar**. Pruebas: la hoja `Clasificaciones` de cada fichero sitúa al MdA en el grupo cuyos rivales anota el Excel, y en 2020/21 el Excel **anota partidos contra `MDL` y contra `MACCABI DE LEVANTAR`** — nadie juega contra sí mismo. Confirmado también en sentido inverso: 2014/15, 2015/16 y 2021/22 sí son MdL.
   - **Huecos reales**: del MdL oficial de esas tres temporadas **no hay estadísticas de jugadores** en ninguna fuente del club, sólo su clasificación final. Sus partidos y marcadores sí están en `data/rivales_jdm.json`.
   - **Pendiente de decidir por Iván**: (a) si se corrige la etiqueta o si el club usa la convención "MdL = el equipo del que llevamos estadísticas"; (b) qué hacer con los huecos. **El rendimiento de los jugadores no cambia en ningún caso**: sólo bajo qué ficha se cuenta.
- [ ] **2019/20**: `season_2019-20.json` (etiqueta MDL) anota un partido contra "MDL" → probablemente es el MdA. Revisar junto con la decisión pendiente de DIAGNOSTICO_MDL_MDA (17/18, 18/19, 20/21).
- [ ] **Candidatos que siguen sin confirmar** (7, en `docs/RIVALES_2026-27.md`): ENFERMOS DEL BASKET, LITROS DE MAU, Litros de Pahou, JVK - Jugones ValleKas, THE RED BOYS, PONENOS, RH PROPERTIES PONENOS.
- [ ] **Regla del nombre del club fuera de Moratalaz** (D26): se ha aplicado dentro del distrito del club. Leída para todo Madrid chocaría con las fichas de 16/17, 17/18 y 18/19, porque había otro equipo "MDL" en Retiro. Confirmar que el ámbito es el distrito del club.
- [ ] **Pelota Naranja 08/03/2026 (MdL)**: el portal da 20-0 por incomparecencia y `season_2025-26.json` 0-0. Decidir si se corrige el histórico propio (bloque aparte, staging).

## Con fecha

**Martes 10/11 — medir la cuota de Vercel (D179, D175)**
- [ ] **Medir de nuevo el Active CPU** en el panel/observabilidad de Vercel (una semana entera tras D175, con un domingo de liga; separar el Chrome sin ventana de las sesiones de Claude en la nube) y, antes del 23/11 (paso previsto del equipo «Web TCPC» a Hobby), el acumulado del ciclo. Reevaluar entonces la frecuencia de la tarea de avisos (D179.B). Sin navegador automático contra producción (D179.A). _(Misma fecha: primera propuesta automática real, «Pendiente de Code» 22.)_

**Domingo 15/11 — J5 (solo juega el MdL)**
- [ ] **Primera convocatoria entera con la rutina C automática** (pasa de la J4, que se aprobó el 31/10, antes de D173): revisar la propuesta automática del martes 10/11, la proyección del MdL y el modo rápido, ajustar, **«Aprobar y avisar» de verdad** y «Copiar mensaje» del WhatsApp (D173).

**Tras la J6**
- [ ] **Recalibrar tras la J6 el umbral de anotación mínima** (45 puntos esperados, provisional, pestaña «Parametros» de la hoja privada) y, con más jornadas, revisar los parámetros de la proyección (pesos, 60 minutos, 240/40, ±15/±10 %) con el error medio acumulado. _(Eran dos líneas con la misma tarea; unidas el 10/11/2026.)_

**J8**
- [ ] **J8: revisar la proyección con `npm run proyeccion:validar`** (desde ahí la corrección de sesgo ya es completa): ¿el sesgo baja de 3? ¿Los valores de la dificultad (±15 %) y el peso del historial siguen bien?

**Inicio de la 27/28**
- [ ] Al empezar la 27/28: pasar `ANIO`/`TEMPORADA` de `historia_en_curso.js` y `EN_CURSO`/`ANIOS` de `plataforma/src/lib/estadisticas/historia.ts` a 2027 (la 26/27 pasa a terminada y entra en la plantilla media).

**Sin fecha: cuando ocurra**
- [ ] Cuando cambie el cuerpo técnico, actualizar `CUERPO_TECNICO` en `scripts/historia_en_curso.js` (hoy solo Barreiro).

---

## Histórico

### Cerrado el 20/11/2026 (`chore/next-16-4-5`, normas 15.5 y 20)
- PR #84 mergeado con el OK de Iván y desplegado.
- Next.js 16.4.5 fijo: 7 avisos de gravedad media, ninguno nos afectaba.
- WebKit en Actions: tiempo máximo de 25 a 35 minutos y navegadores de Playwright en caché.
- Normas 15.5 (PR #85) y 20 (PR #86).

### Cerrado el 20/11/2026 (`feat/preferencia-partido`)
- Preferencia de partido en los domingos con dos partidos (D194, regla 3.4): maqueta aprobada, construida, migración en el real, pruebas `pruebas:preferencia-rls`, `pruebas:preferencia-pantallas`, `pruebas:convocatoria-motor` y `test:privacidad`.
- Camiseta de reserva = la que no llevamos ese partido (D195; sustituye la norma del 31/10 de D160). Prueba: `pruebas:equipacion`.
- Nombres de los convocados con el mote de la plantilla: tres nombres corregidos en el real y en la semilla, y repetidos rechazados en Gestión (D195). Prueba: `pruebas:nombres-convocados`.

### Cerrado el 10/11/2026 (`arreglo-propuesta-j5`)

- [x] **J5 (15/11): aprobar a mano la convocatoria** (era «Pendiente de Iván»): aprobada por Iván el 10/11/2026 a las 13:01 (MdL 11).
- [x] **Migración `20261110140000_propuesta_borrador_vacio` en el real** (era «Pendiente de Iván»): OK de Iván y **aplicada el 10/11/2026** con D111 y norma 19 (volcado antes y después, huellas iguales salvo la función, permisos en solo lectura antes y después). ESTADO, entrada del 10/11.
- [x] **Pendiente de Code 22. D173, comprobar en el real la primera propuesta automática** (J5, martes 10/11 a las 12:00): **no salió, y era correcto que no se pisara**: el borrador de la J5 ya estaba hecho a mano (MdL 11, último «añadir» a las 01:11 del 10/11). El fallo era el silencio: ahora la tarea avisa a Iván («tu borrador, sin tocar»), y un borrador vacío se propone encima (migración pendiente del OK). Los avisos de las 09:00 y las 12:00 no salieron porque los 22 del MdL ya habían respondido. La comprobación real pasa al 22b (J6, 17/11). ESTADO, entrada del 10/11.

### Cerrado el 10/11/2026 (cierre de pendientes de Code: PR #72 a #77)

- [x] **Pase de lista** en la vista de gestor del evento (era «Lo que no entró», D189; D192, PR #73): pestaña «Pase de lista» que se abre al terminar el evento y por defecto copia la respuesta (D50); guarda en `asistencia_eventos` con `origen = 'plataforma'` (función `pase_de_lista`, migración aditiva `20261110120000` con su vuelta atrás ensayada, **aplicada en el real el 10/11 con D111**); «Asistencia y motivos» usa la fila del pase en lugar de la respuesta (no cuenta dos veces). `pruebas:pase-lista` (nueva) y `pruebas:asistencia-calculo`.
- [x] **«Mensaje a los que faltan»** también para los que siguen en duda, sin quien tiene una ausencia por periodo ese día (era «Lo que no entró»; PR #72): lista, WhatsApp (frase propia para la duda), «Mensaje al grupo» y el aviso al móvil (`losQueFaltan`). `pruebas:whatsapp-pantallas`, `avisos-logica`, `whatsapp-logica`.
- [x] **Respuestas del gestor en el móvil, compactas** (era «Lo que no entró»; PR #74): una línea por persona con estado y motivo, el detalle al tocar «Detalle»; en escritorio, la tabla. `pruebas:whatsapp-pantallas`.
- [x] **`pruebas:gestion` a 412 px y en escritorio con los cuatro roles** (era «Lo que no entró»; PR #76): gestor sin ficha (360, 390, 412, 1280), gestor con ficha (360, 412, 1280), jugador y anónimo (412, 1280) sin acceso.
- [x] **«Últimos cambios del calendario» con historial real** (era «Lo que no entró»; PR #75): `/gestion/eventos/historial`, importaciones (con cambios o «revisado, sin cambios») y cambios avisados, con fecha; «Historial ›» en Gestión y en Eventos. `pruebas:gestion`.
- [x] **D178: contacto de WhatsApp editable en Gestión › Jugadores** y **push del «no vas por defecto» con el texto de la pantalla (D177)** (era «Pendiente de Code»; PR #77). El push dice ahora «porque normalmente no entrenas» (sale en la pantalla de bloqueo del jugador).
- [x] **Aviso de un plan creado con menos de un día de margen** (era «Pendiente de Code» 9; PR #77): 2 horas antes y nunca de 22:30 a 08:00 (si cae en la franja, a las 08:00 con 30 minutos de margen o a las 22:00 de la víspera; si no cabe tras crearlo, nada). `pruebas:avisos-logica`.
- [x] **«Partidos convocado» con las convocatorias aprobadas** (era «Pendiente de Code» 6; PR #77): las hojas y, de los domingos ya pasados sin hoja, la convocatoria aprobada; las hojas mandan cuando existen (D72). `pruebas:convocatoria-motor`.

### Cerrado el 10/11/2026 (`arreglo-novoy-motivo`)

- [x] **Hoja «No voy»: el primer motivo parecía elegido y el toque en otro no se veía marcado** (caso de un jugador, 10/11/2026): el foco al abrir va al título y no al radio «Lesión» (Safari le pintaba el recuadro de foco). Prueba `pruebas:no-voy-primer-toque` (WebKit y Chromium). ESTADO, entrada del 10/11.


### Cerrado el 10/11/2026 (`fix/prueba-domingo-esquema`)

- [x] **`pruebas:domingo` intermitente** (`domingo_jugador.mjs:138`, «y sigue dando lo mismo»; en Actions el 04/11, PR de `fix/motivo-y-entreno`, y el 09/11, PR #69, siempre en el grupo 2 y verde al relanzar): **causa**, la misma familia que `pruebas:planes` (02/11): la prueba deshace la migración `20261025100000` (y las posteriores) y la vuelve a aplicar, y llama a la API **en seguida**. Cada migración avisa a PostgREST (`notify pgrst`) y este relee el esquema en segundo plano; si una relectura empieza mientras aún se aplican las siguientes, o mientras el reloj de las pruebas (D185) reescribe funciones, la caché se queda a medias un momento y esa primera llamada no ve la función. En Actions corren cinco carriles a la vez en una máquina pequeña y la relectura tarda más; en local (16 núcleos) no se vio en 63 vueltas, ni con la CPU cargada (`repro_esquema.mjs`, fuera de git). No era el orden de las suites, ni otra suite (cada carril tiene su base y sus puertos), ni el reloj. **Arreglo, para todas las suites que vuelven a migrar** (22): `infra/migrar.mjs` espera a que PostgREST tenga el esquema al día (`infra/esquema.mjs`: una función testigo creada después de la última migración; mientras PostgREST no la conoce, la caché es vieja; 4 rondas seguidas con «sin permiso», como máximo 60 s, y si no, falla ahí con el motivo). Y la comprobación de la línea 138 dice ahora el estado y la respuesta si vuelve a fallar. _(Volvió a salir el 10/11 en el PR #72, en una rama que aún no tenía el arreglo; rebasada sobre `main`, en verde. Si reaparece con el arreglo, el detalle dirá el estado y la respuesta.)_

### Cerrado el 10/11/2026 (`docs/backlog-10-11`)

- [x] **Cargar en el real los dos partidos de G5** (era «Liga consolidada…», D186): **cargados el 06/11/2026** con el OK de Iván (`db:liga --confirmar pqbjnxmknhawlkszwmln`, D111 y norma 19; PR #66): volcado `privado/backups/2026-11-06_pre-g5-sin-hoja_liga.json`, fotos antes y después, **G1 y G2 idénticos** (30 partidos, 523 filas), 28 cuentas antes y después; G5 de 13 a 15 partidos (los dos sin hoja). Y la **J4 completa** (G1–G6 y el acta 393043 de MdL) **se cargó el 09/11/2026** con `db:liga` y `db:asistencia` contra el real (PR #67 y #68; ESTADO, «Jornada 4»).
- [x] **Rutina A, lunes 09/11: primera descarga con `jornadas_hojas.csv`** (era «Liga consolidada…», D186): **hecho el 09/11/2026**. Las hojas de la J4 se bajaron a mano del S21 por la tarde (24 entre las 16:10 y las 16:30; las 5 de G6 entre las 18:25 y las 18:27) y quedaron en el registro (15 líneas de G3–G5 y 5 de G6); `npm run jornada` las puso en su jornada (G3, G4 y G5, 5/5; G6, 5/5 en la segunda pasada). El registro no existía al bajar las primeras: lo escribió la sesión que procesó la jornada. Desde entonces la descarga la hace la tarea «hojas del lunes (S21)» («Pendiente de Iván»).
- [x] **Martes 3/11 — primer cierre real con la rutina C automática** (era «Con fecha»: vigilar el cierre de las 12:00 y el aviso único de las 09:00, D173.B): comprobado en el real, en solo lectura, el 10/11/2026. La J4 estaba aprobada (31/10): sin aviso de las 09:00 ni del cierre, como se esperaba. En el entreno del miércoles 04/11, el aviso único `rec:dudas` de las 09:00 salió en la pasada de las 09:15 y el del cierre (`rec:paso`, 12:00) en la de las 12:15; ese día no hay ningún recordatorio de las 10:00. Que «nadie se queje» no se puede comprobar desde la base.
- [~] **Rutina B del jueves 5/11: confirmar horarios y cortes de la media maratón** (era «Con fecha»): **venció** (la carrera fue el 08/11). La rutina B del 05/11 corrió con «0 cambios» (ESTADO, «G5 sin hoja…»); el aviso estuvo en `data/avisos.json` del 02/11 al 08/11 con los cortes de 10:00 a 14:30.
- [~] **J4 (08/11): proyección, modo rápido, «Aprobar y avisar» y «Copiar mensaje» de verdad** (era «Con fecha», dos líneas): **venció sin poder probarse con D173**: la J4 se aprobó el 31/10 (antes de D173), los avisos de convocatoria salieron el 02/11 a las 10:27 y el 06/11 a las 20:08 salió el primer aviso de un recambio tras aprobar (`convocatoria:2026-11-08:…`). Lo que quedaba pasa a la **J5 del 15/11** («Con fecha»).
- [x] **Edu: activar los avisos en su móvil** (era «Pendiente de Iván»): comprobado en el real, en solo lectura, el 10/11/2026: Eduardo tiene 1 suscripción de avisos.
- [x] **Cuando Carlos entre por primera vez** _(era «Pendiente de Iván»; comprobado en el real, en solo lectura, el 10/11/2026: **los 3 gestores vinculados** —Carlos, Iván y Eduardo— y Carlos con 1 suscripción de avisos; Gestión y el tablero los da su plaza de gestor ya vinculada)_: comprobar que su plaza se vinculó sola (`npm run db:estado`: 3 gestores vinculados) y que ve Gestión, el tablero y la banda del inicio. Aún no tiene cuenta (simulado en una transacción deshecha: se vincula y ve los niveles).
   - **26/10/2026:** Iván dice que Carlos ya ha entrado, pero `npm run db:estado` da **3 gestores y 2 vinculados** (Iván y Eduardo) y en `auth.users` **no hay ninguna cuenta con el correo de su ficha** (el mismo de su plaza de gestor; no es de Gmail). Hay que ver con Carlos con qué correo entró: con ese correo, «Entrar con Google» no sirve; la vía es «Recibir código por correo» a esa dirección.
- [~] **Pendiente de Code 11. «Partidos» sin estado activo** en la cabecera y la barra inferior (ancla de la portada, `/#calendario`; preparado en D164): **superado por D189**: la navegación nueva ya no tiene «Partidos»; el calendario es una página propia (`/calendario`, «Calendario» en `MENU`, `lib/web.ts`) con su estado activo.

### Cerrado el 09/11/2026 (`mejora/rutina-a-avisos`)

- [x] **Rutina A: avisar cuando no llega nuestra hoja** (09/11/2026): un lunes con «Nada nuevo», si MdA o MdL jugaron el fin de semana sin hoja publicada, la notificación de Windows de la rutina dice «Iván, no hay hoja de <equipo> de la J<N>: revisa la tarea "hojas del lunes" o bájala del S21». Nada si descansamos o el partido está aplazado. `hoja_nuestra.js`, `test:rutina-a`.
- [x] **Partidos aplazados de G1/G2** (09/11/2026): `liga.aplazados` en `temporadas.json` (RIF–Chupitimanguis, G1 J4). Sale «aplazado» en el resumen de `npm run jornada` y en la liga (web nueva y `index.html`), sin contar como «faltan hojas» ni como descanso; su hoja irá a su jornada. `test:rutina-a`.

### Cerrado el 09/11/2026 (`datos/jornada-4-acta-g6`)

- [x] **J4: acta de MdL–Trascendedores y hojas de G6** (Pendiente de Iván, 09/11/2026): el acta 393043 cuadra con la hoja (50-57 y los parciales) y quita el «pend. acta»; G6 J4 con 5 de 5 y el descanso de Per C.B. Ver ESTADO del 09/11.

### Cerrado el 03/11/2026 (`docs/backlog-03-11`)

- [x] **D178: subir el archivo de teléfonos** (Pendiente de Iván; hecho y comprobado en el real el 03/11/2026): **26 de 28 jugadores con teléfono**; sin teléfono, los mismos dos que no tienen contacto de WhatsApp (Iván y Carlos, el entrenador). Importado por Gestión → Teléfonos (`/gestion/telefonos`), sin teléfonos en el repositorio (D178).
- [~] **29, 30 y 31/10: informe de las preguntas del asistente y gasto de neuronas en Cloudflare** (era «Con fecha» 31/10/2026; D142): **venció sin cerrarse.** **Sigue pendiente de Iván: mirar el panel de Cloudflare** (gasto real de neuronas del Worker `maccabis-chat`) y decidir si el tope de 5 preguntas por persona y día sigue bien. No se da por hecho.
- [~] **Cierre de dudas el martes 3/11 a las 20:00 (D141)**: superado por D173 (martes a las 12:00 y aviso único de las 09:00); reescrito en «Con fecha».

### Cerrado en el mantenimiento corto (02/11/2026, `fix/mantenimiento-02-11`)

- [x] **Rama `feat/calendario-automatico` archivada** (OK de Iván, 02/11/2026): etiqueta `archivo/calendario-automatico` en `4a1149b` (ya creada y subida; la rama ya no existe, ni local ni remota). Motivos de la recomendación del 30/10: lo que hacía lo hacen la rutina B e Importar → Calendario; su fuente (dataset 211549) no traía la 26/27 y su `robots.txt` veta la descarga programada; la tabla para SportEasy sobra (D62/D136); mergearla pisaría `data/calendario_2026-27.json`. Lo reutilizable (`--descubrir` de códigos de equipo, para la 27/28) queda en la etiqueta.
- [x] **Asistente (D142), parte pública** (antiguo «Pendiente de Code» 8): comprobado en producción el 02/11/2026, sin cuentas, que el botón no sale sin sesión en `/`, `/liga`, `/historia`, `/plantilla`, `/club`, `/privacidad`, `/entrar` ni `/asistente`. Lo de «con sesión» queda en «Pendiente de Iván».
- [x] **`pruebas:planes` intermitente** (antiguos «Pendiente de Code» 0 y 21; eran el mismo fallo, `pruebas/rls_planes.mjs`): tras revertir y volver a aplicar las migraciones, la prueba esperaba a PostgREST como máximo 10 s, solo miraba `crear_plan`, contaba como «listo» cualquier respuesta que no fuera 404 (también el 503 de «recargando») y, si se agotaba, seguía en silencio. PostgREST puede quedarse un rato con una caché del esquema a medias (visto: `crear_plan` sí, `editar_plan` y `responder_plan` no), con lo que `crear_plan` fallaba con «404 Could not find the function public.crear_plan in the schema cache» (Actions, 31/10 y 01/11) o, si esa llamada sí pasaba, se rompía el resto, el plan no existía y todo acababa en el `TypeError … 'fecha'` de la línea 162 (local, 02/11): mismo fallo visto desde dos sitios. No era la hora ni el orden entre pruebas. **Arreglo (solo la prueba, sin tocar código ni base):** `hasta()` con límite de 60 s hasta que anon recibe un rechazo de permisos (no 404/503) de las siete funciones que usa la prueba, en 4 rondas seguidas, y nuevo `notify pgrst` cada 3 s si tarda; si no llega, falla ahí con el nombre de las funciones que faltan. Antes: 2 fallos en 10 pasadas seguidas en local (pasadas 3 y 8); después: 12 de 12 en verde.

### Cerrado con el fin de SportEasy (02/11/2026, `feat/fin-sporteasy`, D172)

- [x] **Code 18.** ~~**Decidir con Iván qué hacer con el código que aún depende de SportEasy**~~ Hecho en dos pasos: el 31/10/2026 (`feat/cierre-sporteasy`, D153 ampliada) se quitó de la plataforma y lo de la base quedó huérfano; el 02/11/2026 (D172) se quitó todo lo que quedaba (código, base y docs vigentes). Lo que se queda, y por qué, en `ESTADO.md` («Fin de SportEasy»).
- [x] **Code 19.** ~~**Migración que borra lo huérfano de SportEasy**~~ (columnas `sporteasy_*` de `eventos` y de la convocatoria, `diccionario_sporteasy`, `respuestas.sporteasy_descartado`, `respuestas_web_config.sporteasy_comprobado` y la condición 4 de la función del interruptor). Hecho: migración `20261102200000_fin_sporteasy` con D111 (volcado, `.revertir.sql` probado en la pila, permisos y cuentas antes y después). Borra también las funciones del interruptor y `ultima_importacion_respuestas`.
- [x] **Code 20.** ~~**¿Quitar el interruptor «respuestas en la web»?**~~ Iván decidió quitarlo: las respuestas en la web están siempre encendidas; fuera la tarjeta del Panel y todo el modo «apagado» (pantallas, avisos, funciones de la base). Los contadores de avisos y accesos siguen en la tarjeta «Avisos y accesos».
- [x] **Pendiente de Iván.** ~~**Pausar o borrar la tarea programada «Maccabis · respuestas de SportEasy»**~~ La borró Claude el 02/11/2026. La tarea «Maccabis · actas del lunes» sigue desactivada y no se ha tocado.

### Cerrado en la limpieza del 31/10/2026 (`docs/orden-vigente-31-10`)

> Lo hecho y lo obsoleto que quedaba arriba, con su texto. Las contradicciones de la auditoría del 30/10 están todas resueltas.

1. [x] **Tablero y Panel con las ausencias por periodo (diferencia anterior a D146):** un jugador con una ausencia por periodo que cubre el evento y sin respuesta sale en «No van» en `/gestion/tablero` y en «Duda o sin responder» en el Panel. Decidir una sola regla y aplicarla en los dos (probablemente la del tablero: la ausencia ya es un «no»), con prueba de que cuadran. _Code propone la regla y la aplica con el OK de Iván._ — **Hecho (D150, `feat/ausencias-panel-movil`, mergeada el 31/10):** «no va» en todas las pantallas de gestión, con el motivo solo para gestores y sin recordatorios; gana la respuesta explícita.
3. [x] **Hecho (30/10/2026, `chore/cabos-tecnicos`):** la fecha sola **solo avisa** (no para la rutina A; el aviso va en su mensaje); para si además el partido ya está cargado en otra jornada o la hoja no tiene puntos (`test:duplicados`). Mejora menor: la «fecha de descarga» de una hoja de liga se toma de la fecha de modificación del fichero. Si un fichero se copia conservando una fecha antigua (p. ej. una hoja bajada tarde pero con la fecha original), la comprobación «descargada antes de que se jugara la jornada» puede dar una **parada en falso** (también con `--jornada N`); la salida es actualizar la fecha del fichero (volver a guardarlo o bajarlo de nuevo). Si molesta, cambiar esa comprobación por un aviso o quitarla. _(Cada parada en falso obliga a Iván a volver a bajar la hoja desde el móvil.)_
4. [x] **Aviso al propio jugador de «no va (por defecto)» (D146, fuera del bloque de disponibilidad por defecto):** a quien tiene la marca «No suele entrenar», un aviso del tipo «Te hemos puesto que no vas al entreno del miércoles; cámbialo si vienes» y su estado visible en su zona. Va aquí (D78), cuando los jugadores respondan en la plataforma. Ojo: hoy las marcas no se ven nunca en la zona del jugador (salen como «sin responder»); el aviso debe hablar de *su* respuesta, sin nombrar la marca. _Ya se puede: «respuestas en la web» está encendido desde el 26/10 (D136)._ — **Hecho (D152, `feat/aviso-no-va-defecto`, 31/10, sin merge: Iván revisa la vista previa):** «No vas (puesto por defecto)» con «Sí voy» en su inicio, agenda y entreno; aviso único el lunes a las 19:00 («Te hemos puesto que no vas al entreno del miércoles X. Si vienes, cámbialo aquí.»); sin nombrar la marca. Migración `20261031150000` aplicada en el real con D111.
7. [~] ~~**Borrar en SportEasy las 3 ubicaciones duplicadas "Moratalaz"** (dirección "Pista 1/2/3") que creó la carga en bloque; ya no las usa ningún partido. _(Por navegador, con el OK de Iván.)_~~ _(Obsoleta por D153 (31/10/2026): SportEasy ya no se usa para nada.)_
5. [x] **Hecho (31/10/2026): export guardado en `privado/sporteasy/bilan_presence_maccabis (12).xlsx` y cargado por D161 (apartado D del «Orden vigente»).** **Exportar el balance de asistencias de SportEasy de 2026/27** (Claude, por navegador en el Chrome de Iván), para conservar las respuestas de la fase puente (hasta la activación del 26/10, D136). Sustituye a la línea antigua «antes de apagarlo (noviembre)», que D64 dejó sin fecha (ver Histórico). _(D153, 31/10/2026: SportEasy ya no se usa para nada; esto sería una lectura única para conservar el histórico, no una rutina. **Solo si Iván lo pide**; si no, pasa a obsoleta.)_
- [~] ~~**Borrar en SportEasy el evento «Prueba Claude - no responder» del 30/10** (lo hace Iván).~~ _(Obsoleta por D153 (31/10/2026): SportEasy ya no se usa para nada.)_
- [x] **Hecho (30/10/2026, `chore/cabos-tecnicos`):** una entrada por resultado de los dos grupos; `pruebas:portada` lo comprueba. D129: páginas de partido en `sitemap.ts` si se quieren en Google (son públicas e indexables, pero no están en el sitemap); `verificar_produccion` ya mira una sin sesión (26/10).

#### Contradicciones con decisiones vigentes (auditoría del 30/10; resueltas las de texto el 30/10, `docs/contradicciones-auditoria`)

> Las **resueltas** solo pedían poner al día un texto o marcar una decisión como superada (se marca con la que la sustituye, sin borrar su texto). Las **pendientes** necesitan decisión de Iván.

**Resueltas (30/10/2026)**

1. ~~D42 vigente~~ → marcada **SUPERADA** por Importar → Calendario (rutina B). `feat/calendario-automatico` archivada en la etiqueta **`archivo/calendario-automatico`** (rama borrada, local y remota). **El `--descubrir` de códigos de equipo se puede recuperar desde esa etiqueta para la 27/28** (`git show archivo/calendario-automatico`, o `git checkout -b <rama> archivo/calendario-automatico`).
3. ~~Staging~~ → D53 marcada superada por D111; tachados los textos del paso 2, paso 3 (D87) y punto 4 del histórico.
4. ~~Exportar el balance antes de apagarlo (noviembre)~~ → ya reformulada arriba sin fecha de apagado (D64).
5. ~~«Cambiar en SportEasy» al evento exacto~~ → ya marcada obsoleta por D136 en el histórico.
6. ~~D37 / flujo semanal con Premium~~ → D37 marcada **SUPERADA** por D99/D136/D141; el flujo semanal ya estaba marcado obsoleto.
7. ~~D36 plantilla del soporte~~ → D36 marcada **SUPERADA** por D44/D62.
8. ~~Pestaña de rivales (GitHub Pages)~~ → ya marcada obsoleta por D93.
9. ~~«Qué ven los jugadores» (paso 3, D87)~~ → texto anotado con D141.
10. ~~Batería completa sobre `main`~~ → texto anotado con D149.

**Pendientes de decisión de Iván (no se ha cambiado nada)**

2. ~~**Dos fuentes del calendario y los «lectores de ficheros» del Panel.**~~ **Resuelta (31/10/2026, D151, `feat/calendario-una-fuente`, sin merge):** decisión de Iván: la tabla de eventos es la única fuente; los avisos de equipación (Liga, Scouting, página de partido; Panel y convocatoria ya lo hacían) leen la tabla, `data/calendario_2026-27.json` es copia generada (`npm run calendario:exportar`, lo lanza la rutina A) y fuera el paso 6 de la rutina B. _Texto original:_ D47/D95 hacen de la tabla de eventos la fuente de verdad, pero la rutina B (paso 6) pide editar a mano `data/calendario_2026-27.json` tras un cambio de local/visitante porque los avisos de equipación (`equipacion.ts`) aún lo leen; y la nota del Panel («no se migran») choca con el punto 4 del «Pendiente tras el paso 2» (migrarlos). _Recomendación de Code: migrar los avisos de equipación a la tabla de eventos, quitar el paso 6 de la rutina B y dejar el JSON como copia generada; hasta entonces, mantener el paso 6._
11. ~~**`index.html` sigue pintando «En casa / Fuera»**~~ **Resuelta (31/10/2026, D151):** anotada en D129 como excepción aceptada. _Texto original:_ (D129: sin casa/fuera en lo público). Se tolera porque la web anterior solo redirige y `pruebas:cuadre` la usa de referencia. _Recomendación de Code: dejarlo como está y anotarlo como excepción en D129; no merece trabajo._


> El BACKLOG anterior a la auditoría del 30/10/2026, sin borrar nada de lo hecho ni de lo obsoleto. Las líneas que seguían
> pendientes se han movido arriba (su texto está allí). Cada casilla vacía que quedaba aquí lleva ahora la prueba (`[x]`) o la
> decisión que lo deja sin efecto (`[~]`).

> Lo pendiente, por prioridad. Se reordena según urgencia y decisiones.
> _Reordenado el 25/09/2026 (D30–D34), actualizado el mismo día al cerrar el bloque "Cierre del sondeo y cimientos 26/27" (D35–D43), y reordenado el 02/10/2026 según `docs/PLAN_TRABAJO_2026-27.md`: la subida de actas desde la zona de gestión pasa a plan B (la rutina A por Enlace Móvil, D70 matiza D69, la sustituye)._

### ORDEN VIGENTE (26/09/2026, bloque "Plataforma v0", D44–D57)

> Manda sobre todo lo de abajo. SportEasy sale de la operativa desde la J2 (D44): las tareas antiguas de "cargar el calendario en SportEasy" (plantilla del soporte, agente) quedan **canceladas**.

**Disponibilidad por defecto (28/10/2026, `feat/disponibilidad-por-defecto`, D146): MERGEADA en `main` (29/10/2026).**
- [x] **OK de Iván a la vista previa y merge en `main` (29/10/2026)**; las dos migraciones ya estaban en el real con D111.

**«Pregunta al asistente» (28/10/2026, `feat/chat-ia`, D142):**
- [x] Worker `maccabis-chat` en Cloudflare (plan Free comprobado), secretos y `CHAT_WORKER_URL` en Vercel; ruta `/api/chat`, página `/asistente`, acceso en Inicio, interruptor `CHAT_IA_ABIERTO` (por defecto «gestores»); `pruebas:chat-ia`; prueba real en la vista previa.
- [x] Revisión de Iván del 28/10 aplicada (enlaces validados, prompt, D141, «Pensando…», norma 14).
- [x] Iván lo probó con su cuenta en la vista previa (28/10): OK, sin fugas. **Abierto a «todos» desde ya** (`CHAT_IA_ABIERTO=todos` en producción) con **5 preguntas por persona** y 60 en total.
- [x] Merge en `main` con el OK de Iván a la vista previa (28/10), con las pruebas de lo tocado y `pruebas:grupos`. ~~**Pendiente: la batería completa de pruebas** sobre `main`.~~ _(30/10: superado por D149: en `main` no se ejecuta; la batería completa corre en Actions sobre la rama y se comprueba en verde antes del merge.)_
- [x] Botón flotante en lugar del enlace de Inicio (cambio de Iván del 28/10): hoja/panel, conversación en la pestaña hasta cerrar sesión, escondido con las barras de Convocatoria/Tablero; en `pruebas:safe-area`.
- [x] Guía del jugador al día con D141 (texto de Iván, 28/10) y `guiaJugador.json` regenerado.
**Visibilidad y dudas con hora límite (27/10/2026, `feat/visibilidad-y-dudas`, D141): hecho en la rama, SIN merge.**
- [x] Jugadores: nombres de quien no ha contestado; motivos solo gestores; `pruebas:dudas` lo comprueba en HTML y en la API.
- [x] Dudas: límite martes 20:00 (entreno miércoles y partido) o 24 h antes; aviso a las 12:00 juntado con otros; paso a «no va · no confirmó» con aviso; sin botón «Duda» desde el límite; «Dudas: N · límite…» en Panel, Eventos y Respuestas; «posibles» en la convocatoria.
- [x] **Con el OK de Iván:** aplicar `20261028100000_dudas_limite.sql` en el Supabase real (D111: volcado, suites `-real` antes y después, cuentas de auth) y mergear. Hasta entonces la tarea de avisos funciona sin la función. _(Auditoría 30/10: hecho, aplicada en el real el 28/10 con D111 (ESTADO, «Visibilidad para jugadores y dudas con hora límite»).)_
- [x] Banda roja movida del martes 10:00 al martes 20:00 (OK de Iván, 27/10); va en la migración 20261028100000.
- [x] **Miércoles 28/10, con el OK de Iván:** merge y migración en el real (D111). No el 27: el cierre de esa noche saldría sin el aviso de las 12:00. _(Auditoría 30/10: hecho, mergeada y aplicada el 28/10 (ESTADO, misma sección; D141).)_

**Historia: la 26/27 en curso (26/10/2026, `feat/historia-2026-27`, D137):**
- [x] /historia: 26/27 «en curso» (plantilla con ficha + Barreiro; naranja quien ya ha jugado, amarillo el resto), sin columna «prevista» ni tramo «Llegan en 26/27»; cifras recalculadas (media y «De paso» sin la temporada en curso, con nota); ficha de persona con enlace a sus estadísticas de 26/27.
- [x] Se recalcula sola en `npm run jornada` y en la rutina A (`historia_en_curso.js` + `build_personas.js`; la rutina A pasa `check:historia`).
- [x] **OK de Iván y merge en `main` (`5d4f1e8`, 26/10/2026)**; `verificar_produccion` TODO OK y /historia comprobada en producción. La copia `Maccabis-rutina-a` ya tiene el script nuevo (`git pull` hecho el 26/10).

**Vista pública con la ubicación libre (26/10/2026, `fix/vista-pista-libre`, D138):**
- [x] Migración `20261027100000_vista_pista_libre` (solo aditiva) aplicada en el Supabase real con D111; la web la usa en la portada, `/club`, el calendario público y el `.ics`.
- [x] **Mergeada en `main` (`fc51d8e`, OK de Iván, 26/10/2026)**; `verificar_produccion` TODO OK y comprobado en producción como anónimo: el 28/10 sale «Ciudad de los Periodistas» en la portada, el calendario, `/club` y el `.ics`.
- [x] `pruebas:respuestas-real` al día (26/10/2026): vale con el interruptor encendido o apagado. Encendido, la base deja responder a lo suyo y para lo ajeno (`no_invitado`). Comprueba el responsable (D103) y que otro gestor no maneja el interruptor. Arreglada la comparación de fechas (`Date` frente a texto), que hacía que se probara con el uuid 0. 46 OK.

**Eventos y Panel (26/10/2026, `fix/eventos-respuestas-y-panel`):**
- [x] La celda «Respuestas» de `/gestion/eventos` (todas las pestañas), la tarjeta «Entreno del miércoles» y una columna nueva «Respuestas» en «Partidos del domingo» del Panel enlazan a `/gestion/eventos/<id>/respuestas`; en el móvil toda la celda es zona táctil. El nombre del evento sigue llevando a editar.
- [x] El Panel («Entreno del miércoles» y «Pendiente esta semana», también en la banda «Gestión esta semana» del inicio) lee el próximo entreno de la **tabla de eventos** con `pistaEfectiva` (`lib/gestion/entreno.ts`), no de la fuente pública: el entreno del 28/10 (ubicación libre «Ciudad de los Periodistas», D119) salía «pista por confirmar».
- [x] **Arreglado en `fix/vista-pista-libre` (D138, 26/10/2026; migración `20261027100000` aplicada en el real con D111). Falta el merge para que se vea en producción.** **La vista pública `v_eventos_publicos` no conoce la ubicación libre (D119):** a un entreno sin `pista_id` le pone la pista de la serie o «por confirmar». Por eso el entreno del 28/10 sale «pista por confirmar (Valdebernardo en obras)» en las páginas públicas que leen la fuente del calendario: portada, `/club`, calendario y `calendario.ics`. Arreglo: migración que añada `ubicacion_nombre` a la vista (y `pista_por_confirmar = false` si la hay), con D111. Pendiente del OK de Iván (cambio de esquema).
- [~] Punto 4 tras el paso 2, lo que queda en el Panel: «A · Actas» (resultados jugados, de `liga_2026-27.json`, que es lo publicado por la rutina A) y los avisos de equipación (`equipaciones_2026-27.json`, configuración) siguen leyendo ficheros. Es lo correcto mientras esos datos no vivan en la tabla; no se migran. _(Auditoría 30/10: obsoleto, era una nota, no una tarea: esos lectores no se migran.)_

**Limpieza de octubre y activación de «respuestas en la web» (26/10/2026, `fix/limpieza-octubre`, D136):**
- [x] Aviso de la **Media Maratón de Moratalaz** (domingo 08/11, meta en nuestro polideportivo) en `data/avisos.json`, del 02/11 al 08/11, para el MdL. Sale en el inicio y, desde esta rama, también en el **mensaje de WhatsApp de la convocatoria** (los avisos vigentes ese domingo para los equipos que juegan, una línea por aviso).
- [x] Importar → Respuestas preparada para la última importación: sin límite de fechas ni de líneas (lee por páginas), resumen por evento tras «Guardar» y, con el interruptor encendido, nunca pisa lo respondido en la web.
- [x] **Activación (decisión de Iván, 26/10/2026), en este orden** (`RUTINAS/C_CONVOCATORIA.md`, apartado 6): (1) Claude importa las respuestas de TODOS los eventos abiertos de SportEasy; (2) Claude coteja evento a evento y pasa el resumen a Iván; (3) con su OK, Claude pone los eventos futuros de SportEasy a «Seleccionar 0 miembros» y comprueba que no piden respuesta (condición 4); (4) Iván marca la J3, la casilla de SportEasy y pulsa Activar; (5) Claude pausa la tarea «Maccabis · respuestas de SportEasy» y prepara el WhatsApp. SportEasy no se cierra; lo que se responda allí después no cuenta. _(Auditoría 30/10: hecho, interruptor encendido desde el 26/10 (D141, corrección; `RUTINAS/C_CONVOCATORIA.md`, apartado 6).)_
- [x] **Comprobado el 26/10/2026 en el real (solo lectura): el entreno del 28/10 está «copiado»** (sin cambio pendiente). Revisar que el **entreno del 28/10** no quede «pendiente de copiar» (el 26/10 se cambió primero en SportEasy y después en la web). Norma: los eventos se cambian **solo en la web** y Claude los copia a SportEasy (D136).
- [x] Ramas remotas: las 30 mergeadas, `feat/calendario-automatico` y `feat/inicio-y-planes` (decisión de Iván) y `fix/limpieza-octubre` (tras su merge) borradas de origin el 26/10/2026; solo queda `main`.

**Norma D134 (26/10/2026):**
- [x] `npm run check:datos` y el hook `commit-msg` (D134), activado en el repositorio principal.
- [x] (26/10/2026, al mergear D137) Activar el hook también en la copia `Maccabis-rutina-a` (`npm run hooks:instalar` tras su próximo `git pull`): allí publica en `main`, que no se comprueba, pero así queda igual en todos los clones. **Pendiente para la próxima vez que se toque la rutina** (26/10/2026; riesgo bajo: solo hace commits de datos).

**`feat/convocatoria-proyeccion` (D124–D129), EN PRODUCCIÓN (merge `c2ea98c`, 26/10/2026):**
- [x] Revisión de la vista previa por Claude y OK de Iván al merge (26/10/2026); `verificar_produccion` en TODO OK, con /liga enlazada, la página de partido sin sesión y «Aviso en la web» sin el interruptor.
- [x] Migración `20261025100000_convocados_domingo` aplicada en el Supabase real (25/10, D111: volcado, revertir ensayado en local, permisos en solo lectura antes y después, 25 cuentas de auth antes y después). `main` no la usa hasta el merge.
- [x] J3 publicada: MdA 47 frente a 56 (error 9), MdL 42 frente a 61 (error 19); error medio 12 puntos en 6 partidos.
- [x] **La proyección se quedaba corta en los 6 partidos:** recalibrada en D133 (`fix/proyeccion-sesgo`, 26/10/2026): error medio de 12 a 5,2 y sesgo de −12 a −3,8 (dejando uno fuera).
- [~] «Cambiar en SportEasy» al evento exacto: sigue pendiente guardar el id de cada evento de SportEasy (el botón lleva al calendario; misma tarea que la del inicio, D117). _(Auditoría 30/10: obsoleto, sin efecto por D136: con el interruptor encendido el botón «Cambiar en SportEasy» no sale.)_
- [~] `index.html` (la web anterior, ya redirigida) sigue pintando «En casa / Fuera»: no se toca porque `pruebas:cuadre` la usa de referencia. _(Auditoría 30/10: obsoleto, nota, no tarea: la web anterior solo redirige (D93) y `pruebas:cuadre` la usa de referencia.)_

**`feat/inicio-y-planes` (D117–D122), mergeada en `main` el 25/10/2026:**
- [x] Revisión de la vista previa por Claude (25/10; de ahí, el arreglo de las respuestas por partido del domingo) y OK de Iván al merge.
- [x] `CALENDARIO_SECRETO` en Vercel, Production y Preview (confirmado por Iván con captura, 25/10). **No cambiarlo:** invalidaría todos los enlaces del calendario personal.
- [x] Sin planes de prueba en la base real antes del merge (0 el 25/10).
- [x] Tabla `gestores` del real: tenía solo a Iván. **Carlos Barreiro y Eduardo Martín-Ortega dados de alta el 25/10** con `db:gestor` y el correo de su ficha (D111: copia previa, recuentos y permisos en solo lectura antes y después).
- [~] **«Responder en SportEasy» al evento exacto:** guardar el id de cada evento en SportEasy (columna nueva, la rellena Claude al copiar) para que el botón del inicio lleve al evento y no al calendario de SportEasy (D117). _(Auditoría 30/10: obsoleto, sin efecto por D136: con el interruptor encendido «Responder en SportEasy» no sale (`components/inicio/piezas.tsx`).)_

**Inmediato (23/10/2026):**
- [x] **Gestión → Asistencia atrasada** (24/10/2026, D116, `fix/asistencia-resumen`): la pantalla lee `asistencia_motivos`; `asistencia_resumen` completada en real (de 48 a 58 en 2026/27) y sin uso; `pruebas:eventos-real` al día con el paso 3.
- [x] **Convocatoria: arreglo del reparto con rivales parejos (D112), sin fijo (D110), sin staging (D111) y nadie dobla por bases (D115) — `fix/convocatoria-reparto` (24/10/2026).**
   - [x] (a) Vista previa de la J3 y la J4 revisada por Iván: de ahí sale D115 (J3 real: 9/8, nadie dobla; J4: MdL 10, aviso 2.1).
   - [x] (b) OK de Iván al merge a `main`.
- [x] **Convocatoria v1 (D107–D109), EN PRODUCCIÓN desde el 24/10/2026 — para usarla en la J4 (08/11/2026, solo juega el MdL a las 11:30):** _(Auditoría 30/10: hecho, en producción desde el 24/10 (D107–D109); la prueba de la J4 está en «Con fecha».)_
   - [x] Respuestas de Iván a la revisión (24/10/2026, D108): interiores (solo mínimos), dificultad con pocos datos, un mensaje sin disponibles, última importación, hoja `jugadores_2026-27.xlsx` con «Ataque (usar)».
   - [x] Migración `20261023100000_convocatoria` **aplicada en el Supabase real** el 24/10/2026 (excepción a staging, D108): volcado previo, prueba de permisos en real en verde, datos privados cargados desde la hoja (24 jugadores).
   - [x] OK de Iván y merge a `main` (24/10/2026); desplegada en producción.
   - [x] Bases de reserva marcados en `/gestion/convocatoria/datos` (24/10/2026, D109).
   - [x] **Regla del entrenador-jugador («fijo»): no aplica en 2026/27** (24/10/2026, D110). Ningún jugador fijo; motor y «Datos de los jugadores» probados sin ninguno.
   - [x] **Primera importación de respuestas de SportEasy** (24/10/2026, Claude): J3, entreno del 28/10 y J4, 92 respuestas, todas válidas. J3 con la regla puntual de D113. Desde entonces, tarea programada «Maccabis · respuestas de SportEasy» (lunes a miércoles 9:54; no importa partidos con «No seleccionados»).
   - [x] Rotación frente a nivel (D109): el nivel va antes; deuda de 2 domingos fuera (regla 4.2).
   - [x] ~~Deuda: crear staging~~ **Cerrada por D111 (24/10/2026):** no se crea; los cambios de esquema van al Supabase real con las protecciones obligatorias (volcado, migración aditiva con `.revertir.sql` probado en local, permisos en real en solo lectura antes y después, recuento de cuentas de auth). Si un cambio no puede ser aditivo, se para y se consulta a Iván (`NORMAS_DE_TRABAJO.md` §10).
   - [x] `fix/pruebas-datos-fijos` mergeada en `main` (24/10/2026); `feat/convocatoria` rebasada encima, todas las suites en verde.
   - [x] `pruebas:activacion` reescrita para el estado actual (redirecciones activas: los casos de `ACTIVAR_REDIRECCIONES.md` redirigen a su ruta); rama `fix/deuda-octubre` (24/10/2026).
   - [x] Panel: campaña de ropa «Abierta» con la fecha límite pasada → estado efectivo compartido con `/gestion/ropa` (`campanaAbiertaAhora`, `pruebas:campana`); tabla «Partidos del domingo» a tarjetas por debajo de 640 px. Rama `fix/deuda-octubre`, **sin merge** (pendiente de Iván; capturas en `privado/mockups_liga/deuda-octubre/`).
   - [x] **Pruebas antiguas que caducaron con el calendario:** comparadas de verdad en `main` y en la rama (mismos fallos); arregladas en `fix/pruebas-datos-fijos` (leen cifras y fechas de los datos; las de respuestas adelantan los eventos de la base de pruebas semanas enteras).
- [x] **Rutina A automática (`feat/rutina-a-auto`, 24/10/2026, D66): revisada por Iván y mergeada en `main` (24/10/2026).** `scripts/rutina_a_publicar.ps1` + `npm run jornada -- --no-interactivo`; la tarea de Windows («\Maccabis\Rutina A - publicar jornada», lunes y jueves 13:00) ejecuta el script desde la copia dedicada `Maccabis-rutina-a` (clon aparte, siempre en `main`; D114).
- [x] **Cerrado (26/10/2026, Iván: ya lo sabe todo el mundo).** **Normativa FBM de esta temporada: desde la J3 (25/10/2026) es obligatorio llevar dorsal en la camiseta de la primera equipación, del mismo color para todo el equipo.** Avisar a la plantilla antes del domingo y tenerlo en cuenta en la convocatoria y en los avisos de equipación (D75).
- [x] **Duplicados en Descargas (`npm run jornada`):** mergeado a `main` el 23/10/2026 con el OK de Iván (merge `--no-ff` `009ede4`): descarta por hash lo ya cargado en `fuentes_fbm/2026-27/` y para si una hoja no puede ser de la jornada a la que iría (`npm run test:duplicados`).

00. **Rediseño web en tres pasos (D76–D80, `docs/PLAN_TRABAJO_2026-27.md` → «Decisiones del 06/10/2026 (tarde)»)**
   - [x] **Paso 1 — Unificación web** (06/10/2026, rama `feat/rediseno-web`, **mergeado a `main` el 06/10/2026 con el OK de Iván, D88**): portada pública en `/`, sistema visual, calendario con entrenos y feed iCal, Acceso, Mi zona y Gestión con el aspecto nuevo, base instalable, inventario `docs/MIGRACION_WEB.md`. Pruebas: `pruebas:portada` + todas las anteriores.
   - [x] Respuestas de Iván al paso 1 (06/10/2026, noche, D81–D87): fundación 2013; entrenos sin Navidad, Reyes ni Semana Santa y último el 05/05/2027 (festivos comprobados en la fuente oficial); `datos:sync` dentro de `npm run jornada`; indexación de la web pública; página `/club`; motivos de ausencia fuera de los ficheros públicos (P1) y P3 borrado.
   - [x] OK a la vista previa y merge de `feat/rediseno-web` a `main` (06/10/2026, D88): `--no-ff`, push y producción verificada.
   - [x] `asistencia_motivos` aplicada en el Supabase real (06/10/2026, D88): `db:backup`, `db:migrar` y `db:asistencia` (43 + 48 filas); `verificar_real` ampliado: anon, jugadores y no gestores no la leen, los gestores sí, y las otras 8 tablas de `public` idénticas antes y después.
   - [x] **Paso 1b — Una sola navegación (D89, D90)** (07/10/2026, rama `feat/navegacion-unica`, **sin mergear**: espera el OK de Iván a la vista previa, que revisa Claude en su Chrome): cabecera única con sesión leída en el servidor, barra inferior y hoja «Más» en móvil, menú de Gestión con submenús y «paso 2», barras propias de Mi zona y Gestión, Gestión en tema oscuro, Mi zona a dos columnas en escritorio, `/cuenta` única (`/gestion/cuenta` redirige), barra de vuelta en GitHub Pages. `npm run pruebas:navegacion` (nueva).
   - [x] OK de Iván a la vista previa de `feat/navegacion-unica` (07/10/2026); el pie de la portada usa la misma sesión que la cabecera (sin sesión «Acceso jugadores y gestores»; con sesión «Mi zona» y, para gestores, «Gestión»).
   - [x] **Panel de Gestión, móvil:** la tabla «Partidos del domingo» va apretada a 375 px; pasarla a tarjetas en móvil (como Scouting). _(Auditoría 30/10: hecho, hecho en `fix/deuda-octubre` (tarjetas por debajo de 640 px), mergeada (ESTADO, «Deuda de octubre»).)_ Rehecha en D150 (`feat/ausencias-panel-movil`, mergeada el 31/10): la columna «Respuestas», llegada después, volvía a apretarla; ahora tarjeta como las de Scouting.
   - [x] Al migrar cada sección (Liga → Plantilla/Ficha → Historia, `PLAN_TRABAJO_2026-27.md`, 07/10): cambiar su entrada de `MENU` (`plataforma/src/lib/web.ts`) a la ruta de la plataforma y su enlace en la barra de GitHub Pages; dar de alta las entradas «paso 2» de `MENU_GESTION` (Eventos y pistas, Convocatoria, Asistencia y motivos) cuando existan sus pantallas. _(Auditoría 30/10: hecho, Liga, Plantilla e Historia migradas (D91–D93) y todas las entradas de Gestión con ruta (`plataforma/src/lib/web.ts`).)_
   - [x] **Paso 2: pantalla de motivos para gestores** (D82/D88) — hecha el 08/10/2026 como `/gestion/asistencia` («Asistencia y motivos», D95). Original:: ver la asistencia con motivos (excusa, sin excusa, no convocado, lesión) desde `/gestion`, leyendo `asistencia_motivos` (RLS solo gestores). Hoy solo en la tabla y en `privado/asistencia/`.
   - [x] P2: **no se reescribe el historial** (decisión de Iván, D88).
   - [x] Instalaciones de partidos y de entrenos en `/club` y en `MEMORIA.md` (D88).
   - [x] **Paso 2 — Eventos y pistas en fase puente (D80, D94, D95)** (07–08/10/2026, rama `feat/eventos-puente`, pista E): hecho. `/gestion/eventos` (lista, filtros, aviso de entrenos sin pista, «Copia a SportEasy», últimas lecturas, pistas), crear/editar evento (solo este / este y los siguientes), `/gestion/eventos/<id>/respuestas`, `/gestion/eventos/importar` (calendario y respuestas), `/gestion/eventos/pistas` y `/gestion/asistencia`; calendario público, `.ics`, portada, `/club`, Mi zona y panel leen de la tabla. Rutinas B y C actualizadas (`docs/RUTINAS/`).
     - [x] **Pendiente tras el paso 2:** (1) ~~comparar EventoRespuestas y EventoImportar con el lienzo~~ **revisado por Claude en producción el 08/10: coinciden (D98)**; (2) ~~27 entrenos y dirección de la Caja Mágica~~ **hechos el 08/10 (D97)**; (4) ~~migrar a la tabla los últimos lectores de ficheros (resultados jugados, Scouting y avisos de equipación de `equipacion.ts`)~~ **hecho el 31/10 (D151, `feat/calendario-una-fuente`, sin merge): Scouting y los avisos de `equipacion.ts` leen la tabla; los resultados jugados se quedan en fichero (los publica la rutina A, que regenera la copia del calendario)**; (5) **Convocatoria** (sigue siendo «paso 2» en el menú), avisos push y respuestas de los jugadores en la web: paso 3; (6) retirar `asistencia_motivos` será otra decisión, más adelante. Original del paso 2: Requiere esquema nuevo en Supabase (eventos, series, excepciones, pistas con estado, estado de copia a SportEasy): **backup + ~~staging~~ antes de producción** _(30/10: sin staging, D111)_. Pantallas según las maquetas `privado/mockups_liga/rediseno/`: _(Auditoría 30/10: hecho, (1) y (2) hechos (D97, D98); (5) hecho (convocatoria D107, respuestas y avisos D99, activado D136); (4) sin efecto: la nota del Panel dice que esos lectores no se migran; (6) movido a «Pendiente de Iván».)_
     - **Eventos** (gestión, entrada «Calendario y eventos» del menú lateral): cabecera «Temporada 26/27 · Calendario y eventos» con botones «Entreno semanal» (editar la serie) y «Nuevo evento»; **banner de pista** cuando la habitual está en obras («Valdebernardo está cerrado por obras. Hasta que reabra, cada miércoles hay que fijar pista. Sin pista todavía: miércoles 14» + «Elegir pista del día 14»); pestañas **Próximos · Entrenos · Partidos · Amistosos y torneos · Pasados**; tabla **Fecha · Evento · Pista · Respuestas · SportEasy**: hora y hora de encuentro de los partidos («10:15 · encuentro 9:55»), aviso de equipación, «Cambiado solo esta semana», respuestas «11 van · 8 ? · 5 no» (o «Se abre al fijar pista», «Convocatoria el martes»), estado de copia («Al día», «Pendiente de copiar», «Aún no»); los dos partidos del mismo domingo agrupados («09:00 y 14:00»). Lateral: **Pistas** (+ Añadir: Valdebernardo habitual · cerrada por obras; Caja Mágica provisional; Moratalaz pistas 1 a 3, partidos de liga) y **Copia a SportEasy** («1 cambio pendiente: entreno del 14, falta la pista. Cuando la fijes, Claude lo copia y avisa a la plantilla»). Nota de fase puente.
     - **EventoEditar**: tipo (Entreno · Partido de liga · Amistoso · Torneo · Entre nosotros); fecha, empieza, termina, quedada; pista (desplegable + «Nueva pista»; si la habitual sigue en obras y no se elige, sale «Pista por confirmar» y **no se piden respuestas**); si es de la serie «miércoles 20:30–22:30»: aplicar a **solo este miércoles** o **este y los siguientes**; quién (toda la plantilla · solo MdA · solo MdL); recordatorios (lunes 19:00 y el mismo día a las 12:00); «avisar a la plantilla al guardar» (llega en el paso 3); fase puente: al guardar, Claude prepara la copia en SportEasy y pide el OK; «Cancelar este entreno»; «Guardar sin avisar» / «Guardar y avisar».
     - Gestión → panel: el recuadro «Entreno del miércoles» se llena con las respuestas leídas de SportEasy (van / sin responder / no van) y «Recordar a los N que no han respondido» (lo propone Claude, lo envía Iván). Mi zona → «Tu agenda»: «Vas / No vas / Responde» y «Convocado» en lugar de «pendiente».
     - Rutina de navegador nueva (o ampliación de la B/C): copiar a SportEasy los eventos creados o cambiados, con OK. _(Sin efecto desde D153, 31/10/2026: ya no se copia nada a SportEasy.)_
     - Primera sección migrada: **Liga 26/27** (`docs/MIGRACION_WEB.md`).
   - [x] **Paso 3 EN PRODUCCIÓN desde el 09/10/2026 (merge `67d88f1`, D99–D105), interruptor APAGADO; tarea de avisos programada.** Pendiente: [→] prueba de avisos en iPhone/Android reales (movida a «Pendiente de Iván»); [~] 3 jornadas limpias seguidas (sin efecto: Iván activó sin esperar, D136) (**2/3 en el panel a 26/10**; falta marcar la J3); [x] 20 de 27 dentro de la web (**26/27 a 26/10**); [x] casilla de SportEasy (activado el 26/10). **1/27 con avisos activados. Decisión de Iván (26/10/2026): activar ya, con el procedimiento de D136** (arriba, «Limpieza de octubre»). (Detalle de lo construido, 08/10:) Hecho: correcciones de D103; condición 4 resuelta (D104, SportEasy sin notificar); volcado completo + 2 migraciones aplicadas en el Supabase real + `pruebas:respuestas-real` en verde. Pendiente: (1) OK de Iván a la vista previa; (3) `SUPABASE_SERVICE_ROLE_KEY` en `.env.local` y las 5 variables en Vercel (`plataforma/LEEME.md` §8) + redeploy; (4) merge a `main`; (5) `npm run avisos:programar -- --aplicar`; (6) Iván prueba en iPhone y Android (`docs/PRUEBA_AVISOS_MOVILES.md`); (7) marcar jornadas limpias desde la J2 y, cuando se cumplan las condiciones, encender (D99.13). Lo de abajo es el detalle original.
   - [x] **Paso 3 — El jugador responde en la plataforma y avisos (D78).** _(Auditoría 30/10: hecho, paso 3 en producción (D99–D105) y «respuestas en la web» encendido desde el 26/10 (D136; D141, corrección); el aviso al jugador de D146 está en «Pendiente de Code».)_
     - **EventoMovil** (jugador, oscuro): bloque **«Activa los avisos»** (iPhone: Compartir → «Añadir a pantalla de inicio», abrir desde el icono, pulsar el botón y aceptar; Android: basta el botón) con ejemplo de aviso («Entreno del miércoles 14: será en [PISTA], de 20:30 a 22:30. ¿Vas?»); tarjeta del evento (tipo, fecha, hora y quedada, pista con «abrir en el mapa»); **«¿Vas?» Voy · No voy · Duda**; si no va, motivo **opcional** (solo lo ven los gestores, D46); contadores Van · No van · Sin responder (con nombres, D46).
     - Avisos push de la web instalada (service worker ya registrado, `public/sw.js`), recordatorios automáticos y aviso al cambiar pista u hora; SportEasy deja de ser la fuente de respuestas función a función (D64).
     - **«No voy» con motivo y periodos de no disponibilidad (D87):** al responder «no voy», el jugador **elige un motivo** de una lista (como en SportEasy). Además puede marcar **periodos de no disponibilidad** (viaje, vacaciones…) **de forma visual**: en un calendario elige el **desde** y el **hasta** y el motivo; eso pone «no voy» con ese motivo en **todos los eventos del periodo** y en **los que se creen después dentro de él** (al crear un evento se miran los periodos vigentes). Puede ver, editar y borrar sus periodos. **Gestores:** ven motivos y periodos de todos (en Eventos y en el detalle de cada evento). **Resto de jugadores:** solo «no va» (D46, D82) _(30/10: cambiado por D141: los jugadores ven los nombres de quien va, duda, no va y no ha contestado; los motivos siguen solo para gestores, D82)_. Esquema nuevo (respuestas con motivo, periodos de no disponibilidad), con RLS como `asistencia_motivos`, backup y ~~staging~~ antes de real _(30/10: sin staging, D111)_.
     - **Fase puente (D80):** la rutina C lee de SportEasy tanto los motivos como los periodos de no disponibilidad, y Gestión los muestra; los jugadores siguen respondiendo en SportEasy hasta el cambio.
     - Resto de migraciones de `docs/MIGRACION_WEB.md`.

0. **[CERRADO] Avisos de choque de equipación (D75)** — con la regla oficial (Bases 47 JDM, 5.11), mergeado a `main` el 06/10/2026.
   - [x] Equipaciones, regla, módulo único, web, Mi zona, gestión, Scouting, migración en producción y pruebas.
   - [x] Rutina C: añadir la línea `lineaEquipacion` a la convocatoria/WhatsApp. _(Auditoría 30/10: hecho, `lineaEquipacion` ya va en el mensaje (`plataforma/src/lib/convocatoria/mensajes.ts`).)_
   - [x] Revisar cambios de equipación de los rivales y el orden local/visitante en cada revisión de calendario (rutina B, `equipacion:sync`). _(Auditoría 30/10: hecho, incorporado como paso fijo de la rutina B (`docs/RUTINAS/B_CALENDARIO.md`, D75).)_

1. **[CERRADO] Plataforma v0: identidad, zona personal y pedido de ropa** — mergeada a `main` el 02/10/2026 (merge `ad972df`).
   - [x] Esqueleto Next.js en `plataforma/` + migraciones con RLS en todas las tablas + semilla de la plantilla 26/27 y enlaces.
   - [x] Zona personal `/j/<enlace>`, pedido de ropa (VIVE), zona de gestión (jugadores y enlaces, pedidos, Excel para VIVE).
   - [x] Pruebas de extremo a extremo (`npm run pruebas`, 81 comprobaciones OK).
   - [x] Supabase real creado por Iván, migraciones y semilla aplicadas, Iván gestor; verificación de seguridad contra el proyecto real 42/42 OK (26/09/2026).
   - [x] Nombres visibles confirmados (D61). Dorsal libre en pedidos para familiares (D60).
   - [x] **Login único con Google o código por correo, con lista blanca** (D68, 02/10/2026) — sustituye a los enlaces `/j/<token>` (D45, derogada). Migración `20261002120000_login_google_lista_blanca.sql` aplicada en el proyecto real; `npm run pruebas` y `node pruebas/verificar_real.mjs` en TODO OK.
   - [x] **Google Cloud** (proyecto "Maccabis", pantalla de consentimiento, credenciales OAuth) **y proveedor Google activado en Supabase** — HECHO, verificado por Claude el 02/10/2026.
   - [x] **Hook "Before User Created"** (`public.antes_de_crear_usuario`) **y "Allow new users to sign up"** activado **en ese orden** (`plataforma/LEEME.md`, apartado 3) — HECHO por Iván el 02/10/2026.
   - [x] **Site URL y Redirect URLs** de Supabase (`plataforma/LEEME.md`, apartado 3, punto 5) — verificadas el 02/10/2026.
   - [x] `npm run db:correos` ejecutado (02/10/2026) con `SportEasy_maccabis (1).xlsx`: 8 correos casados por nombre exacto. Ampliado el mismo día: Edimil Feliz Gómez, Ignacio Mateos Aparicio y Nicolás Yamín Squicciarini dados de alta como jugadores `solo_entreno` (entrenan, sin ficha MdA/MdL, el motor no los convoca) con su correo. Total real: **28 jugadores, 11 con correo**.
   - [x] Las 17 correspondencias restantes (nombre de SportEasy ≠ nombre oficial exacto, p. ej. "Barrimelo Barreiro" = Carlos Barreiro), confirmadas por Iván (02/10/2026) y escritas. **28/28 jugadores con correo.**
   - [x] **Iván:** Vercel configurado (carpeta raíz `plataforma`, 2 variables públicas). **"OK vista previa"** dado el 02/10/2026, **después del merge** (`ad972df`): validado en el móvil sobre `maccabis.vercel.app` ya en producción, con "Entrar con Google" probado de verdad.
   - [x] Dar de alta como gestores a Carlos y Edu por correo (`npm run db:gestor`): hecho el 25/10/2026 (Edu ya vinculado; Carlos, ver arriba).
   - [x] **Abrir la campaña "Ropa 2026/27"** desde `/gestion`, fecha límite **domingo 18/10/2026** (decidido por Iván, 02/10/2026). Abierta por Claude (navegador).
   - [x] **Pedido de ropa 26/27 enviado a VIVE** (campaña cerrada, 9 pedidos; `db:estado` del 26/10/2026: 1 campaña, 9 pedidos).
   - [x] **Merge a `main`** (merge `--no-ff` `ad972df`, 02/10/2026) — verificado antes y después: `npm run pruebas` 93/93 OK, `node pruebas/verificar_real.mjs` 43/43 OK, en los dos casos. Empujado a origin.
   - [x] **Cambio de correo seguro** (03/10/2026, rama `feat/correo-seguro-jugadores`, sin mergear): `public.cambiar_correo_jugador` sincroniza `jugadores.email` con su cuenta de Auth (la renombra si ya existía, sin huérfanos ni duplicados) y con `gestores.email` si esa persona también es gestora. `npm run db:correo -- <person_id> <correo_nuevo>` para hacerlo desde local. Aplicados en real: Guillermo Galán Domingo → Gmail, David López Lucero → Gmail, Tomás Teruel → Gmail (confirmados por Iván el 03/10/2026). Marca "Entrará con código por correo" en Gestión → Jugadores para quien no tiene Gmail. `npm run pruebas` 107/107 OK, `node pruebas/verificar_real.mjs` TODO OK. Detalle en `docs/ESTADO.md`.
   - [x] ~~Pedir su Gmail a 6 jugadores~~ **Obsoleto (26/10/2026):** 26 de 27 ya han entrado en la web; solo falta Fernando M.
   - [x] **Envío propio de correo YA configurado** (comprobado por Claude en el panel de Supabase el 31/10/2026): SMTP de **Gmail personal de Iván** (`smtp.gmail.com`), remitente **«Maccabis»**, límite de **unos 500 correos al día**. Los códigos y enlaces de acceso ya no salen por el servicio compartido de Supabase. (Ya se vio el 26/10/2026.) Los códigos ya no salen por el servicio compartido de Supabase. **Plantilla del código HECHA** (26/10/2026): `{{ .Token }}` en español (LEEME §3 y §7 cumplidos).
   - [x] **Google falla con el error genérico si el correo tiene una cuenta de Auth sin confirmar** (creada por un código pedido y nunca usado; caso Edwin, 26/10/2026). Hecho en `feat/numeros-desplegables`, sin cambios de base de datos: cuando Google falla, `/entrar` sugiere «Prueba con el código por correo: al entrar una vez así, Google funcionará después».
   - [x] **Longitud del código:** Supabase «Email OTP Length» **no se ha cambiado y sigue en 8**. La solución es que la casilla de `/entrar` acepte de 6 a 8 dígitos (`minLength 6`, `maxLength 8`) y se llame «Código del correo»; `pruebas:numeros` entra con un código de 6 y con uno de 8.
   - [x] **«Han entrado» por entrada real** (D140, `fix/panel-entrados`): cuenta solo quien tiene `last_sign_in_at`; quien pidió código y no entró sale en «Faltan» con su nota. Mergeada (`45e476e`) y migración `20261027110000` aplicada en el Supabase real con D111 (27/10/2026): Panel real 26/27, falta Fernando M.
   - [x] **Pendiente de Iván:** decidir si la rama `feat/correo-seguro-jugadores` se mergea a `main` (el código ya está aplicado en el proyecto real independientemente del merge). _(Auditoría 30/10: hecho, la rama era ancestro de `main` y se borró en la limpieza del 29/10 (ESTADO, «Limpieza de ramas y worktrees»).)_
2. **Rutinas semanales, Fase 1 "Aprendizaje" (D63, `docs/PLAN_TRABAJO_2026-27.md`):**
   - [x] **Lun 5/10:** aprendizaje de la rutina A con las actas de la J1 (Enlace Móvil de Windows + control del ordenador, D70 matiza D69; Iván solo tiene el móvil encendido, con wifi y cerca del PC). _(Auditoría 30/10: hecho, hecho; la rutina A es automática desde el 24/10 (D66, `feat/rutina-a-auto`).)_
   - [x] **Jue 8/10, 20:15:** sesión de aprendizaje de la rutina B (calendario, por navegador) con Iván. _(Auditoría 30/10: hecho, hecho; la rutina B está escrita y usa Importar → Calendario (`docs/RUTINAS/B_CALENDARIO.md`).)_
   - [x] **Lun 12/10:** sesión de aprendizaje de la rutina C (disponibilidad y convocatoria, por navegador) con Iván, para la J2. _(Auditoría 30/10: hecho, hecho; la rutina C está escrita y en uso desde la J2 (`docs/RUTINAS/C_CONVOCATORIA.md`).)_
4. **J2 (18/10):** la disponibilidad y la convocatoria las cubre la **rutina C** (aprendizaje lunes 12/10, leyendo SportEasy — `docs/PLAN_TRABAJO_2026-27.md`), no la plataforma: ya no hace falta construir nada de esto para la J2.
   - **Movidas a la Fase 3 (noviembre, `docs/PLAN_TRABAJO_2026-27.md`)** — venían de este punto 4, "Bloque siguiente, para la J2 (18/10)": **calendario único** (carga inicial desde el Ayuntamiento o desde el calendario de los delegados subido una vez); eventos editables por gestores; entreno recurrente con todos los que entrenan convocados; **"Mi semana"** (disponibilidad por partido, plazo martes 22:00); lista de quién va (D46); panel de disponibilidad con recordatorio de WhatsApp; pase de lista posterior; detector de cambios con Aceptar/Ignorar (D47, ver `docs/SONDEO_CALENDARIO_AYTO.md`).
   - ~~**Staging de Supabase (D53)** se mantiene como requisito previo a la Fase 3, antes de tocar esquema o datos en producción.~~ _(30/10: superado por D111: no hay staging; los cambios de esquema van al real con volcado, migración aditiva con `.revertir.sql`, permisos en solo lectura antes y después y recuento de auth.)_
5. ~~**Motor de convocatoria v0.1 para la J3 (25/10):** solo restricciones duras (D48)~~ → **sustituido por la convocatoria v1 completa (D107, rama `feat/convocatoria`), para la J4.**
6. **Migración del dashboard** a la plataforma.
7. **Estadísticas de rivales** (`docs/SONDEO_RIVALES_STATS.md`; datos por jugador de otros equipos solo en gestión).
   - [x] **Liga 26/27 (06/10/2026, D73/D74):** pipeline, `data/liga_2026-27.json`, pestaña pública (en `main`), tablas privadas y pantallas de gestión Scouting rivales y Liga consolidada (rama `feat/plataforma-v0`), migraciones aplicadas al proyecto real y J1 cargada.
   - [x] **`feat/plataforma-v0` mergeada a `main`** (06/10/2026, `ae4f4cc`) y verificada en producción (Scouting rivales y Liga consolidada, solo gestores).
   - [x] **Tabla "Todos los jugadores", líderes por partido, fichas de dobladores filtradas y enlaces** en Liga consolidada (06/10/2026): OK de Iván y mergeado a `main`.
   - [x] Rutina A: bajar cada lunes las hojas de los dos grupos (`docs/RUTINAS/A_ACTAS.md`); la J2 es la primera vez. _(Auditoría 30/10: hecho, hecho: la liga 26/27 lleva los dos grupos desde la J1 (ESTADO, «Liga 26/27», D73).)_
8. **Tesorería** (solo registro de cuentas, D52).

**Plan B (02/10/2026, D69/D70; matizado el 23/10/2026, D106):** **subida de actas desde la zona de gestión** (hoy: actas desde la web gesdeportiva.fbm.es con la sesión de Iván en Chrome, D106; hojas con Claude controlando Afición FBM por Enlace Móvil, D70, `docs/PROCEDIMIENTO_JORNADA.md`). Solo se construye si esa vía deja de ser viable (p. ej. si Afición FBM bloquea el acceso remoto).

**Además:**
- [~] **Exportar el balance de asistencias de SportEasy antes de apagarlo** (noviembre), para conservar los eventos de 26/27. _(Auditoría 30/10: obsoleto, D64 (SportEasy como respaldo hasta septiembre de 2027) deja sin efecto «antes de apagarlo (noviembre)»; reformulada en «Pendiente de Code».)_ _(D64 derogada por D153, 31/10/2026.)_
- [x] ~~Mergear `feat/pipeline-estadisticas`~~ — HECHO (26/09/2026, `f69a39f`), test de regresión OK en `main`. Listo para la J1 (5/10).
- [~] `feat/calendario-automatico`: revisar y mergear como detector de cambios (D47), dentro del bloque de la J2. _(Auditoría 30/10: obsoleto, decisión de Iván del 26/10: sustituida por Importar → Calendario de la rutina B (ESTADO, «Limpieza de octubre»); recomendación sobre la rama en «Pendiente de Iván».)_

**SportEasy 26/27 (02/10/2026, D62):**
- [x] ~~Decidir si se mantiene el apagado de SportEasy en noviembre o se usa toda la temporada.~~ — **RESUELTO:** `docs/NORMAS_DE_TRABAJO.md` §8 (D64) fija que se mantiene **completo como respaldo hasta septiembre de 2027**, sin apagarlo antes. _(D64 derogada por D153, 31/10/2026: SportEasy ya no se usa para nada.)_
- [x] **Jornadas 2 (18/10/2026) y 13 (07/02/2027):** MdA y MdL juegan a la misma hora (10:15); esos domingos los de doble ficha no pueden estar en los dos partidos. Tenerlo en cuenta en el motor de convocatorias. _(Auditoría 30/10: hecho, lo cubre la convocatoria v1: no se dobla si los dos partidos empiezan a la misma hora exacta (D107; `pruebas:convocatoria-motor`, caso «misma hora»).)_
- [x] **Pasar el calendario 26/27 a datos del repo** (p. ej. `data/calendario_2026-27.json`) para la futura web, si se mantiene el plan de calendario propio. Sin datos personales. _(Auditoría 30/10: hecho, `data/calendario_2026-27.json` con los 44 partidos, desde el 02/10 (`3b66676`; ESTADO, «Calendario oficial 2026/27»).)_

---

### Ahora — arranque de la temporada 2026/27 (jornada 1: domingo 4/10, D38) — _histórico; ver "Orden vigente" arriba_

#### 0. Pendiente de Iván (desbloquea lo demás)
- [x] **Verificar con Claude Code la rama `feat/pipeline-estadisticas`** y decidir si se mergea **antes del 4/10**. Es lo que procesa la jornada 1 (ver punto 2). _(Auditoría 30/10: hecho, mergeada el 26/09 (`f69a39f`).)_
- [~] **Verificar la rama `feat/calendario-automatico`** (se mergea después de la del pipeline). _(Auditoría 30/10: obsoleto, igual que la anterior (decisión de Iván del 26/10).)_
- [~] **Prueba de exportación de SportEasy:** ¿"Asistencias → Por eventos → exportar" incluye **eventos futuros con respuestas** (p. ej. el amistoso del 27/09)? Indicio: el export de hoy llega sólo hasta el 23/09 (`docs/SPORTEASY.md`). Decide la "Decisión pendiente" de abajo. _(Auditoría 30/10: obsoleto, D99/D136: las respuestas se dan en la web; ya no depende del export de SportEasy.)_
- [~] **Pedir al soporte de SportEasy la plantilla Excel de importación del calendario** (vía principal, D36). _(Auditoría 30/10: obsoleto, D44/D62: el calendario se cargó con el agente de navegador (D36 sin efecto).)_
- [~] **Leer la cláusula literal de SportEasy** (`docs/SPORTEASY.md`) y decidir si se mantiene el agente de carga como plan B (D36). _(Auditoría 30/10: obsoleto, D62: el agente de navegador es la vía, no el plan B.)_
- [x] Tabla de posiciones, niveles A–E y Dobla/No dobla de 2026/27 guardada en `privado/plantilla_2026-27.csv` (con `person_id`) y criterios de reparto en `privado/criterios_convocatoria.md`, fuente de la rutina C. Ignorados por git; no se copian a `data/` ni a docs.
- [x] **Responder las preguntas abiertas** de `docs/REGLAS_CONVOCATORIA.md`: respondidas por Iván el 23/10/2026 (reglas v1, D107).
- [x] ~~Confirmar `docs/PLANTILLA_26-27.md`~~ — HECHO (25/09/2026): 3 personas nuevas creadas, `previsto_2627` actualizado, tabla de motes.
- [x] ~~Recuperar la hoja de Torneos 2018 del MdL~~ — **irrecuperable** (Iván): congelada como "sin PDF" con sus 17 nombres (D41).
- [x] ~~Decidir sobre el sondeo de actas~~ — HECHO: un solo gesto de Iván; sin permiso de la FBM (D35).

#### Decisión pendiente — ¿sustituir YA la confirmación de disponibilidad de SportEasy?
**Si el Excel de SportEasy no trae eventos futuros** (prueba de Iván arriba), la disponibilidad semanal no se puede sacar de SportEasy y habría que adelantar a 26/27 lo que D30 dejaba para 27/28: una función propia de confirmación de disponibilidad. Dos opciones:
- **(a) Cuentas de usuario** para los ~22 jugadores (login real, Supabase Auth). Más robusto; más fricción para el jugador (registro y contraseña).
- **(b) Enlace personal sin contraseña** por jugador (un enlace secreto por persona, que se manda por WhatsApp). Cero fricción; si el enlace se reenvía, otro puede contestar por él.
- **Requisito en las dos:** **roles separados**. Un jugador **nunca** puede ver niveles ni datos de gestión (D39); sólo su propia disponibilidad (y como mucho, quién va).
- **Depende de** la prueba de exportación de Iván. No se construye nada hasta decidir.

#### 1. Calendario 26/27 con horas + carga en SportEasy
- [x] **Tabla limpia del calendario y marcadores desde datos abiertos** — HECHO en rama `feat/calendario-automatico` (sin mergear): `data/calendario_2026-27.json` + `data/sporteasy_calendario_2026-27.csv`, por código de equipo, con margen entre las dos fichas del mismo domingo. Workflow gratuito (aviso semanal + descarga con botón). `docs/CALENDARIO.md`.
- [~] **Cuando el portal publique la 26/27:** `--descubrir`, confirmar los códigos de MdA (G1) y MdL (G2) con el acta de la jornada 1 y escribirlos en `scripts/calendario/config_2026-27.json`. _(Auditoría 30/10: obsoleto, decisión de Iván del 26/10 (Importar → Calendario sustituye a `feat/calendario-automatico`).)_
- [x] **Mientras no publique (probable en la jornada 1, D38):** transcribir el calendario que reciban los delegados a `data/calendario_manual_2026-27.csv`. _(Auditoría 30/10: hecho, hecho: el calendario se transcribió de Deportes/web a `data/calendario_2026-27.json` el 02/10.)_
- [x] **Carga en SportEasy con la plantilla del soporte** (D36). Plan B: agente supervisado (D31), si Iván lo mantiene. _(Auditoría 30/10: hecho, 40 partidos cargados en SportEasy con el agente el 02/10 (D62).)_
- [x] ~~Arreglar la URL del 300257~~ — HECHO (25/09/2026): el portal renumeró los recursos; tabla nueva en `build_rivales_2026_27.py`, resultado idéntico.
- [~] Refrescar la pestaña de rivales con los grupos definitivos cuando el 211549 publique la 26/27. _(Auditoría 30/10: obsoleto, D73/D93: la pestaña antigua solo redirige; los rivales de la temporada están en Liga y Scouting.)_

#### 2. Actas y estadísticas (primera prioridad de construcción, D32)
- [x] **Pipeline local reproducible** — HECHO en rama `feat/pipeline-estadisticas` (sin mergear): `scripts/estadisticas/`, en Node, integrado en `build:datos`. Test de regresión contra 2025/26 superado (`npm run test:regresion`). Guarda además **hora y pista**.
- [x] **"Un solo gesto" semanal** — HECHO en la misma rama: `npm run jornada`. Iván descarga actas y hojas sin renombrar; el comando copia a `fuentes_fbm/2026-27/` (fuera de git), valida y resume.
- [x] **Jornada 1 (4/10):** primera ejecución real de `npm run jornada` (requiere haber mergeado la rama). _(Auditoría 30/10: hecho, J1 procesada el 05/10 (ESTADO, «Jornada 1 de 2026/27 procesada»).)_
- [~] Probar la lectura del **export directo de SportEasy** con partidos de liga de 26/27 (hasta ahora sólo hay amistosos y entrenamientos). _(Auditoría 30/10: obsoleto, D72: en los partidos de liga manda la hoja de la FBM.)_
- [x] ~~Tabla 2026/27 del diccionario de nombres (dos "Eduardo")~~ — resuelto por la tabla de motes de `docs/PLANTILLA_26-27.md`; las hojas de la FBM traen nombre completo.

#### 3. Convocatorias con doble ficha (estreno en la jornada 3, D34)
- [x] **Reglas de convocatoria v0** — DOCUMENTADAS (25/09/2026): `docs/REGLAS_CONVOCATORIA.md` (sin nombres ni niveles). Se validan en las jornadas 1 y 2, convocadas a mano con el chat de diseño (D40).
- [~] **Flujo semanal objetivo** (sin cambios): lunes disponibilidad (recordatorios: SportEasy Premium, D37) · lunes-martes propuesta de reparto MdA/MdL · martes mensaje de WhatsApp · domingo noche actas y estadísticas (`npm run jornada`). _(Auditoría 30/10: obsoleto, D99/D136: disponibilidad y recordatorios en la web; flujo vigente en `docs/RUTINAS/`.)_
- [x] **Reglas v1** tras las jornadas 1 y 2, con los ajustes anotados por Iván. _(Auditoría 30/10: hecho, reglas v1 (D107, 23/10).)_
- [x] Jornadas 1 y 2: se convocan como hasta ahora, aplicando las reglas v0 a mano (D34, D40). _(Auditoría 30/10: hecho, J1 y J2 convocadas así (D34, D40); la v1 entró después (D107).)_

#### 4. Hacia 27/28: sustituir SportEasy (D30) — _sin objeto desde D153 (31/10/2026): SportEasy ya no se usa para nada_
- [x] **Confirmación de disponibilidad:** primera función candidata. Puede adelantarse a 26/27: ver "Decisión pendiente" arriba. _(Auditoría 30/10: hecho, respuestas en la web (D99) y activadas el 26/10 (D136).)_

### Después — migración a Next.js (continúa, por detrás de lo anterior, D32)

- [x] **Arrancar el proyecto en Claude Code** (repositorio, Next.js base, conectar Supabase + Vercel). Iván debe crear cuentas gratuitas de Supabase y Vercel (credenciales NUNCA por chat; se manejan en Claude Code). _(Auditoría 30/10: hecho, plataforma Next.js + Supabase + Vercel en producción desde el 02/10 (D55).)_
- [~] Elegir **nombre para la sesión de Claude Code** (TCPC usa "Fable"). _(Auditoría 30/10: obsoleto, sin efecto: no ha hecho falta.)_
- [x] **Migrar el dashboard de estadísticas 25/26** (v1 web estática) a la zona pública del nuevo stack. _(Auditoría 30/10: hecho, migración de Liga, Plantilla e Historia (D91–D93).)_
- [x] **Integrar estadísticas históricas** de Carlos — HECHO (rama `feat/historico-temporadas`, 04/08/2026).
  - Las **10 temporadas** con estadística (13/14, 14/15, 15/16, 17/18, 18/19, 19/20, 20/21, 21/22, 23/24, 24/25) más los MdA agregados de 23/24 y 24/25.
  - Resuelto con **selector de temporada en el mismo dashboard** (ver DECISIONS D8), no aparte.
  - Pipeline reproducible: `npm run build:datos`. Informe en `docs/INFORME_HISTORICO.md`.

#### Pendiente del histórico (cabos sueltos, ninguno bloquea)

- [x] **Ampliar el diccionario de nombres al MdA** — HECHO (04/08/2026). Iván cerró las tablas `### 2023/24 (MdA)` y `### 2024/25 (MdA)`; los 37 motes resuelven a persona real y no queda ninguno sin catalogar.
- [x] **Unificar el `person_id` de Víctor Martínez** — HECHO (04/08/2026). Unificado a `martinez-martinez-victor` en todos los datos.
- [x] **4 personas con estadísticas ausentes de la matriz** — HECHO (04/08/2026): añadidas en los años que confirman las actas.
- [x] **Identificar los nombres de hojas de inscripción** — HECHO (04/08/2026): 5 personas creadas y el "Alejandro de Alicante" unificado.
- [x] **Confirmar las correspondencias dudosas** — HECHO (04/08/2026): dos eran erratas de nombre y tres se confirmaron como alias.
- [x] **Fijar el criterio de los "Torneos Municipales"** — HECHO (04/08/2026): pertenecen a la temporada que termina en ese año; liga y torneo se suman (D19).
- [x] **Aplicar de verdad las hojas de torneo a la matriz** — HECHO (04/08/2026): retirado el filtro obsoleto que las excluía todas; 2016/17 pasa de 20 a 24 personas (D23).
- [x] **Las dos hojas de Torneos Municipales 2017 (#119823 y #120202)** — **ACLARADO (04/08/2026), corrigiendo la descripción anterior.** Eran **DOS TORNEOS DISTINTOS**, no dos versiones de la misma inscripción: el dataset del Ayuntamiento demuestra que cada código tiene sus propios partidos, en sedes y distritos distintos y contra rivales distintos, los mismos tres días (23/04, 07/05 y 14/05 de 2017):
  - `#119823` → **Vicálvaro** (CDM Valdebernardo): vs Sáinz de Vicuña B, Amazonia y VBA.
  - `#120202` → **Moratalaz** (pabellones 1 y 2): vs Inmsershore, Mistery Men y Fontarrón.
  - **Para la MATRIZ DE PERSONAS la conclusión anterior sigue siendo válida**: la plantilla de la 120202 es un subconjunto de la de la 119823 (jugaron casi los mismos), así que **no entró nadie nuevo y la matriz de 2016/17 no cambia** (24 personas). Lo que estaba mal era la descripción: no era "la misma competición con una hoja más corta", eran dos torneos con plantilla solapada.
  - **Los 6 partidos SÍ constan** en `data/rivales_jdm.json`, etiquetados con `fase: "torneo"`.
  - Del PDF de la 120202 sigue sin haber copia (sólo una captura), pero ya no hace falta: sus partidos están en el portal.

### Rivales y clasificaciones desde datos abiertos (JDM)

Fuente: dataset **300257** del portal de datos abiertos del Ayuntamiento de Madrid
(licencia CC BY 4.0, republicable citando la fuente). Cubre **10 temporadas**: 2014/15,
2015/16, 2016/17, 2017/18, 2018/19, 2020/21, 2021/22, 2022/23, 2023/24 y 2024/25.

- [x] **Criterio de identificación del club** — RESUELTO (04/08/2026): por **Nº EQUIPO de la hoja de inscripción**, que es el `Codigo_equipo` del dataset. Descarta solo el club rival `MACCABI` de 2014/15 y los homónimos.
- [x] **Partidos de rivales** — HECHO (04/08/2026): `data/rivales_jdm.json` con **328 partidos** de 10 temporadas, informe en `docs/RIVALES_JDM.md`. Fuente independiente, sin cruzar con el histórico propio.
- [x] **2020/21, el tercer equipo** — RESUELTO por ficha: nuestros son #149302 (MdL) y #149303 (MdA); **#149233 no es del club**.
- [x] **Los 3 recuentos que no cuadraban** — **DIAGNOSTICADOS (04/08/2026)**, ver `docs/CONTRASTE_JDM_HISTORICO.md`. No hay error en ninguna de las dos fuentes: recogen cosas distintas. 2014/15 y 2015/16 → el portal **no publica la fase MARCA** (3 y 2 partidos) y añade una **incomparecencia 2-0** que el club no anotó. 2018/19 → el portal incluye 3 partidos de **torneo** que el histórico propio no recoge.
- [x] ~~**Añadir a `rivales_jdm.json` el tercer equipo de 2020/21 (`#149233`).** El bloque de rivales lo descartó por 0 % de coincidencia de marcadores, pero eso sólo probaba que no era el equipo del Excel: **la clasificación interna del Excel lo lista junto a `MDL` y `MDA` en el mismo grupo, así que sí era del club**. Faltan sus 14 partidos.~~ **CANCELADO (25/09/2026):** #149233 **no es del club**, es un rival. Lo resuelve la regla del nombre confirmada por Iván (D26): en 2020/21 ya existe `MDL`, así que el `MACCABI DE LEVANTAR` de ese año es otro equipo. `rivales_jdm.json` ya estaba bien.
- [x] **Vía de cruce descubierta**: el `Nº EQUIPO` de las hojas de inscripción es el _(Auditoría 30/10: hecho, era un hallazgo, no una tarea; queda anotado.)_
  `Codigo_equipo` de este dataset (verificado con #119823 y #120202 de Torneos 2017). Sirve
  para enlazar hojas y partidos sin depender del nombre.

### Siguiente (bloque 2: historia del club)

- [x] **Datos de la Historia integrados, reconciliados y completados** — HECHO (04/08/2026, rama `feat/historia-club-datos`): `data/historia_club.json` (80 personas), `data/personas.json` (registro único de identidades) y `data/fichas_inscripcion.json` (21 hojas oficiales cruzadas).
- [x] **Sección visual "Historia de los Maccabis"** — HECHO (04/08/2026, rama `feat/historia-club-ui`): pestaña "El Club" con rejilla maestra, tira temporal y ficha de persona enlazada con las estadísticas.
- [~] **Arreglar el desbordamiento horizontal en móvil** del dashboard (previo a la Historia: afecta también a las pestañas antiguas). — **Liga resuelto en la web nueva (D91, 07/10/2026):** 0 px a 375 px en todas las páginas de `/liga`; queda Plantilla/Ficha (entrega 2) e Historia (entrega 3). _(Auditoría 30/10: obsoleto, D91–D93: la web antigua solo redirige; Liga, Plantilla e Historia viven en la web nueva.)_
- [x] **Migración de GitHub Pages a la web nueva (pista M, D91–D93):** entrega 1 Liga (hecha, pendiente del OK de Iván en producción) · entrega 2 Plantilla y Ficha (`/plantilla`, `/jugador/<person_id>`, hecha, pendiente de la revisión de Iván) · entrega 3 Historia (`/historia`, hecha, pendiente de la revisión de Iván). **CERRADA (07/10/2026):** Liga, Plantilla/Ficha e Historia migradas; redirecciones activadas y barra retirada en el commit `7a9b041` (reversible con `git revert`); GitHub Pages solo redirige.
- [~] ~~Sección visual "Historia de los Maccabis"~~ — detalle original: _(Auditoría 30/10: obsoleto, detalle original de la Historia, ya migrada (D93).)_
  - Matriz de 80 personas × 14 temporadas (2013→2026), con dorsal y nº de temporadas en activo por persona.
  - Idea: línea temporal del club, quién estuvo cada año, veteranía, "since 2013". Diseño visual y bonito.
  - Nota: el Excel tiene hojas "Equipo", "Copy of Equipo" (ordenada por dorsal) y "Sheet2". Usar la principal.

### Mejoras técnicas (prioridad baja, sin urgencia)


### Después (bloque 3: gestión — requiere login)

- [x] Montar **login real** (Supabase Auth) y estructura de la zona de gestión (solo los 3 gestores). _(Auditoría 30/10: hecho, login único con Google o código y lista blanca (D68).)_
- [x] Diseñar la zona de gestión con pantallas reales (no en abstracto). _(Auditoría 30/10: hecho, zona de Gestión con pantallas reales (D95 y siguientes).)_

### ~~Más adelante (bloque 4: convocatorias — esperar a octubre)~~ → subido a "Ahora", punto 3 (25/09/2026)

- [x] **Convocatorias con doble ficha MdA/MdL** — el mayor dolor. _Ver el flujo semanal y las reglas en "Ahora", punto 3._ _(Auditoría 30/10: hecho, convocatoria v1 en producción (D107–D109).)_
  - Cruzar disponibilidad (de export SportEasy) para decidir quién juega en cada ficha.
  - Generar mensaje de WhatsApp de convocatoria listo para copiar/pegar.
  - Generar recordatorio para quien no ha contestado.
- [~] **Puente con SportEasy**: _(Auditoría 30/10: obsoleto, D62/D64/D136: SportEasy queda como respaldo y la plataforma lo sustituye función a función.)_ _(D153, 31/10/2026: ya no hay respaldo; SportEasy no se usa para nada.)_
  - ~~Generar el Excel del calendario de la temporada en formato importable (evita crear ~20 eventos a mano por equipo).~~ — **OBSOLETO (02/10/2026):** resuelto con la creación en bloque de SportEasy más el agente de navegador (D62).
  - ~~Investigar la sección "Campeonatos" de SportEasy para vincular la liga JDM y traer el calendario hecho.~~ — **OBSOLETO (02/10/2026):** resuelto con la creación en bloque más el agente (D62); la importación automática de calendario no cubre nuestra federación (ver SPORTEASY.md).
  - ~~PRESIONAR por vías de sacar/subir datos de SportEasy más allá del Excel (deseo de Iván). Si no sale nada, Excel plan B.~~ _(Obsoleta por D153 (31/10/2026): SportEasy ya no se usa para nada.)_

### Temporada 26/27 (cuando arranque y se defina)

- [x] **Decidir los candidatos a mismo equipo** — HECHO en parte (25/09/2026): Iván confirmó 7 alias (D27) y descartó SPORTING DE VALLECAS (y variantes) y GSD VALLECAS como VALLEKAS BASKET.
- [x] **Pestaña "Rivales 26/27"** — EN PRODUCCIÓN (25/09/2026): aprobada por Iván con los retoques de D29 y mergeada a `main`. https://eyeshar.github.io/MACCABIS/?p=rivales&g=MdL
- [~] **Regenerar la pestaña de rivales cada temporada cuando salgan los grupos**: actualizar `RIVALES` en `scripts/build_rivales_2026_27.py` (y el nombre de la temporada), descargar el 211549 y el 300257, correr el script de Python y después `npm run build:rivales`. _(Auditoría 30/10: obsoleto, D93: GitHub Pages solo redirige.)_
- [x] Añadir un `favicon.ico` (el único error de consola del sitio es su 404). _(Auditoría 30/10: hecho, la web nueva tiene `icon.png` y `apple-icon.png`; GitHub Pages solo redirige (D93).)_

- [x] **`data/season_2026-27.json` creado vacío con la plantilla** (rama `feat/pipeline-estadisticas`). Se carga partido a partido con `npm run jornada`.
- [x] ~~Preparar calendario 26/27 para SportEasy.~~ — **HECHO (02/10/2026):** 40 partidos cargados en SportEasy con un agente de navegador (D62).
- [x] **Plantilla 26/27 confirmada** (25/09/2026): 24 deportistas, 22 en ambas fichas; 3 personas nuevas creadas. `docs/PLANTILLA_26-27.md`.
- [x] **`consolidar_fichas.js` adaptado a 26/27** (25/09/2026): sólo "Deportista", con grupo (la fecha de alta no se publica); falla si falta un PDF registrado; Torneos 2018 congelada (D41).

### Notas de datos disponibles (ya subidos por Iván en el chat de arranque)

- Hojas de inscripción oficiales MdA y MdL (con DNI, fecha nacimiento, teléfono, email, altas/bajas). DATOS SENSIBLES → zona protegida. Útiles para nombres completos oficiales y altas/bajas.
- `Historia_de_los_Maccabi.xlsx` (histórico del club 2013-2026).
- Estadísticas Carlos 23/24 y 24/25 (MdA .xlsx, MdL .xls).
- `Equipo_MdL_2025-2026_Claude.xlsx` (pendiente de revisar en detalle).

- [x] Tabla de posiciones, niveles A–E y Dobla/No dobla de 2026/27 guardada en `privado/plantilla_2026-27.csv` (con `person_id`) y criterios de reparto en `privado/criterios_convocatoria.md`, fuente de la rutina C. Ignorados por git; no se copian a `data/` ni a docs.
- [x] Limpieza menor hecha: quitados `URL_DASHBOARD`, `URL_ESTADISTICAS` y `estadisticas()` de `plataforma/src/lib`.
- [x] `pruebas:cuadre` compara con la web antigua de GitHub Pages, que ahora redirige: si se vuelve a necesitar, ejecutarlo con las redirecciones desactivadas (copia temporal de `data/redireccion_web.js` con `ESTA_ACTIVA = false`). _(Auditoría 30/10: hecho, `plataforma/pruebas/liga_cuadre.mjs` ya desactiva la redirección por sí sola.)_

## Comprobación del destino antes de conectarse (norma 19, 06/11/2026)
**Hecho en `chore/guardia-y-analitica` (D187, 06/11/2026), mergeada (PR #59, `731cc80`)** (fase 1 de la estructura nueva): un módulo único, `plataforma/scripts/lib/destino.mjs` (`--pila` o `--confirmar <ref>`), en todos los scripts de abajo; la rutina A con el ref escrito; `pila.mjs` comprobado y con `dbUrl`; `db:revertir`; `d111_liga.mjs` en el repositorio; `pruebas:destino` (Actions) y `pruebas:destino-pila`. _Texto del repaso del 06/11, tal cual:_ (repaso del 06/11/2026; ninguno se ha cambiado todavía). Hoy **ningún script del repositorio exige confirmar el servidor por nombre** antes de escribir en el real; todos usan `conectar()` de `plataforma/scripts/db.mjs` con `SUPABASE_DB_URL` de `.env.local` (algunos solo imprimen «Destino: <host>»). Lo más sencillo: la comprobación dentro de `conectar()` (o un `conectarReal({ confirmar })`) y no en cada script.
- [x] **Escriben en el real sin confirmar el servidor:** `db.mjs` (`db:migrar`, `db:semilla`, `db:gestor`, `db:correo`), `cargar_liga.mjs` (`db:liga`, solo imprime «Destino»), `cargar_privado.mjs` (`db:privado`), `cargar_asistencia.mjs` (`db:asistencia`), `cargar_asistencia_eventos.mjs` (`db:asistencia-eventos`), `vincular_asistencia_historica.mjs` (`db:asistencia-vincular`), `cargar_eventos.mjs` (`db:eventos`), `cargar_reserva.mjs` y `programar_tarea_avisos.mjs` (con `--aplicar`).
- [x] **La rutina A automática** (`scripts/rutina_a_publicar.ps1`) llama a `db:liga` y `db:asistencia` sin nadie delante: necesita una confirmación no interactiva (el host esperado escrito en el propio script o en una variable), no una pregunta.
- [x] **Crean y borran cuentas temporales en el real sin confirmar el servidor:** `pruebas/verificar_real.mjs`, `pruebas/verificar_produccion.mjs` (este solo mira la URL de la web) y `pruebas/verificar_chat_preview.mjs`.
- [x] **Vuelta atrás:** los 34 `supabase/migrations/*.revertir.sql` no los aplica ningún script (`db:migrar` los salta a propósito): se aplican a mano, sin comprobación posible dentro del SQL. Propuesta: un `db:revertir <migración> --host <servidor>` con la comprobación. Y llevar al repositorio el script de D111 de la liga (`d111_liga.mjs`: foto, volcado y vuelta atrás, hoy fuera de git) con sus dos salvaguardas.
- [x] **Pruebas con la pila:** `pruebas/pila.mjs` monta su propia conexión a `127.0.0.1` y no lee `.env.local`, así que las suites que la usan (por `arrancar()` o `comun_e2e.preparar()`, también `correo_revertir`) no pueden llegar al real. Pero no lo **comprueban**: añadir en `pila.mjs` un `assert` de que la conexión y la URL de la API son locales, y que la conexión se devuelva en `arrancar()` (su falta causó el incidente).
- Ya cumplen: las suites `-real` (excepción de la norma: solo lectura, en transacciones `read only`), y `backup_public.mjs`, `cuadre_eventos.mjs`, `calibrar_proyeccion.mjs` y `proyeccion/validar.mjs`, que solo leen el real (las dos últimas, en transacción `read only`).

## Liga consolidada con varios grupos y resultados por jornada (D186, 05/11/2026)
- [x] **Selector de varios grupos** (MdA y MdL por defecto, «Otros grupos», cada casilla se aplica al marcarla, `?grupos=`, el antiguo `?grupo=` sigue valiendo), **ranking por grupo** y **pestaña Resultados** (jornada, descanso, huecos y la hoja de cada partido, con sesión). **PR #57 mezclado (`1a6828d`, 06/11/2026).**
- [x] **Jornada de G3–G6 cargada en el real** (06/11/2026, `db:liga` con D111, OK de Iván): los 58 partidos con jornada; G1/G2 idénticos (cifras en ESTADO).
- [x] ~~**Pendiente de Iván — contrastar en el S21**~~ **Contrastado por Claude el 06/11/2026** (app Afición FBM del S21): (1) las dos hojas de G3 J1 (Estrella Negra–SPV, dom 04/10 11:30; Café Hnos. Velasco Settas–Superlosers, dom 04/10 10:15) son de la J1: `comprobado: true`; (2) G5 J2 Trotamundos (local)–Barteam Osborne: incomparecencia de Barteam Osborne (20-0, la regla de las Bases), sáb 17/10 19:00; y G5 J1 Estudiabantes–Llorones Fuera se jugó (sáb 03/10 15:15, resultado oficial en la app) y no tiene hoja. Los dos, en `fuentes_fbm/2026-27/resultados_sin_hoja.csv` (fuera de git) y en la clasificación calculada de G5 (`fix/g5-rutina-s21-y-repaso`; la incomparecencia no va a `temporadas.json`, que es de G1/G2).
- [x] ~~**Pendiente de Iván — puntos de Barteam Osborne (G5)**~~ **Resuelto el 06/11/2026:** la oficial de G5 le da 4 Pts (3 PJ, 1 G, 2 P): la FBM le contó la incomparecencia como derrota normal (1 punto). Anotado en `resultados_sin_hoja.csv` (`pts_no_presentado` = 1); G5 sin «pendiente» y la calculada cuadra con la oficial en PJ, G, P y Pts de los 11 equipos (nota en D74).
- [ ] **Pendiente de Iván — conseguir las Bases JDM 26/27** para confirmar el criterio de las incomparecencias (apartado 2.10.x: si hay aviso previo o no, cuántos puntos y qué sanción). No están en el repositorio ni en docs; hasta entonces, D74: los puntos salen siempre de la clasificación oficial.
_(«Cargar en el real los dos partidos de G5» y «Rutina A, lunes 09/11: primera descarga con `jornadas_hojas.csv`», cerrados el 10/11/2026: ver «Histórico».)_

## Pruebas sin el calendario real (D185, 05/11/2026)
- [x] **Calendario y reloj de prueba fijos** (`test/calendario-prueba`): ninguna prueba lee `data/calendario_…`, sus copias ni la tabla real de eventos; «hoy» fijo en base, web y navegador; casos a propósito (descanso, aplazamiento, hora y pista, local a visitante). PR #56 mezclado (`76e56d1`, 05/11/2026); producción en READY, sin el alias de prueba.
- [ ] Si se añade una suite nueva que necesite una fecha concreta o un cambio de calendario: añadirlo a `fixtures/calendario_prueba.json` (`cambios_prueba`), nunca leer el real ni `new Date()` para «hoy» (usar `fechas_prueba.hoyMadrid()` / `reloj.ahoraPrueba()`).

## Hojas de los grupos ajenos (D183, 04/11/2026)
- [x] ~~**Llevar G3–G6 (DOM MAÑ G3, DOM TAR, SAB TAR G1 y SAB TAR G2) a Supabase y a «Scouting rivales»**~~ **Hecho en `feat/grupos-ajenos` (D184, 05/11/2026):** los mismos datos que G1/G2, solo con sesión; Liga consolidada con selector de grupo (sin «Todos») y Scouting de cualquier equipo de G1–G6.
- [x] **Aplicar `20261105100000_liga_grupos_ajenos` en el real** _(hecho el 05/11/2026 con D111 y cargado con `db:liga`; ver ESTADO)_ (D111: volcado, permisos en solo lectura antes y después, recuento de auth) y cargar con `npm run db:liga`, con el OK de Iván, antes de mergear el PR de D184.
- [x] ~~**Jornada de G3–G6**~~ **Hecho en `feat/liga-varios-grupos` (D186, 05/11/2026):** las 58 hojas, deducidas por el orden de exportación (`data/jornadas_grupos_ajenos_2026-27.json`, sin marcadores); las nuevas, del registro de descargas de la rutina A (`jornadas_hojas.csv`).
- [ ] _(Opcional)_ **Calendario de esos grupos desde el portal de datos abiertos 211549**, para contrastar con el oficial la jornada que se deduce de las cabeceras (D193; las hojas nuevas ya no van `J--`). La rama `feat/calendario-automatico` no está en el remoto; hay que localizarla o repetir el sondeo.
