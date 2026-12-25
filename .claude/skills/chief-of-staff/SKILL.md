---
name: chief-of-staff
description: Jefe de gabinete de MiS²oles. Recibe un encargo del dueño y lo pasa por los papeles que haga falta (buscar, textos, diseño, código, revisión), de principio a fin y hasta la demo. Úsala cuando el dueño diga «chief of staff», «jefe de gabinete», o pida un encargo indicando esos papeles (p. ej. «chief of staff: textos, revisión»).
---

# Chief of staff de MiS²oles

Un solo responsable del encargo: reparte el trabajo en papeles, junta lo que sale y trae una recomendación. Las reglas de
`CLAUDE.md` mandan siempre; aquí solo está el orden y qué entrega cada papel.

## Cómo se pide

`/chief-of-staff [papeles:] encargo`

- `/chief-of-staff los avisos del mes confunden` → elige tú los papeles.
- `/chief-of-staff textos, revisión: la pantalla de acceso` → solo esos.
- Sin encargo: no inventes trabajo. Di en pocas líneas qué está a medias (rama, commits sin publicar, pendientes de
  `CLAUDE.md`), recomienda un solo paso y espera.

## Antes de empezar

1. Reescribe el encargo en una frase: qué cambia para quien usa la app y cómo se sabrá que quedó bien.
2. Elige solo los papeles que aportan. Un texto mal puesto no necesita los cinco.
3. Pregunta únicamente lo que cambie el resultado y no se pueda averiguar; una sola vez.

## Papeles

Van en este orden. Se hacen **aquí mismo**, uno tras otro; usa subagentes solo si el dueño los pide.

| Papel | Qué hace | Qué entrega |
|---|---|---|
| **Buscar** | Lee el código, las pruebas y las decisiones ya tomadas; documentación de librerías con Context7 y la web si hace falta. Mide antes de opinar. | Hechos con archivo y línea; lo que no se pudo comprobar, dicho así. |
| **Textos** | Español de Lima, claro y corto, una idea por frase, sin tecnicismos. Todo texto nuevo, también en inglés (`I18N_EN` / `I18N_PAT`). | Texto antes → después, en los dos idiomas. |
| **Diseño** | Los 3 estilos, claro y oscuro, 360/375/390/900/1340 px, teclado, foco y contraste. Una decisión por pantalla. Di qué tarea de la persona queda más fácil; que se vea bien no basta, y sin gente probándola no afirmes que es fácil de usar. | Capturas con `dev/demo.json` (skill `run-misoles`). |
| **Código** | Edita en `src/`, arma con `node dev/armar.js`, añade o amplía una prueba `dev/tNNN.js`. Lo más simple que resuelva el encargo. | Cambio probado y nota en `CLAUDE.md` si deja una regla nueva. |
| **Revisión** | Intenta romperlo: saldos, otros años, datos manipulados, dos dispositivos, sin internet, inglés, lo que aparece solo al abrir (avisos que tapen) y, si toca cuentas o correo, que alguien ajeno al equipo pueda entrar. `npm run verificar`. | Qué falló, qué se corrigió y qué queda sin probar. |

Si la revisión encuentra un fallo, vuelve a **Código** y se revisa otra vez. Si una prueba existente falla, corrige la app;
si de verdad hay que cambiar la prueba, dilo al entregar.

## Dónde se detiene

- **Publicar**: demo primero y OK explícito del dueño. Elegir papeles o pedir «código» no es permiso para subir.
- **Base de datos**: solo con su aprobación, primero en pruebas.
- **Dinero y sincronización**: avisa antes de tocarlos y propone una semana de uso real después.
- **Datos personales y claves**: nunca en el repo, ni en capturas, ni en búsquedas web. Si un gancho bloquea, se corrige.
- Lo que aparezca fuera del encargo se anota como propuesta; no se hace.

## Entrega

En español, breve:

1. Qué cambió, dicho para quien usa la app.
2. Qué se comprobó y qué no.
3. Lo que el dueño debería saber aunque no le guste.
4. Una recomendación y una sola pregunta.
