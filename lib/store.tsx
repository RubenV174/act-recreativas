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
} from "@/lib/schemas";

export type Participante = {
  idHabitacion: string;
  nombre: string;
  equipo: string;
  asistencia: boolean | null;
  posicion?: number;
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
  recursos: string[];
  estado: "Programada" | "Finalizada";
  listaGenerada: boolean;
  participantes: Participante[];
  observaciones?: string;
  resultados?: { idHabitacion: string; nombre: string; posicion: number }[];
  enviado?: boolean;
};

// Fecha "de hoy" fija para la demo; en producción usa new Date().
export const HOY = "2026-11-18";
// Registro de huéspedes (en producción lo consulta SRS-3 al microservicio de Recepción).
export const REGISTRO_HUESPEDES: Record<string, string> = {
  "H-204": "Mariana Salcido Ruiz",
  "H-117": "Jorge Valenzuela",
  "H-312": "Ana Beltrán",
  "H-209": "Luis Encinas",
  "H-405": "Paola Duarte",
  "H-118": "Rodrigo Félix",
  "H-221": "Sofía Acuña",
  "H-330": "Diego Montoya",
  "H-501": "Camila Ortega",
  "H-502": "Iván Soto",
};
export const RECURSOS = [
  "Red de voleibol",
  "Balones oficiales",
  "Sistema de sonido",
  "Mesa de registro",
  "Premios (vales)",
  "Proyector",
];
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
    recursos: ["Red de voleibol", "Balones oficiales", "Premios (vales)"],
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
    recursos: ["Mesa de registro"],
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
    recursos: [],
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
    recursos: ["Sistema de sonido"],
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
    recursos: ["Premios (vales)"],
    estado: "Finalizada",
    listaGenerada: true,
    participantes: crearParticipantesDesdeRegistro(6, () => true),
    resultados: [
      {
        idHabitacion: "H-204",
        nombre: REGISTRO_HUESPEDES["H-204"],
        posicion: 1,
      },
      {
        idHabitacion: "H-117",
        nombre: REGISTRO_HUESPEDES["H-117"],
        posicion: 2,
      },
    ],
    enviado: true,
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
        recursos: v.recursos,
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
