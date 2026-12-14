import { z } from "zod";
import { authHabilitada } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/errores";
import { json, leerJson, manejar, validar } from "@/lib/api/http";

const Login = z.object({
  usuario: z.string().trim().min(1),
  password: z.string().min(1),
});

export const POST = manejar(async (request: Request) => {
  if (!authHabilitada()) {
    return json(
      { detail: "La autenticación de usuario está deshabilitada." },
      503
    );
  }

  const datos = validar(Login, await leerJson(request));
  const usuario = process.env.WEB_API_LOGIN_USER?.trim();
  const password = process.env.WEB_API_LOGIN_PASSWORD;
  const token = process.env.WEB_API_AUTH_TOKEN?.trim();
  const rol = process.env.WEB_API_AUTH_ROLE?.trim();

  if (
    !usuario ||
    !password ||
    !token ||
    !["Coordinador", "Monitor", "Apoyo"].includes(rol ?? "")
  ) {
    throw new ApiError(
      503,
      "La autenticación de usuario no está configurada.",
      "AUTH_NO_CONFIGURADA"
    );
  }

  if (datos.usuario !== usuario || datos.password !== password) {
    throw new ApiError(
      401,
      "Usuario o contraseña incorrectos.",
      "CREDENCIALES_INVALIDAS"
    );
  }

  return json({ access_token: token, token_type: "bearer", rol });
});
