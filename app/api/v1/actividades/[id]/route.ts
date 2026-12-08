import {
  json,
  leerJson,
  manejar,
  sinContenido,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { ActividadActualizarAPI, idActividad } from "@/lib/schemas";
import {
  actualizarActividad,
  eliminarActividad,
  exigirActividad,
} from "@/lib/db/consultas";

/** GET /api/v1/actividades/{id} */
export const GET = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    return json({ actividad: await exigirActividad(id) });
  }
);

/** PATCH /api/v1/actividades/{id} */
export const PATCH = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const datos = validar(ActividadActualizarAPI, await leerJson(request));
    return json({ actividad: await actualizarActividad(id, datos) });
  }
);

/** DELETE /api/v1/actividades/{id} */
export const DELETE = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    await eliminarActividad(id);
    return sinContenido();
  }
);
