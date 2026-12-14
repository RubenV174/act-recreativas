This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Contrato con E01

La web consume el servicio de huéspedes **E01** (`E01-ActRecreativas`, FastAPI en
Render) por HTTP. El contrato está **vendorizado** en `contracts/openapi.json` y
el cliente tipado se genera desde esa copia; el build no depende de la red.

- Guía del proceso: [`contracts/README.md`](contracts/README.md)
- Regenerar tipos: `pnpm openapi:generate`
- Comprobar drift local: `pnpm contract:check` (con `E01_API_URL` definida)

La web no llama a E01 desde el navegador: `app/api/v1/huespedes/*` actúa como
BFF y usa el cliente tipado en el servidor, de modo que `E01_API_TOKEN` nunca
llega al cliente. Para desarrollo local, E01 debe estar disponible en
`E01_API_URL` (por ejemplo `http://127.0.0.1:8000`) y compartir el mismo
`E01_API_TOKEN` que la web.

## Base de datos

Cada servicio tiene su propia base en Neon:

| Base | Dueño | Contenido |
|---|---|---|
| `act_recreativas` | web | actividades, participantes, listas, resultados y envíos |
| `act_rec_huespedes` | E01 | `huesped_estancia` |

- `DATABASE_URL`: conexión **pooled** (`-pooler`) para la aplicación en Vercel.
- `DATABASE_URL_UNPOOLED`: conexión directa para migraciones (`pnpm db:migrate`).
- `pnpm db:generate` genera migraciones desde `lib/db/schema.ts`.

La web no tiene tabla ni FKs de huéspedes. El registro valida la estancia contra
E01 por HTTP y guarda un snapshot en `participantes`.

## Operación SOA (Fase 5)

- `E01_API_TIMEOUT_MS`: timeout por intento (25 segundos por defecto).
- `E01_API_RETRIES`: reintentos adicionales para solicitudes GET (2 por defecto).
- `E01_CIRCUIT_BREAKER_THRESHOLD`: fallos consecutivos antes de abrir el circuito.
- `E01_CIRCUIT_BREAKER_COOLDOWN_MS`: tiempo de enfriamiento del circuito.
- `X-Request-Id`: se propaga entre la API web y E01 y se devuelve en las respuestas.

Si E01 no responde, el BFF devuelve `503` con `codigo: E01_NO_DISPONIBLE`.

La autenticación de usuario puede habilitarse con `WEB_API_AUTH_ENABLED=true`.
El login se realiza mediante `POST /api/v1/auth/login` con `usuario` y
`password`; las solicitudes posteriores usan `Authorization: Bearer <token>`.
Las variables requeridas son `WEB_API_AUTH_TOKEN`, `WEB_API_AUTH_ROLE`,
`WEB_API_LOGIN_USER` y `WEB_API_LOGIN_PASSWORD`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
