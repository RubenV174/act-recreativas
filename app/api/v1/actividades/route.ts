import type { NextRequest } from "next/server";
import {
  fechaSistemaDe,
  json,
  leerJson,
  manejar,
  validar,
} from "@/lib/api/http";
import { FiltroActividadesAPI, ActividadCrearAPI } from "@/lib/schemas";
import { crearActividad, listarActividades } from "@/lib/db/consultas";

/** GET /api/v1/actividades · SCA-2 (filtros por fecha, tipo, estado y texto). */
export const GET = manejar(async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const filtros = validar(FiltroActividadesAPI, {
    fecha: params.get("fecha") ?? undefined,
    tipo: params.get("tipo") ?? undefined,
    estado: params.get("estado") ?? undefined,
    q: params.get("q") ?? undefined,
  });
  return json({ actividades: await listarActividades(filtros) });
});

/** POST /api/v1/actividades · SCA-1 (crear/programar actividad). */
export const POST = manejar(async (request: Request) => {
  const datos = validar(ActividadCrearAPI, await leerJson(request));
  const actividad = await crearActividad(datos, fechaSistemaDe(request));
  return json({ actividad }, 201);
});
