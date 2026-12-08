import {
  json,
  leerJson,
  manejar,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { ResultadosAPI, idActividad } from "@/lib/schemas";
import { guardarResultados, listarResultados } from "@/lib/db/consultas";

/** GET /api/v1/actividades/{id}/resultados */
export const GET = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    return json({ resultados: await listarResultados(id) });
  }
);

/** PUT /api/v1/actividades/{id}/resultados · SRA-4 */
export const PUT = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const datos = validar(ResultadosAPI, await leerJson(request));
    const actividad = await guardarResultados(id, datos.ganadores);
    return json({ actividad });
  }
);
