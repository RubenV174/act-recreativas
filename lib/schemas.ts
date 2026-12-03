import { z } from "zod";

/* ───────── Primitivos ───────── */
export const idHabitacion = z
  .string()
  .regex(/^H-\d{3}$/, "Formato esperado: H-204");
export const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato AAAA-MM-DD");
export const hora = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Formato HH:MM (24 h)");
export const horaSeg = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/, "Formato HH:MM:SS");
export const equipo = z.enum(["N/A", "1", "2", "3", "4"]);

export const TipoActividad = z.enum(["Torneo", "Recreativa"]);
export const EstadoActividad = z.enum(["Programada", "Finalizada"]); // SCA-1, regla 5
export const EstadoAsistencia = z.enum(["Pendiente", "Asistió", "No asistió"]); // SRA-2, regla 2
export const CodigoRechazo = z.enum(["R01", "R02", "YA_REGISTRADO"]); // R01 y R02 vienen de SRV-01; YA_REGISTRADO es la regla 1 de SRS-5

/* ───────── Recurso ───────── */
export const Recurso = z.object({
  id: z.string().regex(/^RC-\d{3}$/),
  nombre: z.string().min(1),
  disponible: z.number().int().min(0),
});

/* ───────── SCA-1 · Crear/Programar actividad ───────── */
export const ActividadCrear = z
  .object({
    nombre: z.string().trim().min(1, "El nombre es obligatorio"),
    tipo: TipoActividad,
    fecha,
    horaInicio: hora,
    horaFin: hora,
    lugar: z.string().trim().optional(),
    cupoMaximo: z
      .number()
      .int()
      .positive("El cupo máximo debe ser mayor que cero"),
    recursos: z.array(z.string()).default([]), // nombres o ids de Recurso
  })
  .refine((datos) => datos.horaFin > datos.horaInicio, {
    path: ["horaFin"],
    message: "El término debe ser posterior al inicio",
  });

export const Actividad = z.object({
  id: z.string().regex(/^ACT-\d{3,}$/),
  nombre: z.string(),
  tipo: TipoActividad,
  fecha,
  horaInicio: hora,
  horaFin: hora,
  lugar: z.string().optional(),
  cupoMaximo: z.number().int().positive(),
  recursos: z.array(z.string()),
  estado: EstadoActividad,
  listaGenerada: z.boolean(), // true tras SRA-1
  observaciones: z.string().optional(), // campo (17) del FR01-01
});

/* ───────── SCA-2 · Mostrar actividades ───────── */
export const FiltroActividades = z.object({
  fecha: fecha.optional(),
  tipo: TipoActividad.optional(),
});
export const ActividadDisponible = Actividad.pick({
  id: true,
  nombre: true,
  tipo: true,
  fecha: true,
  horaInicio: true,
  horaFin: true,
  lugar: true,
  cupoMaximo: true,
}).extend({ cupoDisponible: z.number().int().min(0) });

/* ───────── SRS-2 a SRS-6 · Registro del huésped ───────── */
export const Participante = z.object({
  actividadId: Actividad.shape.id,
  idHabitacion,
  nombre: z.string(),
  asistencia: EstadoAsistencia.default("Pendiente"), // SRS-5, regla 3
  equipo: equipo.default("N/A"),
});
export const SolicitudRegistro = z.object({
  actividadId: Actividad.shape.id,
  idHabitacion,
});
export const RespuestaRegistro = z.discriminatedUnion("resultado", [
  z.object({ resultado: z.literal("confirmada"), participante: Participante }),
  z.object({
    resultado: z.literal("rechazada"),
    codigo: CodigoRechazo,
    mensaje: z.string(),
  }),
]);

/* ───────── SRA-1 · Lista FR01-01 ───────── */
export const FilaFR01 = z.object({
  numero: z.number().int().min(1), // (11)
  idHabitacion, // (12)
  nombre: z.string(), // (13)
  asistencia: EstadoAsistencia, // (14) y (15)
  equipo, // (16)
});
export const ListaFR01 = z.object({
  folio: z.string().regex(/^ACTR-\d{4}-\d{5}$/), // (1)
  fechaElaboracion: fecha, // (2)
  responsable: z.string(), // (3)
  horaElaboracion: horaSeg, // (4)
  actividad: Actividad.pick({
    id: true,
    nombre: true,
    fecha: true,
    horaInicio: true,
    horaFin: true,
    lugar: true,
    cupoMaximo: true,
  }), // (5) a (10)
  monitor: z.string(), // (9)
  participantes: z.array(FilaFR01),
  observaciones: z.string().default("Sin incidencias"), // (17)
});

/* ───────── SRA-2 · Tomar asistencia y formar equipos ───────── */
export const TomarAsistencia = z.object({
  actividadId: Actividad.shape.id,
  asistencias: z
    .array(z.object({ idHabitacion, asistencia: EstadoAsistencia, equipo }))
    .min(1),
  observaciones: z.string().optional(),
});

/* ───────── SRA-4 y SRA-5 · Resultados y envío a Administración ───────── */
export const Ganador = z.object({
  idHabitacion,
  posicion: z.number().int().min(1),
});
export const RegistrarResultados = z.object({
  actividadId: Actividad.shape.id,
  ganadores: z.array(Ganador).min(1, "Registra al menos un ganador"), // SRA-4, regla 3
});
export const Resultado = RegistrarResultados.extend({
  enviado: z.boolean().default(false),
});
export const AcuseAdministracion = z.object({
  actividadId: Actividad.shape.id,
  recibidoEn: z.string().datetime(),
});

/* ───────── Tipos TypeScript ───────── */
export type Recurso = z.infer<typeof Recurso>;
export type ActividadCrear = z.infer<typeof ActividadCrear>;
export type Actividad = z.infer<typeof Actividad>;
export type ActividadDisponible = z.infer<typeof ActividadDisponible>;
export type Participante = z.infer<typeof Participante>;
export type SolicitudRegistro = z.infer<typeof SolicitudRegistro>;
export type RespuestaRegistro = z.infer<typeof RespuestaRegistro>;
export type ListaFR01 = z.infer<typeof ListaFR01>;
export type TomarAsistencia = z.infer<typeof TomarAsistencia>;
export type Resultado = z.infer<typeof Resultado>;
export type AcuseAdministracion = z.infer<typeof AcuseAdministracion>;

/* Conversión con el estado actual de la app (participante.asistencia: boolean | null) */
export const asistenciaDesdeBool = (valor: boolean | null) =>
  (valor === null ? "Pendiente" : valor ? "Asistió" : "No asistió") as z.infer<
    typeof EstadoAsistencia
  >;
export const asistenciaABool = (s: z.infer<typeof EstadoAsistencia>) =>
  s === "Pendiente" ? null : s === "Asistió";
