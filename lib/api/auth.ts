import { ApiError } from "@/lib/api/errores";

export type RolUsuario = "Coordinador" | "Monitor" | "Apoyo";

export const authHabilitada = () =>
  process.env.WEB_API_AUTH_ENABLED?.trim().toLowerCase() === "true";

export const rolConfigurado = () =>
  process.env.WEB_API_AUTH_ROLE?.trim() as RolUsuario | undefined;

export const verificarTokenUsuario = (request: Request): RolUsuario => {
  if (!authHabilitada()) {
    return "Coordinador";
  }

  const autorizado = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1]
    ?.trim();
  const esperado = process.env.WEB_API_AUTH_TOKEN?.trim();
  const rol = rolConfigurado();

  if (!esperado || !rol) {
    throw new ApiError(
      503,
      "La autenticación de usuario no está configurada.",
      "AUTH_NO_CONFIGURADA"
    );
  }
  if (!autorizado || autorizado !== esperado) {
    throw new ApiError(
      401,
      "Se requiere autenticación válida.",
      "AUTH_REQUERIDA"
    );
  }
  return rol;
};
