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
  const headersWeb = new Headers();
  headersWeb.set("X-Request-Id", `smoke-${crypto.randomUUID()}`);
  if (process.env.WEB_API_AUTH_TOKEN) {
    headersWeb.set(
      "Authorization",
      `Bearer ${process.env.WEB_API_AUTH_TOKEN}`
    );
  }
  const headersE01 = new Headers();
  if (process.env.E01_API_TOKEN) {
    headersE01.set("Authorization", `Bearer ${process.env.E01_API_TOKEN}`);
  }
  headersE01.set("X-Request-Id", `smoke-e01-${crypto.randomUUID()}`);

  const salud = await fetch(`${BASE}/api/health`, { headers: headersWeb });
  const saludCuerpo = (await salud.json()) as {
    status?: string;
    base_datos?: string;
  };
  resultados.push(
    ok("GET /api/health", salud.ok && saludCuerpo.status === "ok", saludCuerpo)
  );

  const actividades = await fetch(`${BASE}/api/v1/actividades`, {
    headers: headersWeb,
  });
  const actividadesCuerpo = (await actividades.json()) as {
    actividades?: Array<{ id: string; estado: string }>;
  };
  resultados.push(
    ok("GET /api/v1/actividades", actividades.ok, actividadesCuerpo)
  );

  const finalizadas = await fetch(
    `${BASE}/api/v1/actividades?estado=Finalizada`,
    { headers: headersWeb }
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

  const huespedes = await fetch(`${BASE}/api/v1/huespedes`, {
    headers: headersWeb,
  });
  const huespedesCuerpo = (await huespedes.json()) as {
    huespedes?: unknown[];
  };
  resultados.push(ok("GET /api/v1/huespedes", huespedes.ok, huespedesCuerpo));

  const usuarios = await fetch(`${BASE}/api/v1/usuarios`, {
    headers: headersWeb,
  });
  const usuariosCuerpo = (await usuarios.json()) as { usuarios?: unknown[] };
  resultados.push(ok("GET /api/v1/usuarios", usuarios.ok, usuariosCuerpo));

  const actividadId =
    finalizadasCuerpo.actividades?.[0]?.id ??
    actividadesCuerpo.actividades?.[0]?.id;
  if (actividadId) {
    const detalle = await (
      await fetch(`${BASE}/api/v1/actividades/${actividadId}`, {
        headers: headersWeb,
      })
    ).json();
    const conResultados =
      Array.isArray(detalle?.actividad?.resultados) &&
      detalle.actividad.resultados.length > 0;
    if (conResultados) {
      const envio = await fetch(
        `${BASE}/api/v1/actividades/${actividadId}/enviar-administracion`,
        { method: "POST", headers: headersWeb }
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

  if (process.env.E01_API_URL) {
    try {
      const e01 = await fetch(
        `${process.env.E01_API_URL.replace(/\/+$/, "")}/api/actividades/huespedes`,
        {
          headers: headersE01,
          signal: AbortSignal.timeout(30_000),
        }
      );
      resultados.push(
        ok(
          "E01 GET /api/actividades/huespedes",
          e01.ok,
          { status: e01.status, request_id: e01.headers.get("x-request-id") }
        )
      );
    } catch (error) {
      resultados.push(
        ok("E01 GET /api/actividades/huespedes", false, {
          error: error instanceof Error ? error.message : String(error),
        })
      );
    }
  }

  const openapi = await fetch(`${BASE}/api/openapi`, { headers: headersWeb });
  const openapiCuerpo = (await openapi.json()) as { openapi?: string };
  resultados.push(
    ok(
      "GET /api/openapi",
      openapi.ok && openapiCuerpo.openapi === "3.1.0",
      openapiCuerpo
    )
  );

  await fetch(`${BASE}/api/docs`, {
    redirect: "manual",
    headers: headersWeb,
  });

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
