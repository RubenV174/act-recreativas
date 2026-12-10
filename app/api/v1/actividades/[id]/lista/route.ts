import {
  fechaSistemaDe,
  json,
  leerJson,
  manejar,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { ListaActualizarAPI, idActividad } from "@/lib/schemas";
import {
  actualizarLista,
  exigirActividad,
  generarLista,
  obtenerLista,
} from "@/lib/db/consultas";

/** GET /api/v1/actividades/{id}/lista · consulta FR01-01 */
export const GET = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const [lista, actividad] = await Promise.all([
      obtenerLista(id),
      exigirActividad(id),
    ]);
    return json({ lista, actividad });
  }
);

/** POST /api/v1/actividades/{id}/lista · SRA-1 genera FR01-01 */
export const POST = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const lista = await generarLista(id, fechaSistemaDe(request));
    return json({ lista, actividad: await exigirActividad(id) }, 201);
  }
);

/** PATCH /api/v1/actividades/{id}/lista · observaciones y firma */
export const PATCH = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const datos = validar(ListaActualizarAPI, await leerJson(request));
    const lista = await actualizarLista(id, datos);
    return json({ lista, actividad: await exigirActividad(id) });
  }
);
