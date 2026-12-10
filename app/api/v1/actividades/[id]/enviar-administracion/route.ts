import {
  fechaSistemaDe,
  json,
  manejar,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { idActividad } from "@/lib/schemas";
import { enviarAdministracion } from "@/lib/db/consultas";

/** POST /api/v1/actividades/{id}/enviar-administracion · SRA-5 */
export const POST = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    validar(idActividad, id);
    const resultado = await enviarAdministracion(id, fechaSistemaDe(request));
    return json(
      { envio: resultado.envio, acuse: resultado.acuse },
      resultado.status
    );
  }
);
