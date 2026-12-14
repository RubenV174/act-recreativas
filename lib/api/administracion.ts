import { ApiError } from "@/lib/api/errores";
import {
  AcuseAdministracion,
  ErrorAdministracion,
  ErrorValidacionAdministracion,
  type PremioAdministracion,
} from "@/lib/schemas";

export type ResultadoAdministracion = {
  acuse: AcuseAdministracion;
  status: 200 | 201;
};

const TIMEOUT_MS = 8_000;
const RUTA_API_ADMINISTRACION = "/api/cuentas/abonos";

const acuseSimulado = (
  premio: PremioAdministracion,
  nombreActividad: string
): AcuseAdministracion =>
  AcuseAdministracion.parse({
    id_movimiento: Number(premio.folio_origen.slice(-3)) || 1,
    id_cuenta: 1,
    area_origen: "GAR",
    folio_origen: premio.folio_origen,
    tipo: "ABONO",
    concepto: `Premio: ${nombreActividad}`,
    importe: premio.importe,
    fecha_hora: premio.fecha_hora,
  });

/**
 * Envía el premio del primer lugar a la API de Administración.
 *
 * - `ADMINISTRACION_MODO=simulado` (o sin URL) genera el acuse localmente.
 * - En modo real envía el premio a Administración con autenticación Basic.
 *   Los nombres canónicos son `ADMINISTRACION_*`; se mantiene el fallback
 *   temporal `ADMIN_API_*`.
 * - Cualquier falla se convierte en ApiError para que el route handler la
 *   traduzca a 502/503 y el envío quede registrado como error.
 */
export async function enviarPremioExterno(
  premio: PremioAdministracion,
  nombreActividad: string
): Promise<ResultadoAdministracion> {
  const modo = process.env.ADMINISTRACION_MODO ?? "simulado";
  const urlBase =
    process.env.ADMINISTRACION_API_URL ?? process.env.ADMIN_API_URL;
  const usuario =
    process.env.ADMINISTRACION_API_USER ?? process.env.ADMIN_API_USER;
  const contrasena =
    process.env.ADMINISTRACION_API_PASS ?? process.env.ADMIN_API_PASS;

  if (modo === "simulado" || !urlBase) {
    if (modo !== "simulado") {
      throw new ApiError(
        503,
        "Falta configurar ADMINISTRACION_API_URL para el modo real.",
        "ADMINISTRACION_NO_CONFIGURADA"
      );
    }
    return { acuse: acuseSimulado(premio, nombreActividad), status: 201 };
  }

  if (!usuario || !contrasena) {
    throw new ApiError(
      503,
      "Faltan configurar ADMINISTRACION_API_USER y ADMINISTRACION_API_PASS para el modo real.",
      "ADMINISTRACION_NO_CONFIGURADA"
    );
  }

  let url: URL;
  try {
    url = new URL(RUTA_API_ADMINISTRACION, urlBase);
  } catch {
    throw new ApiError(
      503,
      "ADMINISTRACION_API_URL debe ser una URL base válida.",
      "ADMINISTRACION_NO_CONFIGURADA"
    );
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Basic ${Buffer.from(`${usuario}:${contrasena}`).toString("base64")}`,
      },
      body: JSON.stringify(premio),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    const tiempoAgotado =
      error instanceof Error && error.name === "TimeoutError";
    throw new ApiError(
      tiempoAgotado ? 504 : 502,
      tiempoAgotado
        ? "Administración no respondió a tiempo."
        : "No fue posible contactar a Administración.",
      "ADMINISTRACION_NO_DISPONIBLE"
    );
  }

  const cuerpo = await respuesta.json().catch(() => null);

  if (respuesta.status === 200 || respuesta.status === 201) {
    const acuse = AcuseAdministracion.safeParse(cuerpo);
    if (!acuse.success) {
      throw new ApiError(
        502,
        "Administración devolvió un acuse que no cumple el contrato.",
        "ACUSE_INVALIDO"
      );
    }
    return { acuse: acuse.data, status: respuesta.status };
  }

  if (respuesta.status === 422) {
    const validacion = ErrorValidacionAdministracion.safeParse(cuerpo);
    throw new ApiError(
      422,
      validacion.success
        ? "Administración rechazó el premio por datos inválidos."
        : "Administración rechazó el premio por datos inválidos.",
      "ADMINISTRACION_VALIDACION",
      validacion.success ? { detalles: validacion.data.detail } : undefined
    );
  }

  const error = ErrorAdministracion.safeParse(cuerpo);
  const detalle = error.success
    ? error.data.detail
    : "Administración rechazó el envío.";
  throw new ApiError(
    respuesta.status === 409 ? 409 : respuesta.status === 503 ? 503 : 502,
    detalle,
    respuesta.status === 409 ? "ADMINISTRACION_CONFLICTO" : undefined
  );
}
