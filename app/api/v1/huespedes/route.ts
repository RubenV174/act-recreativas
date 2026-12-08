import type { NextRequest } from "next/server";
import { json, manejar } from "@/lib/api/http";
import { listarHuespedes } from "@/lib/db/consultas";

/** GET /api/v1/huespedes · estancias que expone la API de Recepción (E01) */
export const GET = manejar(async (request: NextRequest) => {
  const q = request.nextUrl.searchParams.get("q") ?? undefined;
  return json({ huespedes: await listarHuespedes(q) });
});
