# MiS²oles — guía para Claude Code

App web de finanzas personales en soles (Lima, Perú), en plan de monetizarse (freemium). Nombre oficial: **MiS²oles** (desde nov. 2026; «Cuadra» estaba registrada en Indecopi). Antes: «Cuadra», «Plantilla de Finanzas», «Mis finanzas». La clave `cuadra-lang` y el estilo «Cuadre» conservan su nombre a propósito. Dueño: el autor del repo (habla español).
- **Nombre y marca (17 nov. 2026):** el nombre es **MiS²oles** (antes MisSoles); el logo «S/» no cambia. En los nombres grandes (encabezado de la app, pantalla de acceso, landing, página legal, imagen para compartir) el «2» es un `<sup class="sq">` dentro de `<span class="sw">S…</span>` colocado sobre la S, sin ocupar espacio entre letras (el CSS `.sw`/`.sq` está repetido en cada página; si cambias la posición, cámbiala en las cuatro y en `dev/og.html`). En texto corrido y en títulos se usa el carácter «²». Para lectores de pantalla y voz el nombre es «MiSoles» (`aria-label`). El dominio candidato es misoles.pe; verifícalo, y la marca en Indecopi, antes de registrar.

- App: https://zzorgh.github.io/mis-finanzas/ (`index.html`, raíz del repo)
- Landing: `/inicio/` · Legal: `legal.html` (`#privacidad`, `#terminos`)
- Repo: github.com/zZorGh/mis-finanzas, rama `main` = producción (GitHub Pages, sin build)
- Supabase: proyecto `lmjhlghwthydpeismulb`

## Cómo trabajar con el dueño
- Responde en español, breve y cercano; da tu opinión sincera, incluso si no le gusta.
- **Antes de subir algo, enséñale una demo** (captura o servidor local) y **espera su OK explícito**. No hagas push sin él.
- Cambios en la base de datos (Supabase), solo con su aprobación explícita.
- Los textos legales (`legal.html`) ya llevan el nombre del responsable, su correo de contacto y la fecha (10 nov. 2026), por decisión expresa del dueño al abrir la beta. Si cambia el titular (p. ej. una empresa) o la fecha, se actualizan los tres sitios de cada idioma. Esos datos se quitaron a propósito de `~/.cuadra/vigilar.txt` para que el gancho no los bloquee; no los vuelvas a añadir ahí.

## Regla de oro: el repo es público y no lleva datos personales
Nunca subas movimientos, saldos, correos, claves secretas ni el ID de su hoja de Google. La clave `sb_publishable_…` de Supabase sí es pública y va en el código; **jamás** una `service_role`/`sb_secret`. El `.gitignore` ya excluye `*.xlsx`, `*.csv`, `*respaldo*.json`, `d25.json`.

**Se cumple sola** (`dev/regla-de-oro.js`), con los ganchos de `.githooks/`:
- `pre-commit` bloquea claves secretas (`service_role`, `sb_secret`, `SNAP.v`), archivos de datos aunque se fuercen con `git add -f`, y los datos personales de la lista privada `~/.cuadra/vigilar.txt` (nombre, apellido, correos, cifras de su cuenta; uno por línea). **Esa lista nunca va al repo** y el aviso no muestra el dato, solo dónde está.
- `pre-push` repite el control sobre lo que se sube y, si cambia la app (`index.html`, `legal.html`, `sw.js`, `manifest.webmanifest`, `inicio/`), exige el sello de `npm run verificar` para esa versión exacta.
- `.claude/settings.json` impide a Claude saltarse los ganchos (`--no-verify`, `commit -n`, cambiar `core.hooksPath`).
- En un clon nuevo, actívalos una vez: `git config core.hooksPath .githooks`. Auditoría completa del repo: `cd dev && npm run regla`.
- Si un gancho bloquea, se corrige el contenido; **nunca** se salta.

## Arquitectura
**`index.html` (~700 KB) se genera desde `src/`** (25 nov. 2026, punto 5, primera fase): 28 piezas `NNN-nombre.html|css|js` que `node dev/armar.js` une por orden de nombre, sin transformar nada, así el publicado es byte por byte el de siempre y los testers no notan nada. **Edita en `src/` y arma; nunca `index.html` a mano.** Los cortes siguen las secciones; las piezas de JavaScript comparten una sola IIFE, así que no son válidas por separado (el lint y las pruebas siguen mirando `index.html`). Lo protegen el gancho `pre-commit` (`armar.js --indice`, mira lo preparado para el commit), `npm run verificar` (`--comprobar`) y GitHub. JavaScript sin framework, Chart.js 4.4.1 por CDN, sin dependencias en producción.
- **Datos**: `S[año][mes]` (mes 0–11) con secciones `liq` (liquidez), `ing`, `fij`, `hor` (gastos cotidianos; antes «hormiga»), `bbva`/`bcp`/`oh` (tarjetas), `aho` (ahorro), `inv`, `eur`. Cada fila: `{c, m, f, k, src, card, cur, t}`.

## Reglas que no se ven en el código (romperlas ya causó errores)
El detalle de cada función (cómo funciona, decisiones del dueño, prueba) está en **`docs/FUNCIONES.md`**: léelo antes de tocar una función y actualízalo después.
- **Edita en `src/` y arma**; nunca `index.html` a mano. Las piezas JS comparten una sola IIFE: **nunca repitas el nombre de una función** (lint `no-redeclare`; ya rompió Personalizar).
- **Campo o sección nueva** en un mes o en `cfg` → añádelo a `saneMonth`/`saneCfg` o se descarta al cargar. `saneS` corre al arrancar, antes de las constantes de más abajo: no las uses ahí (el `ReferenceError` se traga y deja los datos en blanco).
- **Clave de `cfg` que llega a la pantalla** → se valida en `saneCfg`, se escapa con `esc()` y se añade a `dev/t132.js`.
- **Clave nueva de datos en localStorage** → empieza con `KEY` (así `wipeLocal` la borra). Preferencias del dispositivo sin `KEY`, a propósito.
- **«Hoy» y «mes actual»** salen de `now`/`limaD()` (hora de Lima), nunca de `new Date()`. **Montos escritos** por personas: `parseMonto`, nunca `parseFloat`.
- **Nunca reordenes `m[sección]`**: la posición identifica la fila (el orden por fecha es solo de pantalla, `porFecha`). Las cuentas se nombran `liq:N` por posición: no se borran (`liqQuita`) y todo selector usa `liqVis(r)`.
- **Tarjetas**: todo recorrido usa `CARDS`. **Ahorro**: `ahoTc`, nunca `rateC`, para una fila `aho`. **Grupo de un gasto**: `grupoDe`/`kNom`, nunca muestres `r.k`.
- **Saldos**: una escritura a mano pone `m.lb={x:1}`. `saveAuto()` solo para lo que la app guarda sola, nunca para lo que escribió la persona.
- **Texto visible nuevo** → `I18N_EN` o `I18N_PAT` (las claves repetidas fallan el lint).
- **Tarjeta nueva en el mes** → `data-cid`, `TABMAP` y su ancho/lugar en `DEFW` (el orden del DOM importa). Tarjeta nueva en Ajustes → empieza con su `h3`. Ventana nueva que no use `#sheet` → añádela al freno de atajos.
- **CDN, API o librería nueva** → a la CSP de las tres páginas. **Scripts en línea**: la CSP no permite `unsafe-inline` en scripts; cada `<script>` sin `src` va con su huella `sha256`, que `node dev/armar.js` pone sola en las tres páginas (y el gancho de commit no deja subir una vieja). Nunca `onclick="…"` ni otro manejador escrito en el HTML: se asigna desde JavaScript. **Asset estático cambiado** → sube `CACHE` en `sw.js` (y `REP_JS` si es `reportes.js`). **Cada publicación** → sube `APPV`.
- **Gráficos**: lo que use `Chart` pasa por `mkChart` o comprueba `window.Chart`. **Estilos**: `sk-cuadre`/`sk-escalon` van después del CSS principal; no uses `background:…!important` en un control; lo que borra va en rojo (lista `BORRA`).
- **Privacidad**: las métricas nunca llevan montos, conceptos, cuentas ni correo. Si cambia lo que se hace con audio, push, respaldo o métricas, **actualiza antes la política** (`legal.html`, ES y EN).
- **Probar estados secundarios**: «Editar», diálogos y cada estilo en claro y oscuro; una captura bonita no basta.

## Supabase
Tablas `estado` y `estado_historial` (RLS por usuario), RPC `delete_my_account()` (SECURITY DEFINER a propósito; el aviso del linter es esperado), `eventos` (métricas anónimas: insert anónimo con freno, sin lectura pública; ver «Métricas»), y `lista_espera` (insert anónimo, nadie puede leerla con la clave pública; los correos se ven en el Table Editor). SQL en `supabase/` (`rls-rapido.sql` ya aplicado en nov. 2026: políticas de `estado` con `(select auth.uid())` y solo para `authenticated`; los índices ya cubren todas las consultas de la app, porque todo se busca por `user_id` y fecha). **Permisos mínimos** (aplicados el 18 nov. 2026, `supabase/permisos-minimos.sql`, migración `permisos_minimos`): `anon` solo inserta en `eventos` y `lista_espera`; `authenticated` solo lo que usa la app (`estado` select/insert/update/delete; `estado_historial` select/insert/update). Si una tabla nueva o una operación nueva falla con «permission denied», falta dar el permiso a propósito. El gancho de la regla de oro bloquea cualquier archivo que nombre literalmente el rol de servicio, también en comentarios. «Leaked password protection» requiere plan Pro (ver «Contraseñas filtradas»). **Ajustes de la revisión de seguridad** (12 dic. 2026, `supabase/ajustes-seguridad.sql`, migración `ajustes_seguridad`, aplicado en pruebas y producción): `recordatorio_quitar` exige el segundo paso y `historial_validar` ya no es ejecutable desde fuera (ADR-049).

**Correo de acceso (revisado el 13 dic. 2026):** producción usa el correo integrado de Supabase, que solo entrega a miembros del equipo y con muy pocos envíos por hora, y «Confirm email» está encendido: **antes de invitar testers hay que conectar un SMTP propio** (las claves las escribe el dueño) y añadir ese proveedor a `legal.html`. **No actives el captcha** sin que la app envíe antes su token (`signUp`/`signInWithPassword`): nadie podría entrar.

## Idioma (ES/EN)
El idioma vive en `localStorage['cuadra-lang']` (por defecto `es`). La app traduce el DOM en el cliente: busca `I18N_EN` (mapa exacto), `I18N_PAT` (plantillas con `{}`, `{d}` dígitos, `{m}` dinero) y `trS()`. **Todo texto nuevo visible hay que agregarlo al diccionario**, o en inglés se verá en español. Los datos que escribe el usuario no se traducen. Los reportes PDF/Excel también salen en inglés (ver «Segundo plano»).

## Estilos (Original / Cuadre / Escalón)
Selector en Ajustes → «Estilo de la app»; se guarda en `localStorage['mis-finanzas-prototipo-v1-skin']` (por defecto `cuadre`). Se implementan con `<style id="sk-cuadre">` y `<style id="sk-escalon">` que un script temprano activa o desactiva; «Original» = ambos desactivados. Tema claro/oscuro es aparte (botón «Tema»).
- **Esos dos `<style>` deben ir DESPUÉS del CSS principal.** Antes estaban delante y las reglas de igual especificidad perdían (causó el bug de «Editar cuentas» invisible).
- En Cuadre, el panel «Dónde está tu dinero» es una tira de papel: **blanco cálido `#E9E7E2` en claro y papel oscuro `#202422` en oscuro** (elegido por el dueño el 27 nov. 2026; rechazó un gris verdoso). Sus colores salen de las variables `--hoja*` de `140-piel-cuadre.css` y sus textos/campos van forzados (`!important`) porque el hero original usa letra blanca. Cualquier control nuevo dentro de ese panel debe probarse en los 3 estilos.
- **«La tira»** (12 dic. 2026, ADR-050, solo Cuadre): en celular el total (`.tnum`) y las cuentas (`.liq`) forman una sola tira que sale de una ranura; animaciones en `398-tira.js`. `#hL` siempre lleva el valor final (el contador es una capa aparte) y con «reducir movimiento» no se anima nada; las pruebas corren así, salvo `t171`. Igual con el registro rápido plegado (ADR-051): las pruebas entran con «Ver todo» (`entorno-pruebas.js`), salvo `t172`.
- Identidad: Cuadre = papel cuadriculado, tira de sumadora, Instrument Sans + Geist Mono. Escalón = índigo y ámbar, Familjen Grotesk + Figtree, con barras en escalones (inspiradas en la chakana) para el fondo de emergencia.

## Respaldo externo (23 nov. 2026)
**Estado: ACTIVO desde el 25 nov. 2026** (desde el 9 dic. 2026 tiene tres intentos al día, 03:17, 09:47 y 15:27 de Lima, y cada uno se salta si ya hay un respaldo de las últimas 12 horas, porque GitHub retrasa y a veces se salta las tareas programadas; el primer respaldo salió con 5 cuentas y 31 versiones y el dueño lo abrió con su clave privada). La clave privada está solo en manos del dueño: Claude no debe leerla ni usarla. Si un día falla, GitHub avisa por correo; mira `gh run list --repo zZorGh/mis-finanzas-respaldos`.
Copia diaria cifrada de `estado` y `estado_historial` a un repo **privado** de GitHub (`mis-finanzas-respaldos`, adjuntos de 30 días), porque el plan Free no trae copias. Todo vive en `respaldo/` (`exportar.sh`, `restaurar.sh`, `esquema.sql`, `respaldo.yml` plantilla, `activar.ps1`, `LEEME.md`) y el usuario de solo lectura en `supabase/respaldo.sql` (**aplicado el 23 nov. 2026, migración `respaldo_solo_lectura`; verificado: lee las dos tablas y nada más; la clave del rol y la clave privada del respaldo las maneja el dueño, nunca Claude**). Cifrado con OpenSSL CMS: en el repo privado solo va el certificado público; la clave privada nunca está en ningún repo. No respalda `auth`. **El simulacro de restauración** (`respaldo/simulacro.sh`, datos inventados, Postgres 17 en un servicio de GitHub) corre en cada subida (trabajo `simulacro-respaldo` de `revision.yml`). La política (`legal.html`, ES/EN) ya lo explica: si cambian tablas, plazo o destino, actualizarla antes. Si agregas una tabla con datos de personas, añádela a `exportar.sh`, `restaurar.sh`, `esquema.sql`, `supabase/respaldo.sql` y al simulacro.

## Entornos: producción y pruebas (25 nov. 2026)
**Producción es solo la web oficial** (`zzorgh.github.io`, `misoles.pe`): usa el proyecto `mis-finanzas` (`lmjhlghwthydpeismulb`). **Cualquier otra copia** (tu computadora, previsualizaciones de Cloudflare, otros hosts) usa `misoles-pruebas` (`qfnqqhwfzzmheztcarbo`, Free, sin datos reales) y muestra arriba «PRUEBAS · sin datos reales» (no en navegadores automatizados). La elección está en `ES_PROD` (`index.html`) y repetida en el `fetch` de la lista de espera (`inicio/index.html`); **si cambias de dominio oficial, añádelo en los dos** y las dos bases van en la CSP. Prueba: `dev/t131.js`.
- El esquema de pruebas se creó igual al de producción (tablas, permisos, políticas, disparadores, límites), **sin** `recordatorios` (cron, Vault y función) ni el usuario `respaldo`; las funciones `tipo-cambio` y `recordatorios` no existen allí. Al aplicar SQL: **primero en pruebas, comprobar, y recién en producción** (con aprobación). Para crear una cuenta de prueba, el correo debe estar en `lista_espera` con `aprobado` (igual que en producción).
- Supabase pausa los proyectos Free sin uso por una semana: se reactivan desde el panel.
- En el panel de pruebas falta (del dueño): URL del sitio y redirecciones para los correos de confirmación (Authentication → URL Configuration), p. ej. `http://127.0.0.1:8765`.

## Protecciones de GitHub (25 nov. 2026)
Activos: detección de secretos con bloqueo al subir, Dependabot (alertas y arreglos; `.github/dependabot.yml` **ignora Chart.js** porque las pruebas usan la misma versión que la app, y los saltos mayores de ESLint), CodeQL (configuración por defecto), reporte privado de vulnerabilidades (`SECURITY.md`) y una regla que impide borrar o reescribir `main` (publicar sigue igual). Las alertas de CodeQL en `dev/` son código de pruebas.
- **Datos manipulados:** `dev/t132.js` mete HTML en toda la configuración y los datos y falla si algo se ejecuta (encontró dos casos reales: `cfg.ahoTasa` y el día de `cfg.rec`). **Toda clave nueva de `cfg` que llegue a la pantalla se valida en `saneCfg`, se escapa con `esc()` y se añade a t132.**

## Probar
Ver `dev/README.md`. Resumen: `cd dev && npm install && npx playwright install chromium`, luego `npm test` (regresión, ~5 min en paralelo) y `npm run scan` (contraste/desbordes/errores en todos los estilos). **Corre ambos antes de proponer un push.** Lección aprendida: una captura bonita no basta; los errores reales salieron al abrir estados secundarios (modo «Editar», diálogos) en cada estilo, claro y oscuro.

**Calidad automática (21 nov. 2026):** `npm run lint` (`dev/lint.js`) busca errores reales, también dentro de los HTML, y corre primero en `npm run verificar`. GitHub Actions (`.github/workflows/revision.yml`, acciones fijadas por SHA) repite lint, regla de oro y `npm audit`, y luego corre todas las pruebas y escáneres en Linux en cada subida y en cada PR. **Entorno fijo:** `dev/entorno-pruebas.js` hace que todo navegador de prueba viva el 22 nov. 2026 en Lima, en `es-PE` (una prueba puede fijar otra fecha). Corre una prueba suelta con `node paralelo.js t90`: con `node t90.js` usaría el día real. Todo el texto va con LF (`.gitattributes`, `.editorconfig`).

## Publicar
1. `git pull`; edita en `src/`; `node dev/armar.js`; `cd dev && npm run verificar` (= pruebas + escáneres en paralelo + sello; ~6 min; levanta solo el servidor si falta y **no edites la app mientras corre**). Las pruebas y el escáner salen con error si algo falla (en el escáner, solo los errores de JS: los avisos de contraste tienen falsos positivos conocidos).
2. Muestra captura/demo al dueño y espera su OK.
3. Los ganchos revisan los datos personales solos (arriba).
4. Commit en español, claro; `git push origin main`. Pages tarda 1–2 min; recargar con Ctrl+Shift+R. Después comprueba que la web entregue **cada archivo público con su tamaño** (no basta un «200»): el 13–14 dic. 2026 Pages sirvió 8 archivos vacíos tras repetir un despliegue fallido; se arregló volviendo a publicar (`gh run rerun` del flujo «pages build and deployment»).
5. Si cambias `inicio/` o `legal.html`, revisa también en móvil. Las capturas de celular de la landing (`inicio/img/*.jpg`) y `og.jpg` salen de `cd dev && npm run capturas` (siempre con `demo.json`, nunca con datos reales); regenéralas si el diseño cambia y sube `CACHE` en `sw.js`, porque se sirven «caché primero».
6. La landing es un documento completo: `<!doctype html>`, `<html lang="es-PE">` y `<meta name="viewport">` (sin ellos, en celulares se ve como escritorio en miniatura; `npm run scan` lo detecta emulando un teléfono real). La vista previa al compartir usa `inicio/img/og.jpg` (1200×630, datos de ejemplo); si cambian el titular o el diseño, regenérala. `sitemap.xml` va en la raíz.

## Dominio y Cloudflare (en preparación, 22 nov. 2026)
`dev/cf-build.js` genera `dist/` para Cloudflare Pages (comando `node dev/cf-build.js`, salida `dist`): solo archivos públicos, enlaces a misoles.pe y cabeceras en `_headers`. **No cambia los archivos del repo; GitHub Pages sigue siendo producción** hasta la mudanza. Si agregas un archivo público, añádelo a `PUBLICOS`. Falta: que el registro active misoles.pe, apuntar sus servidores a Cloudflare, conectar Pages, añadir la dirección en Supabase Auth (con aprobación) y avisar a quien use la dirección anterior, porque datos locales, app instalada y push dependen del origen. Prueba: `dev/t126.js`.

## Producto y negocio
- Idea de precio (a validar con la beta): núcleo gratis; reportes, historial y extras de pago; punto de partida S/ 9.90 al mes o S/ 79 al año.
- Siguiente paso de más valor: que 5–10 personas la usen unas semanas y medir si la usarían de verdad, antes de construir cobros.
- Su meta financiera n.º 1 es el fondo de emergencia (la app lo muestra en escalones).

## Pendiente (resumen; detalle en `docs/PENDIENTES.md`)
1. **Del dueño:** reservar el dominio (misoles.pe, verificar), registrar la marca en Indecopi, conectar un SMTP propio (ver «Correo de acceso») y recién entonces invitar a la beta (5–10 personas) con `…/mis-finanzas/#crear`, marcando `aprobado` en `lista_espera`.
2. Ver a 3–5 personas nuevas usarla sin ayuda (anotar un gasto, decir cuánto tienen) y medir con los testers: % que registra ≥3 días por semana, tiempo del primer registro y cuántos pagarían.
3. Modelo de cobro y límites freemium; textos legales con abogado cuando haya ingresos.
4. Probar «Importar» con archivos reales de cada banco; protección nativa de contraseñas filtradas (plan Pro).
5. ~~Sello «Cuadra» cuando las cuentas coinciden~~ hecho (4 dic. 2026, ADR-039).
6. Después de la beta: compilar/minificar (y quitar `unsafe-inline` de los estilos); tabla de movimientos (fase 2, con SQL y aprobación; la unión por id ya funciona en la app, ADR-048); leer correos del banco (escalones en `docs/PENDIENTES.md`, punto 13); unir con CoreFlow (punto 12).

## Decisiones ya tomadas (no reabrir sin motivo)
- «Gasto por día» cuenta solo gastos fijos y cotidianos (dinero líquido); los consumos de tarjeta no entran, a propósito. Si no hay gastos, el mensaje lo explica.
- Las cuentas de ahorro en cero se pueden quitar (`cfg.ahoOcultas`); con saldo distinto de cero no se pueden quitar; el historial se conserva.
- El botón de idioma EN/ES en pantallas de 360 px baja a una segunda fila: aceptado.
- El objetivo del fondo de emergencia lo define el usuario, no la app.
