---
name: revision-completa
description: Revisión completa de MiS²oles (este repo) con las buenas prácticas vigentes (seguridad, base de datos y Supabase, funciones del servidor, frontend, accesibilidad, rendimiento, PWA, privacidad, pruebas, CI y documentación); entrega un informe priorizado y verificado, sin cambiar nada. Úsala siempre que el dueño pida «revisión completa», «auditoría», «revisa todo el proyecto», «¿qué se puede mejorar?», «¿estamos al día con los estándares?» o «¿es seguro?», aunque no nombre la skill. No es para revisar un solo cambio o diff (eso es /code-review).
---

# Revisión completa de MiS²oles

El resultado es un **informe en español que el dueño pueda decidir**, no una lista larga. Esta revisión es **de solo lectura**: no edites la app, no escribas en la base, no despliegues y no subas nada. Los arreglos van después, con su OK, siguiendo CLAUDE.md.

Lee primero `CLAUDE.md`, `docs/PENDIENTES.md` y `docs/DECISIONS.md`. Lo que ya está decidido o anotado como pendiente se menciona como tal; no lo presentes como hallazgo nuevo.

Si pide solo una parte («revisa la seguridad»), haz solo las áreas que correspondan.

## 1. Estándares vigentes, no de memoria

Las recomendaciones envejecen. Antes de opinar sobre una librería, un servicio o un estándar, consulta la fuente actual: Context7 (librerías), `search_docs` de Supabase, o la página oficial (OWASP ASVS y Top 10, WCAG, Core Web Vitals, MDN). Anota en el informe la versión o fecha de lo que comparaste. Si no pudiste consultarlo, dilo.

## 2. Comprobaciones automáticas

Desde `dev/`: `npm run lint`, `npm run regla`, `npm audit`, y `npm run verificar` (en segundo plano y **solo**: no edites la app mientras corre). Con `gh run list` mira las ejecuciones de GitHub y la del respaldo; mira también las alertas de Dependabot y CodeQL.

## Panel de Supabase (no se ve en el código)

Mira en producción, **solo lectura**, con el navegador del panel (la sesión la inicia el dueño): Authentication → Emails → SMTP Settings (¿propio o integrado? el integrado solo entrega al equipo), Sign In / Providers («Confirm email», registro abierto), Rate Limits y Attack Protection (captcha: no recomendar activarlo si la app no envía el token; contraseñas filtradas: plan Pro). Pregunta siempre si **una persona ajena al equipo puede crear su cuenta y entrar** de principio a fin.

## 3. Áreas

Usa las skills disponibles que correspondan a cada área; si una no está, hazla a mano y dilo.

| Área | Qué mirar | Ayuda |
|---|---|---|
| Base de datos | Avisos `get_advisors` (seguridad y rendimiento), RLS en cada tabla, permisos por rol, funciones `SECURITY DEFINER` (`search_path`, `auth.uid()`, a quién se concede), límites y anti-abuso, índices, que el SQL de `supabase/` coincida con lo aplicado | `supabase-postgres-best-practices` |
| Servidor | Código **desplegado** de cada función edge contra el del repo; autenticación, CORS, métodos, límites, secretos, errores que filtren detalles; registros recientes | `query_logs` |
| Acceso y sesión | Registro, recuperación, dos pasos, contraseñas filtradas, borrado de cuenta, dónde vive la sesión | |
| Frontend | CSP y huellas, SRI, cabeceras (`dev/cf-build.js`), XSS con datos manipulados (`dev/t132.js`: ¿cubre las claves nuevas de `cfg`?), importación de archivos, service worker y caché | `security-review` |
| Datos de la persona | Guardado local, sincronización y conflictos, copias, respaldo cifrado y su simulacro, qué se pierde si falla algo | |
| Privacidad y legal | Que `legal.html` (ES y EN) diga lo que la app hace de verdad; métricas sin montos ni datos personales | |
| Accesibilidad | Teclado, foco, contraste, tamaño de toque, nombres accesibles, zoom, en los 3 estilos, claro y oscuro | `design:accessibility-review` |
| Experiencia | Flujos reales con datos de ejemplo en celular y escritorio, incluidos «Editar» y diálogos | `run-misoles`, `design:design-critique` |
| Rendimiento y PWA | Lighthouse (celular), peso, carga inicial, funcionamiento sin conexión, instalación | chrome-devtools |
| Landing y SEO | `inicio/`, metadatos, vista previa al compartir, `sitemap.xml` | `claude-site-audit:site-audit` |
| Código y pruebas | Piezas de `src/` que crecieron demasiado, duplicados, huecos de pruebas, documentación desfasada | `engineering:tech-debt`, `engineering:testing-strategy` |

Para probar la app usa siempre `dev/demo.json` o datos inventados, nunca datos reales. En producción solo consulta; no hagas pruebas de carga ni de ataque contra ella.

## 4. Verifica cada hallazgo antes de escribirlo

Una búsqueda que no encuentra algo no prueba que falte. Ya pasó: se informó que tres librerías no tenían SRI y sí lo tenían, porque se cargaban desde otro archivo (`reportes.js`).

Para cada hallazgo: abre el archivo o la consulta que lo demuestra, busca si se resuelve en otro sitio y anota la evidencia (`archivo:línea`, resultado, medición). Lo que no puedas confirmar va como «sin confirmar».

## 5. Informe

Escríbelo en lenguaje claro y breve. Orden por riesgo para una app de finanzas: primero perder o exponer datos.

```markdown
## Veredicto
Dos o tres frases: cómo está el proyecto y lo más urgente.

## Hay que hacerlo ya / Pronto / Cuando haya tiempo
| # | Qué pasa y a quién afecta | Evidencia | Arreglo | Esfuerzo |

## Lo que está bien
Pocas líneas, para no tocarlo.

## No revisado o sin confirmar
Qué quedó fuera y por qué.

## Fuentes y versiones consultadas
```

Marca aparte lo que **depende del dueño** (plan de pago, dominio, abogado, paneles). Da tu opinión sincera, también sobre qué **no** vale la pena hacer todavía en una beta pequeña.

Termina preguntando por qué arreglos empezar; no empieces ninguno sin respuesta. El repo es público: el informe no se guarda en él si describe fallos aún sin corregir.
