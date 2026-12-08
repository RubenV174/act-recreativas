"use client";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
import {
  ActividadCrear,
  EstadoAsistencia,
  TomarAsistencia,
  type AcuseAdministracion,
} from "@/lib/schemas";

export type Participante = {
  idHabitacion: string;
  nombre: string;
  equipo: string;
  asistencia: boolean | null;
  posicion?: number;
  importe?: string;
};
export type Actividad = {
  id: string;
  nombre: string;
  tipo: "Torneo" | "Recreativa";
  fecha: string;
  horaInicio: string;
  horaFin: string;
  lugar: string;
  cupoMaximo: number;
  estado: "Programada" | "Finalizada";
  listaGenerada: boolean;
  participantes: Participante[];
  observaciones?: string;
  resultados?: {
    idHabitacion: string;
    nombre: string;
    posicion: number;
    importe: string;
  }[];
  enviado?: boolean;
  acuse?: AcuseAdministracion; // respuesta simulada de Administración
};

// Fecha "de hoy" fija para la demo; en producción usa new Date().
export const HOY = "2026-11-18";
// Registro de huéspedes (en producción viene de `huesped_estancia` vía la API de Recepción).
export const REGISTRO_HUESPEDES: Record<string, string> = {
  "HAB-204": "Mariana Salcido Ruiz",
  "HAB-117": "Jorge Valenzuela",
  "HAB-312": "Ana Beltrán",
  "HAB-209": "Luis Encinas",
  "HAB-405": "Paola Duarte",
  "HAB-118": "Rodrigo Félix",
  "HAB-221": "Sofía Acuña",
  "HAB-330": "Diego Montoya",
  "HAB-501": "Camila Ortega",
  "HAB-502": "Iván Soto",
};
export const ESTADO_TONO = {
  Programada: "info",
  Finalizada: "success",
} as const;
export const formatDate = (fecha: string) =>
  fecha.split("-").reverse().join("/");
export const folio = (actividad: Actividad) =>
  "ACTR-2026-" + String(+actividad.id.slice(4)).padStart(5, "0");
export const free = (actividad: Actividad) =>
  actividad.cupoMaximo - actividad.participantes.length;

// Crea participantes tomando los primeros huéspedes del registro; resolver define su asistencia.
const crearParticipantesDesdeRegistro = (
  cantidad: number,
  resolver?: (indice: number) => boolean | null
): Participante[] =>
  Object.keys(REGISTRO_HUESPEDES)
    .slice(0, cantidad)
    .map((idHabitacion, indice) => ({
      idHabitacion,
      nombre: REGISTRO_HUESPEDES[idHabitacion],
      equipo: "N/A",
      asistencia: resolver ? resolver(indice) : null,
    }));

const SEED: Actividad[] = [
  {
    id: "ACT-014",
    nombre: "Torneo de voleibol de playa",
    tipo: "Torneo",
    fecha: "2026-11-18",
    horaInicio: "17:00",
    horaFin: "19:00",
    lugar: "Cancha de arena",
    cupoMaximo: 12,
    estado: "Programada",
    listaGenerada: false,
    participantes: crearParticipantesDesdeRegistro(8),
  },
  {
    id: "ACT-015",
    nombre: "Clase de yoga al amanecer",
    tipo: "Recreativa",
    fecha: "2026-11-19",
    horaInicio: "07:00",
    horaFin: "08:00",
    lugar: "Terraza norte",
    cupoMaximo: 20,
    estado: "Programada",
    listaGenerada: false,
    participantes: crearParticipantesDesdeRegistro(5),
  },
  {
    id: "ACT-016",
    nombre: "Taller de cerámica",
    tipo: "Recreativa",
    fecha: "2026-11-20",
    horaInicio: "16:00",
    horaFin: "18:00",
    lugar: "Sala de arte",
    cupoMaximo: 8,
    estado: "Programada",
    listaGenerada: false,
    participantes: crearParticipantesDesdeRegistro(8),
  },
  {
    id: "ACT-013",
    nombre: "Noche de trivia",
    tipo: "Torneo",
    fecha: "2026-11-17",
    horaInicio: "21:00",
    horaFin: "23:00",
    lugar: "Salón Sierra",
    cupoMaximo: 40,
    estado: "Finalizada",
    listaGenerada: true,
    participantes: crearParticipantesDesdeRegistro(
      7,
      (indice) => indice !== 3
    ).map((participante, indice) => ({
      ...participante,
      equipo: String((indice % 3) + 1),
    })),
  },
  {
    id: "ACT-012",
    nombre: "Búsqueda del tesoro",
    tipo: "Torneo",
    fecha: "2026-11-07",
    horaInicio: "11:00",
    horaFin: "13:00",
    lugar: "Jardines",
    cupoMaximo: 30,
    estado: "Finalizada",
    listaGenerada: true,
    participantes: crearParticipantesDesdeRegistro(6, () => true),
    resultados: [
      {
        idHabitacion: "HAB-204",
        nombre: REGISTRO_HUESPEDES["HAB-204"],
        posicion: 1,
        importe: "150.25",
      },
      {
        idHabitacion: "HAB-117",
        nombre: REGISTRO_HUESPEDES["HAB-117"],
        posicion: 2,
        importe: "75.00",
      },
    ],
    enviado: true,
    acuse: {
      id_movimiento: 12,
      id_cuenta: 1,
      area_origen: "GAR",
      folio_origen: "GAR-PRUEBA-012",
      tipo: "ABONO",
      concepto: "Premio: Búsqueda del tesoro",
      importe: "150.25",
      fecha_hora: "2026-11-07T13:00:00-07:00",
    },
  },
];

type Ctx = {
  actividades: Actividad[];
  msg: { titulo: string; detalle: string } | null;
  update: (id: string, actualizar: (actividad: Actividad) => Actividad) => void;
  add: (datos: ActividadCrear) => string;
  marcarAsistencia: (
    actividadId: string,
    asistencias: {
      idHabitacion: string;
      asistencia: z.infer<typeof EstadoAsistencia>;
      equipo: string;
    }[]
  ) => boolean;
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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [actividades, setActividades] = useState<Actividad[]>(SEED);
  const [msg, setMsg] = useState<Ctx["msg"]>(null);
  const update = useCallback(
    (id: string, actualizar: (actividad: Actividad) => Actividad) =>
      setActividades((lista) =>
        lista.map((actividad) =>
          actividad.id === id ? actualizar(actividad) : actividad
        )
      ),
    []
  );
  const add = useCallback(
    (datos: ActividadCrear) => {
      const v = ActividadCrear.parse(datos);
      const id =
        "ACT-0" +
        (Math.max(
          ...actividades.map((actividadActual) => +actividadActual.id.slice(4))
        ) +
          1);
      const act: Actividad = {
        id,
        nombre: v.nombre,
        tipo: v.tipo,
        fecha: v.fecha,
        horaInicio: v.horaInicio,
        horaFin: v.horaFin,
        lugar: v.lugar ?? "",
        cupoMaximo: v.cupoMaximo,
        estado: "Programada",
        listaGenerada: false,
        participantes: [],
      };
      setActividades((lista) => [...lista, act]);
      return id;
    },
    [actividades]
  );
  const marcarAsistencia = useCallback(
    (
      actividadId: string,
      asistencias: {
        idHabitacion: string;
        asistencia: z.infer<typeof EstadoAsistencia>;
        equipo: string;
      }[]
    ) => {
      const parsed = TomarAsistencia.safeParse({ actividadId, asistencias });
      if (!parsed.success) return false;
      setActividades((lista) =>
        lista.map((actividadActual) => {
          if (actividadActual.id !== actividadId) return actividadActual;
          const mapa = new Map(
            asistencias.map(
              (asistencia) => [asistencia.idHabitacion, asistencia] as const
            )
          );
          return {
            ...actividadActual,
            participantes: actividadActual.participantes.map((participante) => {
              const asistencia = mapa.get(participante.idHabitacion);
              if (!asistencia) return participante;
              return {
                ...participante,
                asistencia:
                  asistencia.asistencia === "Pendiente"
                    ? null
                    : asistencia.asistencia === "Asistió",
                equipo: asistencia.equipo,
              };
            }),
          };
        })
      );
      return true;
    },
    []
  );
  const toast = useCallback((titulo: string, detalle: string) => {
    setMsg({ titulo, detalle });
    setTimeout(() => setMsg(null), 5000);
  }, []);
  return (
    <C.Provider
      value={{ actividades, msg, update, add, marcarAsistencia, toast }}
    >
      {children}
    </C.Provider>
  );
}
