import { json, leerJson, manejar, validar } from "@/lib/api/http";
import { UsuarioCrearAPI } from "@/lib/schemas";
import { crearUsuario, listarUsuarios } from "@/lib/db/consultas";

/** GET /api/v1/usuarios */
export const GET = manejar(async () => {
  return json({ usuarios: await listarUsuarios() });
});

/** POST /api/v1/usuarios */
export const POST = manejar(async (request: Request) => {
  const datos = validar(UsuarioCrearAPI, await leerJson(request));
  return json({ usuario: await crearUsuario(datos) }, 201);
});
