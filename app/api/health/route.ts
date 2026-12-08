import { json, manejar } from "@/lib/api/http";
import { verificarBaseDeDatos } from "@/lib/db/consultas";

/** GET /api/health · Estado del servicio y de la base de datos. */
export const GET = manejar(async () => {
  const baseDatos = await verificarBaseDeDatos();
  return json(
    {
      status: baseDatos ? "ok" : "error",
      base_datos: baseDatos ? "ok" : "error",
      hora: new Date().toISOString(),
    },
    baseDatos ? 200 : 503
  );
});
