<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Actividades recreativas — Guía para agentes

Aplicación web (demo funcional) para gestionar las actividades recreativas del **Hotel Sierra Madre**. Cubre el flujo completo: planificar actividades, ofrecerlas a los huéspedes, preparar la lista en formato **FR01-01**, tomar asistencia/formar equipos y registrar y enviar ganadores. Toda la interfaz está en **español**.

## Stack

- Next.js **16.4.6** (App Router) + React **19.3** + TypeScript en modo `strict`
- Zod **4** para contratos y validación
- Tailwind CSS 4 instalado con `@tailwindcss/turbopack`; la UI usa CSS propio y tokens definidos en `app/globals.css`
- pnpm **12.25.1** (`packageManager`): usa pnpm, no npm ni yarn
- ESLint 9 (`eslint-config-next`) y Prettier 3

## Comandos

```bash
pnpm dev        # servidor de desarrollo
pnpm build      # build de producción
pnpm start      # servir el build
pnpm lint       # ESLint
pnpm typecheck  # tsc --noEmit
pnpm format     # Prettier sobre todo el repo
pnpm openapi:generate  # regenera el cliente TS desde contracts/openapi.json
pnpm openapi:check     # verifica que el cliente generado esté actualizado
pnpm contract:check    # compara la copia local con /openapi.json de E01
pnpm db:generate       # genera una migración Drizzle desde lib/db/schema.ts
pnpm db:migrate        # aplica migraciones con DATABASE_URL_UNPOOLED
```

Antes de dar por terminado un cambio ejecuta al menos `pnpm typecheck` y `pnpm lint`.

## Estructura

- `app/layout.tsx` — layout raíz: fuentes Geist, `StoreProvider` y `Shell`.
- `app/page.tsx` — redirige a `/planificacion`.
- `app/planificacion/page.tsx` — SCA-1/SCA-2: crear, filtrar y listar actividades.
- `app/ofrecer/page.tsx` — SRS-2 a SRS-6: ofrecer actividades y registrar huéspedes.
- `app/lista/page.tsx` — SRA-1: generar la lista de participantes (FR01-01).
- `app/tomar/page.tsx` — SRA-2: tomar asistencia y formar equipos.
- `app/ganadores/page.tsx` — SRA-4/SRA-5: registrar resultados y enviarlos a Administración.
- `components/Shell.tsx` — navegación lateral, encabezado, tema claro/oscuro y toast global.
- `components/Fr01.tsx` — formato FR01-01, en modo consulta o captura (`take`).
- `components/ui.tsx` — primitivas compartidas: `Icon`, `Badge`, `Alert`, `PageHead`, `Dialog`, `ActSelect`.
- `lib/store.tsx` — estado global en memoria (React Context) y datos de demo.
- `lib/schemas.ts` — esquemas Zod y tipos inferidos; **fuente de verdad** de los contratos.

### Contrato con E01

- `contracts/openapi.json` — copia vendorizada del contrato de E01 (no editar a mano).
- `lib/api/e01/schema.ts` — tipos generados con `openapi-typescript` (no editar a mano).
- `lib/api/e01/client.ts` — cliente tipado `openapi-fetch`; solo se usa en el servidor.
- `contracts/README.md` — flujo de actualización, drift y comandos.

El build de la web usa solo la copia local; no descarga el contrato en build time.

El alias `@/*` apunta a la raíz del repositorio (`tsconfig.json`).

## Modelo de dominio

- `Actividad`: `id` (`ACT-###`), `nombre`, `tipo` (`Torneo` | `Recreativa`), `fecha` (`AAAA-MM-DD`), `horaInicio`/`horaFin` (`HH:MM`), `lugar`, `cupoMaximo`, `recursos`, `estado` (`Programada` | `Finalizada`), `listaGenerada`, `participantes`, `observaciones`, `resultados`, `enviado`.
- `Participante`: `idHabitacion` (`HAB-###`), `nombre`, `equipo` (`N/A` | `1`–`4`), `asistencia`, `posicion`.
- Estancias: datos propiedad de **E01** (`HuespedAPI`); la web no tiene tabla ni FKs de huéspedes. `participantes` y `envios_administracion` guardan snapshots validados al escribir.
- En Zod la asistencia usa `Pendiente` | `Asistió` | `No asistió`; el store la guarda como `boolean | null`. Convierte con `asistenciaDesdeBool` / `asistenciaABool`.
- Los códigos de requisito (`SCA-*`, `SRS-*`, `SRA-*`, `FR01-01`, `R01`, `R02`, `YA_REGISTRADO`) vienen de la especificación del sistema: consérvalos en nombres, comentarios, textos y mensajes.

## Convenciones

- Escribe UI, mensajes de error, comentarios y nombres de dominio en **español**; no traduzcas términos del negocio ni cambies los códigos de requisito.
- Los contratos viven en `lib/schemas.ts`. Valida con Zod antes de mutar el estado y exporta los tipos inferidos; no dupliques tipos a mano.
- Páginas y componentes interactivos llevan `"use client"`. No hay backend ni API routes: el estado vive en `lib/store.tsx` y se pierde al recargar.
- Mutar el estado solo a través de las acciones de `useStore`: `add`, `update`, `marcarAsistencia`, `toast`.
- Prettier: comillas dobles, punto y coma, 2 espacios, ancho 80 y `trailingComma: "es5"`. No reformatees archivos ajenos al cambio.
- Sigue el estilo existente: componentes en PascalCase, helpers en camelCase, CSS con clases cortas y tokens de `globals.css`.
- No agregues dependencias sin necesidad; el proyecto es deliberadamente pequeño.
- `next dev` reescribe el bloque `nextjs-agent-rules` de este archivo. No lo borres: si lo eliminas, reaparecerá como cambio sin commitear.

## Limitaciones conocidas (demo)

- Las estancias de huéspedes son propiedad de **E01** y viven en la base `act_rec_huespedes`; la web usa `act_recreativas`. Se consultan por HTTP desde el BFF (`app/api/v1/huespedes/*` → `lib/db/consultas.ts`). La web no tiene tabla ni FKs de huéspedes; `participantes` y `envios_administracion` guardan el snapshot validado al escribir.
- En Neon, `DATABASE_URL` es la cadena *pooled* para la app y `DATABASE_URL_UNPOOLED` la directa para `pnpm db:migrate`; no ejecutes migraciones por la conexión pooled.
- E01 está en Render free y puede tardar en despertar; la resiliencia (timeout, reintentos, degradación) llega en la Fase 5. Si E01 no responde, el BFF devuelve 503 con un mensaje controlado.
- La fecha del sistema es simulable desde el selector del encabezado (`components/FechaSistema.tsx`). Se guarda en `localStorage` y viaja a la API en el encabezado `X-Fecha-Sistema`; sin encabezado (curl, smoke tests) se usa la fecha real.
- Cupos, listas de espera y rechazos (`R01`, `R02`, `YA_REGISTRADO`) están modelados en Zod, pero el flujo actual es una simulación local.
- SRA-5 arma y valida el contrato de Administración (`PremioAdministracion`) y valida el acuse (`AcuseAdministracion`). En modo real usa `ADMINISTRACION_API_URL` y autenticación Basic con `ADMINISTRACION_API_USER` y `ADMINISTRACION_API_PASS`; solo se envía el premio del 1.º lugar.
- No hay tests configurados: verifica con `pnpm typecheck`, `pnpm lint` y una prueba manual del recorrido en el navegador.
- `next.config.ts` habilita `cacheComponents` y `partialPrefetching` (Next 16). Consulta `node_modules/next/dist/docs/` antes de cambiar APIs o convenciones de Next.

## Al cambiar funcionalidad

1. Revisa el esquema y los códigos de requisito relacionados en `lib/schemas.ts`.
2. Mantén coherente el flujo entre páginas: `/planificacion` → `/ofrecer` → `/lista` → `/tomar` → `/ganadores`.
3. Actualiza el estado solo mediante las acciones de `useStore` y valida la entrada con Zod.
4. Verifica tipos, lint y el recorrido completo en el navegador antes de cerrar el cambio.
