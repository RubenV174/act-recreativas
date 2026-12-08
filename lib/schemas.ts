import { z } from "zod";

/* ───────── Primitivos ───────── */
/* Número de habitación tal como lo expone la API de estancias. */
export const numeroHabitacion = z
  .string()
  .regex(/^HAB-\d{3}$/, "Formato esperado: HAB-204");
/* FK de participantes y resultados hacia huesped_estancia.numero_habitacion. */
export const idHabitacion = numeroHabitacion;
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

/* ───────── Esquemas de tablas (modelo relacional) ─────────
 * Reflejan las tablas de la base de datos con sus nombres, tipos y
 * longitudes (VARCHAR/CHAR), llaves primarias y foráneas. Las reglas que
 * dependen de otras filas (existencia de la FK, unicidad compuesta) se
 * validan al persistir; aquí solo se declaran las columnas y su dominio.
 */

const idTabla = z
  .number()
  .int("El id debe ser un entero")
  .positive("El id debe ser mayor que cero");

const texto = (max: number, campo: string) =>
  z
    .string()
    .trim()
    .min(1, `${campo} es obligatorio`)
    .max(max, `${campo} admite hasta ${max} caracteres`);

/* Roles de los trabajadores del área recreativa (VARCHAR 30). */
export const RolUsuario = z.enum(["Coordinador", "Monitor", "Apoyo"]);

/* usuarios · PK id */
export const UsuarioTabla = z.object({
  id: idTabla, // PK
  nombre: texto(100, "El nombre"), // VARCHAR(100)
  rol: RolUsuario, // VARCHAR(30)
});

/* huesped_estancia · PK numero_habitacion
 * Datos que expone la API de estancias de Recepción. */
export const HuespedEstanciaTabla = z
  .object({
    numero_habitacion: numeroHabitacion, // PK; VARCHAR(10)
    nombre_huesped: texto(100, "El nombre del huésped"), // VARCHAR(100)
    fecha_entrada: fecha, // DATE
    fecha_salida: fecha, // DATE
  })
  .refine((estancia) => estancia.fecha_salida >= estancia.fecha_entrada, {
    path: ["fecha_salida"],
    message: "La salida no puede ser anterior a la entrada",
  });

/* actividades · PK id · FK id_monitor → usuarios.id, id_coordinador → usuarios.id */
export const ActividadTabla = z
  .object({
    id: idTabla, // PK
    nombre: texto(100, "El nombre"), // VARCHAR(100)
    fecha_actividad: fecha, // DATE
    hora_inicio: hora, // TIME
    hora_fin: hora, // TIME
    lugar: texto(80, "El lugar"), // VARCHAR(80)
    tipo: TipoActividad, // VARCHAR(10)
    cupo_maximo: z
      .number()
      .int()
      .positive("El cupo máximo debe ser mayor que cero"), // INTEGER
    estado: EstadoActividad, // VARCHAR(12)
    fecha_creacion: fecha, // DATE
    id_monitor: idTabla, // FK → usuarios.id
    id_coordinador: idTabla, // FK → usuarios.id
  })
  .refine((actividad) => actividad.hora_fin > actividad.hora_inicio, {
    path: ["hora_fin"],
    message: "El término debe ser posterior al inicio",
  });

/* participantes · PK id · FK id_actividad → actividades.id
 * resultados referencia la pareja (id_actividad, id_habitacion). */
export const ParticipanteTabla = z.object({
  id: idTabla, // PK
  id_actividad: idTabla, // FK → actividades.id
  id_habitacion: idHabitacion, // FK → huesped_estancia.numero_habitacion
  nombre: texto(100, "El nombre"), // VARCHAR(100)
  asistencia: EstadoAsistencia, // VARCHAR(12)
  num_equipo: z.number().int().min(1).max(4).nullable(), // INTEGER; null = N/A
});

/* resultados · PK id · FK id_actividad → actividades.id
 * FK (id_actividad, id_habitacion) → participantes (id_actividad, id_habitacion). */
export const ResultadoTabla = z.object({
  id: idTabla, // PK
  id_actividad: idTabla, // FK → actividades.id
  id_habitacion: idHabitacion, // FK → huesped_estancia.numero_habitacion
  posicion: z.number().int().min(1, "La posición inicia en 1"), // INTEGER
});

/* listas_asistencia · PK folio · FK id_actividad → actividades.id,
 * id_responsable → usuarios.id. folio es CHAR(9). */
export const ListaAsistenciaTabla = z.object({
  folio: z.string().regex(/^[A-Z]{4}-\d{4}$/, "Formato esperado: ACTR-0001"), // CHAR(9)
  id_actividad: idTabla, // FK → actividades.id
  fecha_generacion: fecha, // DATE
  hora_generacion: horaSeg, // TIME
  id_responsable: idTabla, // FK → usuarios.id
  observaciones: z.string().trim().max(500).nullable(), // VARCHAR(500)
  firma_coordinador: z.boolean(), // BOOLEAN
});

/* ───────── SCA-1 · Crear/Programar actividad ───────── */
export const ActividadCrear = z
  .object({
    nombre: z.string().trim().min(1, "El nombre es obligatorio"),
    tipo: TipoActividad,
    fecha,
    horaInicio: hora,
    horaFin: hora,
    lugar: z.string().trim(),
    cupoMaximo: z
      .number()
      .int()
      .positive("El cupo máximo debe ser mayor que cero"),
  })
  .refine((datos) => datos.horaFin > datos.horaInicio, {
    path: ["horaFin"],
    message: "El término debe ser posterior al inicio",
  });

export const Actividad = z.object({
  id: z.string().regex(/^ACT-\d{3,}$/),
  nombre: z.string().length(100),
  fecha: z.date(),
  horaInicio: hora,
  horaFin: hora,
  lugar: z.string().length(80).optional(),
  tipo: TipoActividad,
  cupoMaximo: z.number().int().positive(),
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

/* ───────── SRA-4 · Registrar resultados del torneo ───────── */
export const importePremio = z
  .string()
  .regex(/^\d+\.\d{2}$/, "Importe con dos decimales, ej. 150.25");

export const Ganador = z.object({
  idHabitacion,
  posicion: z.number().int().min(1),
  importe: importePremio, // premio que recibe esta posición
});
export const RegistrarResultados = z
  .object({
    actividadId: Actividad.shape.id,
    ganadores: z.array(Ganador).min(1, "Registra al menos un ganador"), // SRA-4, regla 3
  })
  .refine(
    (datos) => datos.ganadores.some((ganador) => ganador.posicion === 1),
    "Registra el primer lugar: Administración solo recibe ese premio"
  );
export const Resultado = RegistrarResultados.extend({
  enviado: z.boolean().default(false),
});

/* ───────── SRA-5 · Envío del premio a Administración (API externa) ───────── */
/* Cuerpo que espera la API de Administración: un movimiento por ganador. */
export const areaOrigen = z.literal("GAR");
export const folioOrigen = z
  .string()
  .regex(/^GAR-PRUEBA-\d{3}$/, "Formato esperado: GAR-PRUEBA-001");
export const fechaHoraAdministracion = z.iso.datetime({
  offset: true,
  error: "Formato ISO con offset, ej. 2026-11-20T18:00:00-07:00",
});

export const PremioAdministracion = z.object({
  numero_habitacion: numeroHabitacion,
  nombre_participante: texto(100, "El nombre del participante"),
  tipo_concurso: TipoActividad,
  posicion: z.number().int().min(1),
  fecha_hora: fechaHoraAdministracion,
  folio_origen: folioOrigen,
  importe: importePremio,
});

/* Acuse común para 200 (reenvío idéntico) y 201 (movimiento registrado). */
export const AcuseAdministracion = z.object({
  id_movimiento: z.number().int().positive(),
  id_cuenta: z.number().int().positive(),
  area_origen: areaOrigen,
  folio_origen: folioOrigen,
  tipo: z.literal("ABONO"),
  concepto: z.string(),
  importe: importePremio,
  fecha_hora: fechaHoraAdministracion,
});

/* 404, 409 y 503. */
export const ErrorAdministracion = z.object({
  detail: z.string(),
});

/* 422. */
export const ErrorValidacionAdministracion = z.object({
  detail: z.array(
    z.object({
      loc: z.array(z.union([z.string(), z.number()])),
      msg: z.string(),
      type: z.string(),
    })
  ),
});

/* Respuesta completa del endpoint según su código HTTP. */
export const RespuestaAdministracion = z.discriminatedUnion("status", [
  z.object({ status: z.literal(200), body: AcuseAdministracion }),
  z.object({ status: z.literal(201), body: AcuseAdministracion }),
  z.object({ status: z.literal(404), body: ErrorAdministracion }),
  z.object({ status: z.literal(409), body: ErrorAdministracion }),
  z.object({ status: z.literal(422), body: ErrorValidacionAdministracion }),
  z.object({ status: z.literal(503), body: ErrorAdministracion }),
]);

/* Folio determinista por actividad: el reenvío del mismo premio es idempotente. */
export const generarFolioOrigen = (idActividad: string) => {
  const numero = Number(idActividad.replace(/\D/g, ""));
  return `GAR-PRUEBA-${String(numero).padStart(3, "0")}`;
};

/* Fecha/hora del envío con el offset fijo que usa Administración (-07:00). */
export const fechaHoraAhora = (ahora = new Date()) => {
  const local = new Date(ahora.getTime() - 7 * 60 * 60_000);
  return `${local.toISOString().slice(0, 19)}-07:00`;
};

/* ───────── Tipos TypeScript de las tablas ───────── */
export type RolUsuario = z.infer<typeof RolUsuario>;
export type UsuarioTabla = z.infer<typeof UsuarioTabla>;
export type HuespedEstanciaTabla = z.infer<typeof HuespedEstanciaTabla>;
export type ActividadTabla = z.infer<typeof ActividadTabla>;
export type ParticipanteTabla = z.infer<typeof ParticipanteTabla>;
export type ResultadoTabla = z.infer<typeof ResultadoTabla>;
export type ListaAsistenciaTabla = z.infer<typeof ListaAsistenciaTabla>;

/* ───────── Tipos TypeScript ───────── */
export type ActividadCrear = z.infer<typeof ActividadCrear>;
export type Actividad = z.infer<typeof Actividad>;
export type ActividadDisponible = z.infer<typeof ActividadDisponible>;
export type Participante = z.infer<typeof Participante>;
export type SolicitudRegistro = z.infer<typeof SolicitudRegistro>;
export type RespuestaRegistro = z.infer<typeof RespuestaRegistro>;
export type ListaFR01 = z.infer<typeof ListaFR01>;
export type TomarAsistencia = z.infer<typeof TomarAsistencia>;
export type Ganador = z.infer<typeof Ganador>;
export type RegistrarResultados = z.infer<typeof RegistrarResultados>;
export type Resultado = z.infer<typeof Resultado>;
export type PremioAdministracion = z.infer<typeof PremioAdministracion>;
export type AcuseAdministracion = z.infer<typeof AcuseAdministracion>;
export type ErrorAdministracion = z.infer<typeof ErrorAdministracion>;
export type ErrorValidacionAdministracion = z.infer<
  typeof ErrorValidacionAdministracion
>;
export type RespuestaAdministracion = z.infer<typeof RespuestaAdministracion>;

/* Conversión con el estado actual de la app (participante.asistencia: boolean | null) */
export const asistenciaDesdeBool = (valor: boolean | null) =>
  (valor === null ? "Pendiente" : valor ? "Asistió" : "No asistió") as z.infer<
    typeof EstadoAsistencia
  >;
export const asistenciaABool = (s: z.infer<typeof EstadoAsistencia>) =>
  s === "Pendiente" ? null : s === "Asistió";
