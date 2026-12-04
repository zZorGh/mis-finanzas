# MiS²oles

App web de finanzas personales **en soles**, pensada para cómo se paga en el Perú: Yape, Plin, efectivo y tarjetas de crédito. Está en **beta cerrada por invitación**.

Antes se llamaba **Cuadra**: es el mismo proyecto. Ver [de Cuadra a MiS²oles](docs/EVOLUCION.md).

- **Conócela:** https://zzorgh.github.io/mis-finanzas/inicio/
- **App:** https://zzorgh.github.io/mis-finanzas/ (necesitas una invitación; anótate en la lista de espera desde la landing)

## Qué hace

**Registrar**
- Un botón «+» con **registro en una pantalla**: monto y concepto primero, y la app propone tipo, grupo y cuenta según tu historial. Si prefieres, hay modo **Manual** (paso a paso) y **Automático** (escribes «almuerzo 25 yape» y confirmas), también **por voz** si el navegador lo permite.
- Entiende montos como `1,200` o `S/ 12.50`, números en palabras, «ayer» y varios gastos en una frase. El botón de moneda rota entre soles y las monedas que dejes activas (dólares y euros).
- **Atajos de un toque** para tus gastos recurrentes y «Por pagar este mes».
- **Importar** movimientos de tu banco (CSV o Excel; el archivo no sale de tu navegador) y **compartir** un mensaje de texto a la app (en Android o escritorio, con la app instalada). Nada se guarda sin que lo confirmes.

**Entender tu dinero**
- **Saldos reales:** cada gasto se descuenta de la cuenta de donde salió, cada ingreso se suma a donde lo recibes, los saldos pasan solos al mes nuevo y «Cuadrar cuentas» los iguala con tu banco.
- **Tarjetas de crédito como deuda**, no como gasto doble: línea, disponible, día de corte y de pago, y cuánto toca pagar.
- **Gastos fijos y cotidianos** en tres grupos (Necesidades, Deseos, Ahorro e inversión), presupuesto 50/30/20, antojos y «¿Valió la pena?».
- **Ahorros** por cuenta (también en otra moneda), con TREA o TEA, metas y fondo de emergencia.
- **Buscador** en todos los meses y años, «Tu semana», avisos, cierre del mes y resumen del año.
- **Reportes** en PDF y Excel con formato de estado de cuenta.

**Cuidar tus datos**
- Cuenta privada, verificación en dos pasos opcional, historial de 30 días para volver atrás y copia completa descargable.
- Funciona sin señal y se sincroniza al volver; si dos equipos chocan, tú eliges y se guarda copia de lo descartado.
- Recordatorios opcionales, sin contenido en la notificación.

Español e inglés, tema claro y oscuro, tres estilos, y se instala en el celular como una app.

## Cómo está hecha
- **Sin framework ni dependencias propias en producción.** La app se publica como un solo `index.html` que **se genera desde las piezas de `src/`** con `node dev/armar.js`, que solo las une (sin compilar ni minificar). No se edita `index.html` a mano. La acompañan `reportes.js` (PDF y Excel en un Web Worker) y `sw.js` (funciona sin conexión). GitHub Pages publica desde `main`.
- **Datos:** Supabase (Postgres, Auth y seguridad por fila: cada cuenta solo ve lo suyo) y una copia local en el navegador. Solo la web oficial usa la base real; cualquier otra copia usa una de pruebas y lo avisa.
- **Librerías por CDN, verificadas con SRI:** Chart.js, supabase-js y, solo cuando hacen falta, ExcelJS y jsPDF.
- **Respaldo** externo, diario y cifrado ([`respaldo/LEEME.md`](respaldo/LEEME.md)).
- **Landing** en `inicio/` y textos legales en `legal.html`.

```
src/            las piezas de la app (se edita aquí)
index.html      la app, generada desde src/
reportes.js     reportes PDF/Excel (Web Worker)
sw.js           service worker
inicio/         landing y sus capturas
legal.html      términos y privacidad
supabase/       SQL de tablas y políticas, y funciones
respaldo/       copia diaria cifrada y su simulacro de restauración
dev/            armado, pruebas, escáner y herramientas
docs/           arquitectura, decisiones y documentos históricos
.githooks/      controles antes de cada commit y subida
.github/        pruebas automáticas y avisos de dependencias
```

## Probar
```bash
cd dev
npm install
npx playwright install chromium
npm run verificar   # lint + pruebas + escáneres (unos 5 a 6 min)
```
Más detalle en [`dev/README.md`](dev/README.md). Las pruebas usan datos de ejemplo o inventados y un Supabase simulado: nada toca la base real. GitHub las repite en cada subida.

## Estadísticas de uso
La app envía estadísticas **anónimas** (qué pantallas se usan, dónde se interrumpe un registro y errores técnicos) con un identificador aleatorio del dispositivo; nunca montos, conceptos, cuentas ni correos. Se pueden apagar en Ajustes → Privacidad, y la política (`legal.html`) lo explica. La tabla es `supabase/eventos.sql`.

## Privacidad y seguridad del repositorio
Este repositorio es público y **no contiene datos personales**: ni movimientos, ni saldos, ni correos de usuarios. Los ganchos de `.githooks/` lo comprueban en cada commit y en cada subida (`dev/regla-de-oro.js`). La clave `sb_publishable_…` que aparece en el código es pública por diseño; la seguridad está en las políticas de la base de datos. Para avisar de una vulnerabilidad, ver [`SECURITY.md`](SECURITY.md).

## Documentación
- [`docs/EVOLUCION.md`](docs/EVOLUCION.md): cómo pasó de Cuadra a MiS²oles.
- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo está armada la app y dónde viven los datos.
- [`docs/DECISIONS.md`](docs/DECISIONS.md): registro de decisiones.
- `CLAUDE.md`: guía de trabajo y reglas; el detalle por función está en `docs/FUNCIONES.md` y los pendientes en `docs/PENDIENTES.md`.
- [`docs/CASE-STUDY.md`](docs/CASE-STUDY.md) · [English](docs/CASE-STUDY.en.md), [`docs/ROADMAP.md`](docs/ROADMAP.md) y [`docs/MASTER.md`](docs/MASTER.md): documentos de la primera etapa, cuando era una plantilla personal sobre Google Sheets. Se conservan como historia.
