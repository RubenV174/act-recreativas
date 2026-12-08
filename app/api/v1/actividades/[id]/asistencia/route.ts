import {
  json,
  leerJson,
  manejar,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { AsistenciaAPI, idActividad } from "@/lib/schemas";
import { marcarAsistencia } from "@/lib/db/consultas";

/** PATCH /api/v1/actividades/{id}/asistencia · SRA-2 */
export const PATCH = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const datos = validar(AsistenciaAPI, await leerJson(request));
    const actividad = await marcarAsistencia(
      id,
      datos.asistencias,
      datos.observaciones
    );
    return json({ actividad });
  }
);
