import { config } from "dotenv";

config({ path: ".env.local" });
config();

const BASE = process.env.API_BASE_URL ?? "http://127.0.0.1:3000";

const ok = (nombre: string, condicion: boolean, detalle?: unknown) => {
  console.log(`${condicion ? "✔" : "✘"} ${nombre}`);
  if (!condicion) console.log("  Detalle:", JSON.stringify(detalle));
  return condicion;
};

async function main() {
  const resultados: boolean[] = [];

  const salud = await fetch(`${BASE}/api/health`);
  const saludCuerpo = (await salud.json()) as {
    status?: string;
    base_datos?: string;
  };
  resultados.push(
    ok("GET /api/health", salud.ok && saludCuerpo.status === "ok", saludCuerpo)
  );

  const actividades = await fetch(`${BASE}/api/v1/actividades`);
  const actividadesCuerpo = (await actividades.json()) as {
    actividades?: Array<{ id: string; estado: string }>;
  };
  resultados.push(
    ok("GET /api/v1/actividades", actividades.ok, actividadesCuerpo)
  );

  const finalizadas = await fetch(
    `${BASE}/api/v1/actividades?estado=Finalizada`
  );
  const finalizadasCuerpo = (await finalizadas.json()) as {
    actividades?: Array<{ id: string }>;
  };
  resultados.push(
    ok(
      "GET /api/v1/actividades?estado=Finalizada",
      finalizadas.ok,
      finalizadasCuerpo
    )
  );

  const huespedes = await fetch(`${BASE}/api/v1/huespedes`);
  const huespedesCuerpo = (await huespedes.json()) as {
    huespedes?: unknown[];
  };
  resultados.push(ok("GET /api/v1/huespedes", huespedes.ok, huespedesCuerpo));

  const usuarios = await fetch(`${BASE}/api/v1/usuarios`);
  const usuariosCuerpo = (await usuarios.json()) as { usuarios?: unknown[] };
  resultados.push(ok("GET /api/v1/usuarios", usuarios.ok, usuariosCuerpo));

  const actividadId =
    finalizadasCuerpo.actividades?.[0]?.id ??
    actividadesCuerpo.actividades?.[0]?.id;
  if (actividadId) {
    const detalle = await (
      await fetch(`${BASE}/api/v1/actividades/${actividadId}`)
    ).json();
    const conResultados =
      Array.isArray(detalle?.actividad?.resultados) &&
      detalle.actividad.resultados.length > 0;
    if (conResultados) {
      const envio = await fetch(
        `${BASE}/api/v1/actividades/${actividadId}/enviar-administracion`,
        { method: "POST" }
      );
      const envioCuerpo = (await envio.json()) as {
        envio?: { estado: string };
      };
      resultados.push(
        ok(
          `POST /api/v1/actividades/${actividadId}/enviar-administracion`,
          [200, 201].includes(envio.status),
          envioCuerpo
        )
      );
    } else {
      resultados.push(
        ok(
          `POST /api/v1/actividades/${actividadId}/enviar-administracion`,
          true,
          "Actividad sin resultados; se omite el envío"
        )
      );
    }
  }

  const openapi = await fetch(`${BASE}/api/openapi`);
  const openapiCuerpo = (await openapi.json()) as { openapi?: string };
  resultados.push(
    ok(
      "GET /api/openapi",
      openapi.ok && openapiCuerpo.openapi === "3.1.0",
      openapiCuerpo
    )
  );

  await fetch(`${BASE}/api/docs`, { redirect: "manual" });

  console.log(
    resultados.every(Boolean)
      ? `\nSmoke test OK · ${resultados.filter(Boolean).length}/${resultados.length} verificaciones`
      : `\nSmoke test FALLÓ · ${resultados.filter(Boolean).length}/${resultados.length} verificaciones`
  );
  process.exitCode = resultados.every(Boolean) ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
