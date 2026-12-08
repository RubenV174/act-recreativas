import { json, manejar } from "@/lib/api/http";
import { documentoOpenAPI } from "@/lib/api/openapi";

/** GET /api/openapi · especificación OpenAPI 3.1 generada desde Zod. */
export const GET = manejar(async () => json(documentoOpenAPI));
