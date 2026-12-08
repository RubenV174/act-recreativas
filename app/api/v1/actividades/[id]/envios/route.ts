import { json, manejar, validar, type ContextoRuta } from "@/lib/api/http";
import { idActividad } from "@/lib/schemas";
import { listarEnvios } from "@/lib/db/consultas";

/** GET /api/v1/actividades/{id}/envios · auditoría de envíos */
export const GET = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    return json({ envios: await listarEnvios(id) });
  }
);
