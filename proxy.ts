import { NextResponse, type NextRequest } from "next/server";
import { authHabilitada, verificarTokenUsuario } from "@/lib/api/auth";
import { crearRequestId } from "@/lib/api/request-context";

export function proxy(request: NextRequest) {
  const requestId =
    request.headers.get("x-request-id")?.trim() || crearRequestId();
  const headers = new Headers(request.headers);
  headers.set("x-request-id", requestId);

  if (
    request.nextUrl.pathname.startsWith("/api/v1") &&
    request.nextUrl.pathname !== "/api/v1/auth/login" &&
    authHabilitada()
  ) {
    try {
      verificarTokenUsuario(request);
    } catch (error) {
      const status =
        error && typeof error === "object" && "status" in error
          ? Number(error.status)
          : 401;
      const detail =
        error && typeof error === "object" && "detail" in error
          ? (error as { detail: unknown }).detail
          : "Se requiere autenticación.";
      return NextResponse.json(
        { detail },
        { status, headers: { "X-Request-Id": requestId } }
      );
    }
  }

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("X-Request-Id", requestId);
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
