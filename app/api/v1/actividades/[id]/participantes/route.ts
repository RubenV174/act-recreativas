import {
  json,
  leerJson,
  manejar,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { RegistroParticipanteAPI, idActividad } from "@/lib/schemas";
import { listarParticipantes, registrarParticipante } from "@/lib/db/consultas";

/** GET /api/v1/actividades/{id}/participantes */
export const GET = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    return json({ participantes: await listarParticipantes(id) });
  }
);

/** POST /api/v1/actividades/{id}/participantes · SRS-2 a SRS-6 */
export const POST = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const datos = validar(RegistroParticipanteAPI, await leerJson(request));
    const participante = await registrarParticipante(id, datos.id_habitacion);
    return json({ resultado: "confirmada", participante }, 201);
  }
);
