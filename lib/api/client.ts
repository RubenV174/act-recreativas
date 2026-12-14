import type {
  ActividadAPI,
  ActividadCrearAPI,
  AsistenciaAPI,
  HuespedAPI,
  ListaAPI,
  ParticipanteAPI,
  ResultadoAPI,
  AcuseAdministracion,
} from "@/lib/schemas";

const BASE = "/api/v1";

export class ErrorApi extends Error {
  readonly status: number;
  readonly codigo?: string;
  readonly detalle?: unknown;

  constructor(
    status: number,
    mensaje: string,
    codigo?: string,
    detalle?: unknown
  ) {
    super(mensaje);
    this.name = "ErrorApi";
    this.status = status;
    this.codigo = codigo;
    this.detalle = detalle;
  }
}

const mensajeDeError = (cuerpo: unknown, status: number): string => {
  if (typeof cuerpo === "object" && cuerpo !== null && "detail" in cuerpo) {
    const detalle = (cuerpo as { detail: unknown }).detail;
    if (typeof detalle === "string") return detalle;
    if (Array.isArray(detalle)) {
      return detalle
        .map((item) =>
          typeof item === "object" && item !== null && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : String(item)
        )
        .join("; ");
    }
  }
  return `Error ${status} del servicio.`;
};

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  const respuesta = await fetch(`${BASE}${ruta}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (respuesta.status === 204) return undefined as T;

  const cuerpo = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const codigo =
      typeof cuerpo === "object" && cuerpo !== null && "codigo" in cuerpo
        ? String((cuerpo as { codigo: unknown }).codigo)
        : undefined;
    throw new ErrorApi(
      respuesta.status,
      mensajeDeError(cuerpo, respuesta.status),
      codigo,
      cuerpo
    );
  }

  return cuerpo as T;
}

export type RespuestaRegistroAPI = {
  resultado: "confirmada";
  participante: ParticipanteAPI;
};

export const api = {
  salud: () =>
    pedir<{ status: string; base_datos: string; hora: string }>("/../health"),
  actividades: {
    listar: async (): Promise<ActividadAPI[]> =>
      (await pedir<{ actividades: ActividadAPI[] }>("/actividades"))
        .actividades,
    obtener: async (id: string): Promise<ActividadAPI> =>
      (await pedir<{ actividad: ActividadAPI }>(`/actividades/${id}`))
        .actividad,
    crear: async (
      datos: ActividadCrearAPI,
      fechaSistema: string
    ): Promise<ActividadAPI> =>
      (
        await pedir<{ actividad: ActividadAPI }>("/actividades", {
          method: "POST",
          headers: { "x-fecha-sistema": fechaSistema },
          body: JSON.stringify(datos),
        })
      ).actividad,
    registrar: (id: string, idHabitacion: string) =>
      pedir<RespuestaRegistroAPI>(`/actividades/${id}/participantes`, {
        method: "POST",
        body: JSON.stringify({ id_habitacion: idHabitacion }),
      }),
    generarLista: (id: string, fechaSistema: string) =>
      pedir<{ lista: ListaAPI; actividad: ActividadAPI }>(
        `/actividades/${id}/lista`,
        {
          method: "POST",
          headers: { "x-fecha-sistema": fechaSistema },
        }
      ),
    actualizarLista: (
      id: string,
      datos: { observaciones?: string | null; firma_coordinador?: boolean }
    ) =>
      pedir<{ lista: ListaAPI; actividad: ActividadAPI }>(
        `/actividades/${id}/lista`,
        { method: "PATCH", body: JSON.stringify(datos) }
      ),
    marcarAsistencia: (id: string, asistencias: AsistenciaAPI["asistencias"]) =>
      pedir<{ actividad: ActividadAPI }>(`/actividades/${id}/asistencia`, {
        method: "PATCH",
        body: JSON.stringify({ asistencias }),
      }),
    finalizar: (id: string) =>
      pedir<{ actividad: ActividadAPI }>(`/actividades/${id}/finalizar`, {
        method: "POST",
      }),
    guardarResultados: (
      id: string,
      ganadores: { id_habitacion: string; posicion: number; importe: string }[]
    ) =>
      pedir<{ actividad: ActividadAPI }>(`/actividades/${id}/resultados`, {
        method: "PUT",
        body: JSON.stringify({ ganadores }),
      }),
    enviarAdministracion: (id: string, fechaSistema: string) =>
      pedir<{ envio: unknown; acuse: AcuseAdministracion }>(
        `/actividades/${id}/enviar-administracion`,
        {
          method: "POST",
          headers: { "x-fecha-sistema": fechaSistema },
        }
      ),
    resultados: async (id: string): Promise<ResultadoAPI[]> =>
      (
        await pedir<{ resultados: ResultadoAPI[] }>(
          `/actividades/${id}/resultados`
        )
      ).resultados,
  },
  // El navegador no llama a E01 directamente: este método usa el BFF de la
  // web, que consulta E01 en el servidor y mantiene E01_API_TOKEN privado.
  huespedes: {
    listar: async (): Promise<HuespedAPI[]> =>
      (await pedir<{ huespedes: HuespedAPI[] }>("/huespedes")).huespedes,
  },
};
