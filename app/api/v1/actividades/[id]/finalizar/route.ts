import { json, manejar, validar, type ContextoRuta } from "@/lib/api/http";
import { idActividad } from "@/lib/schemas";
import { finalizarActividad } from "@/lib/db/consultas";

/** POST /api/v1/actividades/{id}/finalizar · SRA-3 */
export const POST = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    return json({ actividad: await finalizarActividad(id) });
  }
);
