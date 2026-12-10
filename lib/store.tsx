"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  asistenciaDesdeBool,
  type ActividadCrear,
  type AcuseAdministracion,
  type HuespedAPI,
} from "@/lib/schemas";
import { api, ErrorApi } from "@/lib/api/client";
import {
  estadoFechaServidor,
  guardarFechaSistema,
  hoyLocalISO,
  leerEstadoFecha,
  suscribirFechaSistema,
} from "@/lib/fechas";
import {
  aActividad,
  aParticipante,
  type Actividad,
  type Participante,
} from "@/lib/api/adapters";

export type { Actividad, Participante } from "@/lib/api/adapters";

/** Fecha real local en formato AAAA-MM-DD (no la fecha simulada). */
export const hoyISO = hoyLocalISO;

export const ESTADO_TONO = {
  Programada: "info",
  Finalizada: "success",
} as const;

export const formatDate = (fecha: string) =>
  fecha.split("-").reverse().join("/");

export const folio = (actividad: Actividad) =>
  actividad.lista?.folio ??
  "ACTR-" +
    new Date().getFullYear() +
    "-" +
    actividad.id.slice(4).padStart(5, "0");

export const free = (actividad: Actividad) =>
  actividad.cupoMaximo - actividad.participantes.length;

type Ctx = {
  actividades: Actividad[];
  huespedes: HuespedAPI[];
  cargando: boolean;
  error: string | null;
  msg: { titulo: string; detalle: string } | null;
  /** Fecha que la plataforma considera "hoy"; puede simularse desde el header. */
  fechaSistema: string;
  /** Fecha real del dispositivo, para volver a ella. */
  hoyReal: string;
  esFechaSimulada: boolean;
  fijarFechaSistema: (fecha: string) => void;
  recargar: () => Promise<void>;
  crearActividad: (datos: ActividadCrear) => Promise<Actividad>;
  registrarParticipante: (
    actividadId: string,
    idHabitacion: string
  ) => Promise<Participante>;
  generarLista: (actividadId: string) => Promise<string>;
  guardarObservaciones: (
    actividadId: string,
    observaciones: string
  ) => Promise<void>;
  marcarAsistencia: (
    actividadId: string,
    asistencias: {
      idHabitacion: string;
      asistencia: "Pendiente" | "Asistió" | "No asistió";
      equipo: string;
    }[]
  ) => Promise<void>;
  finalizarActividad: (actividadId: string) => Promise<void>;
  guardarResultados: (
    actividadId: string,
    ganadores: { idHabitacion: string; posicion: number; importe: string }[]
  ) => Promise<void>;
  enviarAdministracion: (actividadId: string) => Promise<AcuseAdministracion>;
  toast: (titulo: string, detalle: string) => void;
};

const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);

/** Devuelve la actividad seleccionada de una lista (o la primera) y su setter. */
export function useSel(list: Actividad[]) {
  const [id, setId] = useState("");
  return [
    list.find((actividadActual) => actividadActual.id === id) ?? list[0],
    setId,
  ] as const;
}

const mensajeDe = (error: unknown) =>
  error instanceof ErrorApi
    ? error.message
    : error instanceof Error
      ? error.message
      : "No fue posible completar la operación.";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [actividades, setActividades] = useState<Actividad[]>([]);
  const [huespedes, setHuespedes] = useState<HuespedAPI[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<Ctx["msg"]>(null);
  const {
    fechaSistema,
    hoyReal,
    simulada: esFechaSimulada,
  } = useSyncExternalStore(
    suscribirFechaSistema,
    leerEstadoFecha,
    () => estadoFechaServidor
  );

  const fijarFechaSistema = useCallback((fecha: string) => {
    guardarFechaSistema(fecha);
  }, []);

  const toast = useCallback((titulo: string, detalle: string) => {
    setMsg({ titulo, detalle });
    setTimeout(() => setMsg(null), 5000);
  }, []);

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      const [actividadesApi, huespedesApi] = await Promise.all([
        api.actividades.listar(),
        api.huespedes.listar(),
      ]);
      setActividades(actividadesApi.map(aActividad));
      setHuespedes(huespedesApi);
      setError(null);
    } catch (fallo) {
      setError(mensajeDe(fallo));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    // La carga inicial es una sincronización con el API; el estado se actualiza
    // al resolver la promesa, no de forma síncrona en el efecto.
    queueMicrotask(() => {
      void recargar();
    });
  }, [recargar]);

  const reemplazarActividad = useCallback((actividad: Actividad) => {
    setActividades((lista) =>
      lista.map((actual) => (actual.id === actividad.id ? actividad : actual))
    );
  }, []);

  const crearActividad = useCallback(
    async (datos: ActividadCrear) => {
      const respuesta = await api.actividades.crear(
        {
          nombre: datos.nombre,
          tipo: datos.tipo,
          fecha_actividad: datos.fecha,
          hora_inicio: datos.horaInicio,
          hora_fin: datos.horaFin,
          lugar: datos.lugar,
          cupo_maximo: datos.cupoMaximo,
        },
        fechaSistema
      );
      const actividad = aActividad(respuesta);
      setActividades((lista) => [actividad, ...lista]);
      setError(null);
      return actividad;
    },
    [fechaSistema]
  );

  const registrarParticipante = useCallback(
    async (actividadId: string, idHabitacion: string) => {
      const respuesta = await api.actividades.registrar(
        actividadId,
        idHabitacion
      );
      const participante = aParticipante(respuesta.participante);
      setActividades((lista) =>
        lista.map((actividad) =>
          actividad.id === actividadId
            ? {
                ...actividad,
                participantes: [...actividad.participantes, participante],
              }
            : actividad
        )
      );
      setError(null);
      return participante;
    },
    []
  );

  const generarLista = useCallback(
    async (actividadId: string) => {
      const respuesta = await api.actividades.generarLista(
        actividadId,
        fechaSistema
      );
      reemplazarActividad(aActividad(respuesta.actividad));
      setError(null);
      return respuesta.lista.folio;
    },
    [fechaSistema, reemplazarActividad]
  );

  const guardarObservaciones = useCallback(
    async (actividadId: string, observaciones: string) => {
      setActividades((lista) =>
        lista.map((actividad) =>
          actividad.id === actividadId && actividad.lista
            ? {
                ...actividad,
                lista: { ...actividad.lista, observaciones },
              }
            : actividad
        )
      );
      try {
        const respuesta = await api.actividades.actualizarLista(actividadId, {
          observaciones,
        });
        reemplazarActividad(aActividad(respuesta.actividad));
        setError(null);
      } catch (fallo) {
        setError(mensajeDe(fallo));
        await recargar();
        throw fallo;
      }
    },
    [recargar, reemplazarActividad]
  );

  const marcarAsistencia = useCallback(
    async (
      actividadId: string,
      asistencias: {
        idHabitacion: string;
        asistencia: "Pendiente" | "Asistió" | "No asistió";
        equipo: string;
      }[]
    ) => {
      const mapa = new Map(
        asistencias.map((item) => [item.idHabitacion, item])
      );
      setActividades((lista) =>
        lista.map((actividad) =>
          actividad.id === actividadId
            ? {
                ...actividad,
                participantes: actividad.participantes.map((participante) => {
                  const cambio = mapa.get(participante.idHabitacion);
                  if (!cambio) return participante;
                  return {
                    ...participante,
                    asistencia:
                      cambio.asistencia === "Pendiente"
                        ? null
                        : cambio.asistencia === "Asistió",
                    equipo: cambio.equipo,
                  };
                }),
              }
            : actividad
        )
      );
      try {
        const respuesta = await api.actividades.marcarAsistencia(
          actividadId,
          asistencias.map((item) => ({
            id_habitacion: item.idHabitacion,
            asistencia: item.asistencia,
            num_equipo: item.equipo === "N/A" ? null : Number(item.equipo),
          }))
        );
        reemplazarActividad(aActividad(respuesta.actividad));
        setError(null);
      } catch (fallo) {
        setError(mensajeDe(fallo));
        await recargar();
        throw fallo;
      }
    },
    [recargar, reemplazarActividad]
  );

  const finalizarActividad = useCallback(
    async (actividadId: string) => {
      const respuesta = await api.actividades.finalizar(actividadId);
      reemplazarActividad(aActividad(respuesta.actividad));
      setError(null);
    },
    [reemplazarActividad]
  );

  const guardarResultados = useCallback(
    async (
      actividadId: string,
      ganadores: { idHabitacion: string; posicion: number; importe: string }[]
    ) => {
      const respuesta = await api.actividades.guardarResultados(
        actividadId,
        ganadores.map((ganador) => ({
          id_habitacion: ganador.idHabitacion,
          posicion: ganador.posicion,
          importe: ganador.importe,
        }))
      );
      reemplazarActividad(aActividad(respuesta.actividad));
      setError(null);
    },
    [reemplazarActividad]
  );

  const enviarAdministracion = useCallback(
    async (actividadId: string) => {
      const respuesta = await api.actividades.enviarAdministracion(
        actividadId,
        fechaSistema
      );
      const acuse = respuesta.acuse;
      setActividades((lista) =>
        lista.map((actividad) =>
          actividad.id === actividadId
            ? {
                ...actividad,
                enviado: true,
                acuse,
                envio: {
                  folioOrigen: acuse.folio_origen,
                  estado: "enviado",
                  fechaHora: acuse.fecha_hora,
                  error: null,
                  acuse,
                },
              }
            : actividad
        )
      );
      setError(null);
      return acuse;
    },
    [fechaSistema]
  );

  return (
    <C.Provider
      value={{
        actividades,
        huespedes,
        cargando,
        error,
        msg,
        fechaSistema,
        hoyReal,
        esFechaSimulada,
        fijarFechaSistema,
        recargar,
        crearActividad,
        registrarParticipante,
        generarLista,
        guardarObservaciones,
        marcarAsistencia,
        finalizarActividad,
        guardarResultados,
        enviarAdministracion,
        toast,
      }}
    >
      {children}
    </C.Provider>
  );
}

/** Convierte la asistencia visual al contrato de la API. */
export const asistenciaApi = asistenciaDesdeBool;
