/**
 * Sincroniza el contrato OpenAPI vendorizado de E01.
 *
 * Fuente de verdad: `<E01_API_URL>/openapi.json`.
 * Copia local: `contracts/openapi.json`.
 *
 * Uso:
 *   pnpm contract:sync            # descarga y actualiza la copia local
 *   pnpm contract:check           # solo compara; falla si hay drift
 *
 * Variables:
 *   E01_API_URL    obligatoria
 *   E01_API_TOKEN  opcional (el contrato es público; se envía si está definido)
 *
 * La comparación es semántica (claves ordenadas), así que no produce ruido por
 * formato, orden de propiedades o saltos de línea.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const CONTRATO = path.join("contracts", "openapi.json");
const soloComprobar = process.argv.includes("--check");
const TIEMPO_MAXIMO_MS = 20_000;

const ordenarClaves = (valor) => {
  if (Array.isArray(valor)) return valor.map(ordenarClaves);
  if (valor !== null && typeof valor === "object") {
    return Object.fromEntries(
      Object.keys(valor)
        .sort()
        .map((clave) => [clave, ordenarClaves(valor[clave])])
    );
  }
  return valor;
};

const canonico = (valor) =>
  `${JSON.stringify(ordenarClaves(valor), null, 2)}\n`;

// Al escribir conservamos el orden de claves de E01 para que el PR de drift
// muestre solo el cambio real, no una reordenación global.
const formatear = (valor) => `${JSON.stringify(valor, null, 2)}\n`;

const leerLocal = async () => {
  try {
    return JSON.parse(await readFile(CONTRATO, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
};

const descargarRemoto = async () => {
  const baseUrl = process.env.E01_API_URL?.trim();
  if (!baseUrl) {
    throw new Error(
      "Falta E01_API_URL. Define la URL de E01 (por ejemplo en .env.local o en el secreto del workflow)."
    );
  }

  const url = `${baseUrl.replace(/\/+$/, "")}/openapi.json`;
  const headers = { accept: "application/json" };
  const token = process.env.E01_API_TOKEN?.trim();
  if (token) headers.authorization = `Bearer ${token}`;

  const respuesta = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  });

  if (!respuesta.ok) {
    throw new Error(`E01 respondió ${respuesta.status} al descargar ${url}.`);
  }

  return respuesta.json();
};

const main = async () => {
  const [local, remoto] = await Promise.all([leerLocal(), descargarRemoto()]);

  if (local && canonico(local) === canonico(remoto)) {
    console.log("Sin drift: contracts/openapi.json coincide con E01.");
    return;
  }

  if (soloComprobar) {
    console.error(
      "Drift detectado: contracts/openapi.json no coincide con E01. Ejecuta `pnpm contract:sync`."
    );
    process.exitCode = 1;
    return;
  }

  await mkdir(path.dirname(CONTRATO), { recursive: true });
  await writeFile(CONTRATO, formatear(remoto), "utf8");
  console.log(`Contrato actualizado en ${CONTRATO}.`);
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
