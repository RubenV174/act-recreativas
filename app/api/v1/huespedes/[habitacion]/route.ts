import { json, manejar, validar, type ContextoRuta } from "@/lib/api/http";
import { idHabitacion } from "@/lib/schemas";
import { obtenerHuesped } from "@/lib/db/consultas";

/** GET /api/v1/huespedes/{habitacion} */
export const GET = manejar(
  async (
    _request: Request,
    { params }: ContextoRuta<{ habitacion: string }>
  ) => {
    const { habitacion } = await params;
    validar(idHabitacion, habitacion);
    return json({ huesped: await obtenerHuesped(habitacion) });
  }
);
