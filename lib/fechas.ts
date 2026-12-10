import { fecha } from "@/lib/schemas";

/** Clave de almacenamiento de la fecha del sistema elegida por el usuario. */
export const CLAVE_FECHA_SISTEMA = "act-recreativas:fecha-sistema";

/** Indica si un valor es una fecha válida en formato AAAA-MM-DD. */
export const esFechaISO = (valor: unknown): valor is string =>
  fecha.safeParse(valor).success;

/**
 * Suma días a una fecha AAAA-MM-DD con aritmética UTC.
 * Evita los saltos de un día que produce interpretar la fecha en hora local.
 */
export const sumarDias = (fechaISO: string, dias: number): string => {
  const [año, mes, dia] = fechaISO.split("-").map(Number);
  const base = new Date(Date.UTC(año, mes - 1, dia));
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
};

/** Fecha local de hoy en formato AAAA-MM-DD. */
export const hoyLocalISO = () => {
  const ahora = new Date();
  const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

/* ───────── Fecha del sistema como almacén externo ───────── */

const oyentes = new Set<() => void>();
/** Respaldo cuando `localStorage` no está disponible. */
let fechaEnMemoria: string | null = null;

const notificar = () => {
  for (const oyente of oyentes) oyente();
};

/** Suscripción para `useSyncExternalStore`; sincroniza también otras pestañas. */
export const suscribirFechaSistema = (oyente: () => void) => {
  oyentes.add(oyente);
  const alCambiarAlmacenamiento = (evento: StorageEvent) => {
    if (evento.key !== CLAVE_FECHA_SISTEMA) return;
    fechaEnMemoria = null;
    notificar();
  };
  window.addEventListener("storage", alCambiarAlmacenamiento);
  return () => {
    oyentes.delete(oyente);
    window.removeEventListener("storage", alCambiarAlmacenamiento);
  };
};

/** Fecha vigente: la simulada guardada o, si no hay, la real. */
export const leerFechaSistema = (): string => {
  if (fechaEnMemoria) return fechaEnMemoria;
  try {
    const guardada = window.localStorage.getItem(CLAVE_FECHA_SISTEMA);
    if (guardada && esFechaISO(guardada)) return guardada;
  } catch {
    // Sin almacenamiento disponible se usa la fecha real.
  }
  return hoyLocalISO();
};

/** Guarda y notifica una fecha válida; un valor inválido se ignora. */
export const guardarFechaSistema = (valor: string) => {
  if (!esFechaISO(valor)) return;
  fechaEnMemoria = valor;
  try {
    window.localStorage.setItem(CLAVE_FECHA_SISTEMA, valor);
  } catch {
    // Sin persistencia el cambio sigue vigente durante la sesión.
  }
  notificar();
};

export type EstadoFecha = {
  fechaSistema: string;
  hoyReal: string;
  simulada: boolean;
};

/** Instantánea estable para `useSyncExternalStore` (no se recrea sin cambios). */
let cacheFecha: EstadoFecha | null = null;
let cacheClave = "";

export const leerEstadoFecha = (): EstadoFecha => {
  const fechaSistema = leerFechaSistema();
  const hoyReal = hoyLocalISO();
  const clave = `${fechaSistema}|${hoyReal}`;
  if (!cacheFecha || clave !== cacheClave) {
    cacheClave = clave;
    cacheFecha = {
      fechaSistema,
      hoyReal,
      simulada: fechaSistema !== hoyReal,
    };
  }
  return cacheFecha;
};

/**
 * Instantánea del servidor: no lee la hora para no bloquear el prerenderizado.
 * El cliente la sustituye por la real al hidratar.
 */
export const estadoFechaServidor: EstadoFecha = {
  fechaSistema: "",
  hoyReal: "",
  simulada: false,
};
