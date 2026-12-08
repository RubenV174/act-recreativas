import {
  json,
  leerJson,
  manejar,
  sinContenido,
  validar,
  type ContextoRuta,
} from "@/lib/api/http";
import { UsuarioActualizarAPI } from "@/lib/schemas";
import {
  actualizarUsuario,
  eliminarUsuario,
  obtenerUsuario,
} from "@/lib/db/consultas";
import { ApiError } from "@/lib/api/errores";

const idDeRuta = (valor: string) => {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(422, "El id del usuario debe ser un entero positivo.");
  }
  return id;
};

/** GET /api/v1/usuarios/{id} */
export const GET = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    return json({ usuario: await obtenerUsuario(idDeRuta(id)) });
  }
);

/** PATCH /api/v1/usuarios/{id} */
export const PATCH = manejar(
  async (request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    const datos = validar(UsuarioActualizarAPI, await leerJson(request));
    return json({ usuario: await actualizarUsuario(idDeRuta(id), datos) });
  }
);

/** DELETE /api/v1/usuarios/{id} */
export const DELETE = manejar(
  async (_request: Request, { params }: ContextoRuta<{ id: string }>) => {
    const { id } = await params;
    await eliminarUsuario(idDeRuta(id));
    return sinContenido();
  }
);
