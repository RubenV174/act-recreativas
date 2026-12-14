# Contrato OpenAPI de E01

El servicio de huéspedes (`E01-ActRecreativas`, FastAPI en Render) es la **fuente
de verdad** de su contrato. La web mantiene una **copia vendorizada** para que el
build no dependa de la red ni de que Render esté despierto.

## Archivos

| Archivo                         | Rol                                                                 |
| ------------------------------- | ------------------------------------------------------------------- |
| `contracts/openapi.json`        | Copia pineada del contrato completo de E01. **No se edita a mano.** |
| `lib/api/e01/schema.ts`         | Tipos generados por `openapi-typescript`. **No se edita a mano.**   |
| `lib/api/e01/client.ts`         | Cliente tipado (`openapi-fetch`) que usa la copia local.            |
| `scripts/sync-e01-contract.mjs` | Descarga `/openapi.json`, compara y actualiza la copia local.       |

## Regla de frontera

- El contrato se **cambia en E01** (endpoint, esquema Pydantic, respuesta).
- La web **nunca** edita `contracts/openapi.json` ni `schema.ts` manualmente.
- La web consume E01 **solo por HTTP**, usando el cliente generado.
- El build de la web solo lee `contracts/openapi.json`; no llama a E01.

## Flujo de actualización

1. **E01 cambia el contrato** y lo publica en `/openapi.json` (FastAPI lo expone
   automáticamente).
2. **Job de drift** (`.github/workflows/e01-drift.yml`, semanal o manual):
   - descarga `<E01_API_URL>/openapi.json`;
   - actualiza `contracts/openapi.json` si hay diferencias semánticas;
   - regenera `lib/api/e01/schema.ts`;
   - abre o actualiza el PR `chore/e01-contract-drift`.
3. **Revisión del PR**:
   - revisar cambios de contrato y su impacto en `lib/api/e01/client.ts` o en el
     BFF de la web;
   - ejecutar `pnpm openapi:check`, `pnpm typecheck` y `pnpm lint`;
   - fusionar.
4. **Actualización manual** (si no se quiere esperar al job):

   ```bash
   E01_API_URL=https://<servicio-e01> pnpm contract:sync
   pnpm openapi:generate
   pnpm openapi:check
   ```

## Comandos

```bash
pnpm openapi:generate   # regenera lib/api/e01/schema.ts desde la copia local
pnpm openapi:check      # falla si el cliente generado no coincide con el contrato
pnpm contract:sync      # descarga E01 y actualiza contracts/openapi.json
pnpm contract:check     # solo compara; falla si hay drift
```

## CI y secretos

- `.github/workflows/contract.yml`: en cada push/PR regenera el cliente y falla si
  `lib/api/e01/schema.ts` quedó desactualizado; además ejecuta typecheck y lint.
- `.github/workflows/e01-drift.yml`: job programado. Requiere configurar en el
  repositorio de la web:
  - `E01_API_URL` como **secret** o **variable** (URL base del servicio E01);
  - opcionalmente `E01_API_TOKEN` como **secret** (el contrato es público, pero
    se envía si está definido).
- `GITHUB_TOKEN` con permisos `contents: write` y `pull-requests: write` lo
  proporciona el propio workflow.
- Los eventos creados con `GITHUB_TOKEN` no disparan otros workflows. Si el PR
  de drift no ejecuta el CI del contrato, haz un push manual o lanza
  `Contrato E01` desde la pestaña Actions.

## Criterio de aceptación

- `pnpm build` no requiere red ni E01 disponible.
- Un cambio en `/openapi.json` de E01 genera un PR de drift en la web.
- `pnpm openapi:check` y `pnpm typecheck` pasan con el cliente generado.
