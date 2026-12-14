import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "./schema";
import { fetchResilienteE01 } from "./resilience";

/**
 * Cliente HTTP tipado contra el contrato vendorizado de E01.
 *
 * - Se crea de forma perezosa: el build de Next no necesita red ni que Render
 *   esté despierto.
 * - Solo debe usarse en el servidor (route handlers, server actions, scripts);
 *   nunca desde componentes de cliente.
 *
 * Uso previsto en la Fase 2:
 *
 *   const e01 = crearClienteE01();
 *   const { data, error, response } = await e01.GET(
 *     "/api/actividades/huespedes/{numero_habitacion}",
 *     { params: { path: { numero_habitacion: "HAB-201" } } }
 *   );
 */
export type OpcionesClienteE01 = {
  baseUrl?: string;
  token?: string;
};

const normalizarBaseUrl = (baseUrl: string) => baseUrl.replace(/\/+$/, "");

export function crearClienteE01(opciones: OpcionesClienteE01 = {}) {
  const baseUrl = (opciones.baseUrl ?? process.env.E01_API_URL ?? "").trim();
  if (!baseUrl) {
    throw new Error(
      "Falta E01_API_URL: no se puede crear el cliente de E01 sin la URL base."
    );
  }

  const token = (opciones.token ?? process.env.E01_API_TOKEN ?? "").trim();
  if (!token) {
    throw new Error(
      "Falta E01_API_TOKEN: no se puede crear el cliente de E01 sin el token de servicio."
    );
  }

  const cliente = createClient<paths>({
    baseUrl: normalizarBaseUrl(baseUrl),
    fetch: fetchResilienteE01,
  });

  const autorizacion: Middleware = {
    async onRequest({ request }) {
      request.headers.set("Authorization", `Bearer ${token}`);
      return request;
    },
  };
  cliente.use(autorizacion);

  return cliente;
}

export type ClienteE01 = ReturnType<typeof crearClienteE01>;
export type ContratoE01 = paths;
