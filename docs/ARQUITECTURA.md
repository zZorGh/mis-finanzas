# Arquitectura

## Del código a lo publicado

El código vive en `src/`. `node dev/armar.js` une las piezas por orden de nombre, sin transformar nada, y produce `index.html`, que es lo que GitHub Pages publica desde `main`. El gancho de commit y las pruebas automáticas rechazan un `index.html` que no coincida con `src/`.

## Entornos de datos

Lo que hoy se publica es la web, que usa Supabase (login + base de datos con seguridad por usuario). El diagrama y los pasos siguientes incluyen dos entornos de la primera etapa que el código todavía reconoce: la versión de Apps Script se retiró del repositorio el 4 nov. 2026 y no se publica.

En la web hay además dos bases separadas: **solo la web oficial usa la de producción**; cualquier otra copia (en tu computadora o en una previsualización) usa una de pruebas sin datos reales y muestra un aviso.

```mermaid
flowchart TD
  REPO["GitHub — index.html<br/>(una sola base de código)"]
  REPO -->|GitHub Pages| WEB["Web pública<br/>zzorgh.github.io/mis-finanzas"]
  REPO -. misma página .-> ART["Artifact en claude.ai"]
  REPO -. misma página .-> GAS["App Web de Google<br/>(Apps Script)"]

  WEB -->|login + datos| SB[("Supabase<br/>Postgres · Auth · RLS")]
  ART -->|datos| GS[("Google Sheet")]
  GAS -->|datos| GS

  USER(("Tú")) --> WEB
  USER --> ART
  USER --> GAS
```

## Cómo decide la app su backend

Al cargar, la página detecta su entorno y elige la capa de datos:

1. **Apps Script** (`google.script.run` existe) → lee/escribe tu Google Sheet.
2. **claude.ai** (`window.claude` existe) → usa el conector de Google Sheets.
3. **Web pública** (ninguno de los anteriores, Supabase disponible) → login + Supabase.
4. **Sin nada de lo anterior** → solo el navegador (localStorage) + respaldo.

Toda la lógica de sincronización pasa por una interfaz común (`backend.read` /
`backend.write` / `backend.stamp`), así que agregar un entorno no toca las funciones
del producto.

## Datos

- **Web/Supabase:** tabla `estado` (un registro por usuario) con `registro`, `config`
  y `layout` en JSON. Row-Level Security: cada cuenta solo ve lo suyo.
- **Google Sheet:** pestañas `Registro` (un movimiento por fila) y `Config`.
- **Respaldo:** exportación/restauración en JSON, común a todos los entornos.

## Piezas de la web pública (nov. 2026)

- `index.html`: la app completa.
- `reportes.js`: arma los reportes PDF y Excel en un Web Worker, para no congelar la pantalla.
- `sw.js`: service worker; páginas «red primero», recursos estáticos «caché primero».
- **Supabase:** tablas `estado` y `estado_historial` (copia diaria, 30 días) con seguridad por fila, `lista_espera` (beta por invitación: solo correos aprobados pueden crear cuenta) y límites de tamaño. El SQL está en `supabase/`.
- **Sincronización:** copia local en el navegador, subida con espera corta, reintentos con espera creciente y tiempo límite; los datos que llegan (nube, respaldo o almacenamiento local) se normalizan antes de usarse.

## Fuera del navegador

- **Recordatorios (opcionales):** una tarea programada llama cada hora a la función `supabase/functions/recordatorios`; la notificación viaja sin contenido.
- **Respaldo:** copia diaria cifrada hacia un repositorio privado ([respaldo/LEEME.md](../respaldo/LEEME.md)).
- **Revisiones:** en cada subida GitHub corre lint, control de datos personales, auditoría de dependencias, pruebas, escáneres y un simulacro de restauración; además, detección de secretos y CodeQL.
