import { ZodError } from "zod";

export type DetalleValidacion = {
  loc: (string | number)[];
  msg: string;
  type: string;
};

export type DetalleApi = string | DetalleValidacion[];

/**
 * Error de negocio o de infraestructura que la API traduce a una respuesta
 * con formato tipo FastAPI: { "detail": ... }.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly detail: DetalleApi;
  readonly codigo?: string;
  readonly extra?: Record<string, unknown>;

  constructor(
    status: number,
    detail: DetalleApi,
    codigo?: string,
    extra?: Record<string, unknown>
  ) {
    super(typeof detail === "string" ? detail : "Error de validación.");
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.codigo = codigo;
    this.extra = extra;
  }
}

/** Convierte los issues de Zod al formato de validación de FastAPI. */
export const detalleDeZod = (error: ZodError): DetalleValidacion[] =>
  error.issues.map((issue) => ({
    loc: [
      "body",
      ...issue.path.map((parte) =>
        typeof parte === "number" ? parte : String(parte)
      ),
    ],
    msg: issue.message,
    type: issue.code,
  }));

export const errorDeValidacion = (error: ZodError) =>
  new ApiError(422, detalleDeZod(error));

export const noEncontrado = (mensaje: string) => new ApiError(404, mensaje);

export const conflicto = (mensaje: string, codigo?: string) =>
  new ApiError(409, mensaje, codigo);
