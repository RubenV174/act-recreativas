import { requestIdActual } from "@/lib/api/request-context";

const leerEntero = (nombre: string, defecto: number, minimo: number) => {
  const valor = Number(process.env[nombre]);
  return Number.isInteger(valor) && valor >= minimo ? valor : defecto;
};

const estadoCircuito = {
  fallos: 0,
  abiertoHasta: 0,
};

export const circuitBreakerEstado = () => ({
  fallos: estadoCircuito.fallos,
  abierto: estadoCircuito.abiertoHasta > Date.now(),
  abiertoHasta:
    estadoCircuito.abiertoHasta > 0
      ? new Date(estadoCircuito.abiertoHasta).toISOString()
      : null,
});

export const fetchResilienteE01 = async (
  entrada: Request
): Promise<Response> => {
  if (estadoCircuito.abiertoHasta > Date.now()) {
    throw new Error("El circuito hacia E01 está abierto temporalmente.");
  }
  if (estadoCircuito.abiertoHasta && estadoCircuito.abiertoHasta <= Date.now()) {
    estadoCircuito.fallos = 0;
    estadoCircuito.abiertoHasta = 0;
  }

  const intentos =
    entrada.method === "GET"
      ? leerEntero("E01_API_RETRIES", 2, 0) + 1
      : 1;
  const timeout =
    leerEntero("E01_API_TIMEOUT_MS", 25_000, 1_000);
  const umbral =
    leerEntero("E01_CIRCUIT_BREAKER_THRESHOLD", 3, 1);
  const enfriamiento =
    leerEntero("E01_CIRCUIT_BREAKER_COOLDOWN_MS", 30_000, 1_000);

  for (let intento = 0; intento < intentos; intento++) {
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), timeout);
    const solicitud = entrada.clone();
    solicitud.headers.set("X-Request-Id", requestIdActual());

    try {
      const respuesta = await fetch(solicitud, { signal: controlador.signal });
      if (respuesta.ok || respuesta.status < 500) {
        estadoCircuito.fallos = 0;
        return respuesta;
      }
      if (intento === intentos - 1) {
        estadoCircuito.fallos++;
        if (estadoCircuito.fallos >= umbral) {
          estadoCircuito.abiertoHasta = Date.now() + enfriamiento;
        }
        return respuesta;
      }
    } catch (fallo) {
      if (intento === intentos - 1) {
        estadoCircuito.fallos++;
        if (estadoCircuito.fallos >= umbral) {
          estadoCircuito.abiertoHasta = Date.now() + enfriamiento;
        }
        throw fallo;
      }
    } finally {
      clearTimeout(temporizador);
    }

    await new Promise((resolver) =>
      setTimeout(resolver, 500 * 2 ** intento)
    );
  }

  throw new Error("No fue posible completar la solicitud a E01.");
};
