import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError, type ZodType } from "zod";
import { ApiError, detalleDeZod, errorDeValidacion } from "@/lib/api/errores";

export const PREFIJO = "/api/v1";

export const json = (datos: unknown, status = 200) =>
  NextResponse.json(datos, { status });

export const sinContenido = () => new NextResponse(null, { status: 204 });

export function validar<T extends ZodType>(
  schema: T,
  datos: unknown
): T["_output"] {
  const resultado = schema.safeParse(datos);
  if (!resultado.success) throw errorDeValidacion(resultado.error);
  return resultado.data;
}

export async function leerJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "El cuerpo de la solicitud debe ser JSON válido.");
  }
}

type ErrorPg = { code?: string; detail?: string; constraint?: string };

const esErrorPg = (error: unknown): error is ErrorPg =>
  typeof error === "object" && error !== null && "code" in error;

export function respuestaDeError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return json(
      {
        detail: error.detail,
        ...(error.codigo ? { codigo: error.codigo } : {}),
        ...(error.extra ?? {}),
      },
      error.status
    );
  }

  if (error instanceof ZodError) {
    return json({ detail: detalleDeZod(error) }, 422);
  }

  if (esErrorPg(error)) {
    if (error.code === "23505") {
      return json(
        {
          detail: "Ya existe un registro con esos datos.",
          codigo: "DUPLICADO",
        },
        409
      );
    }
    if (error.code === "23503") {
      return json(
        {
          detail: "El registro hace referencia a datos que no existen.",
          codigo: "REFERENCIA_INVALIDA",
        },
        409
      );
    }
    if (error.code === "23514") {
      return json(
        { detail: "Los datos no cumplen una regla de la base de datos." },
        422
      );
    }
  }

  console.error("Error no controlado en la API:", error);
  return json({ detail: "Error interno del servidor." }, 500);
}

/**
 * Envuelve un route handler para que cualquier excepción se convierta en una
 * respuesta JSON coherente.
 */
export function manejar<A extends unknown[]>(
  handler: (...args: A) => Promise<Response>
) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      unstable_rethrow(error);
      return respuestaDeError(error);
    }
  };
}

/** Parámetros de ruta de Next 16: params siempre es una promesa. */
export type ContextoRuta<T extends Record<string, string>> = {
  params: Promise<T>;
};
