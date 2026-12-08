import {
  manejar,
  sinContenido,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { idActividad, idHabitacion } from "@/lib/schemas";
import { eliminarParticipante } from "@/lib/db/consultas";

/** DELETE /api/v1/actividades/{id}/participantes/{habitacion} */
export const DELETE = manejar(
  async (
    _request: Request,
    { params }: ContextoRuta<{ id: string; habitacion: string }>
  ) => {
    const { id, habitacion } = await params;
    validar(idActividad, id);
    validar(idHabitacion, habitacion);
    await eliminarParticipante(id, habitacion);
    return sinContenido();
  }
);
