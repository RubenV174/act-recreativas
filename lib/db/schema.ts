import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgSequence,
  pgTable,
  time,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Secuencia para los códigos de actividad ACT-###.
 * El folio FR01 reutiliza el número con cinco posiciones: ACTR-AAAA-00014.
 */
export const actividadesNumeroSeq = pgSequence("actividades_numero_seq", {
  startWith: 1,
});

export const usuarios = pgTable(
  "usuarios",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    nombre: varchar("nombre", { length: 100 }).notNull(),
    rol: varchar("rol", { length: 30 }).notNull(),
  },
  (tabla) => [
    check(
      "usuarios_rol_check",
      sql`${tabla.rol} in ('Coordinador', 'Monitor', 'Apoyo')`
    ),
  ]
);

/** Tabla compartida con E01; E01 es el único que la escribe en producción. */
export const huespedEstancia = pgTable(
  "huesped_estancia",
  {
    numeroHabitacion: varchar("numero_habitacion", { length: 10 }).primaryKey(),
    nombreHuesped: varchar("nombre_huesped", { length: 150 }).notNull(),
    fechaEntrada: date("fecha_entrada", { mode: "string" }).notNull(),
    fechaSalida: date("fecha_salida", { mode: "string" }).notNull(),
  },
  (tabla) => [
    check(
      "huesped_estancia_fechas_check",
      sql`${tabla.fechaSalida} >= ${tabla.fechaEntrada}`
    ),
  ]
);

export const actividades = pgTable(
  "actividades",
  {
    id: varchar("id", { length: 10 })
      .primaryKey()
      .default(
        sql`'ACT-' || lpad(nextval('actividades_numero_seq')::text, 3, '0')`
      ),
    nombre: varchar("nombre", { length: 100 }).notNull(),
    fechaActividad: date("fecha_actividad", { mode: "string" }).notNull(),
    horaInicio: time("hora_inicio").notNull(),
    horaFin: time("hora_fin").notNull(),
    lugar: varchar("lugar", { length: 80 }).notNull(),
    tipo: varchar("tipo", { length: 10 }).notNull(),
    cupoMaximo: integer("cupo_maximo").notNull(),
    estado: varchar("estado", { length: 12 }).notNull().default("Programada"),
    fechaCreacion: date("fecha_creacion", { mode: "string" })
      .notNull()
      .default(sql`current_date`),
    idMonitor: integer("id_monitor")
      .notNull()
      .references(() => usuarios.id),
    idCoordinador: integer("id_coordinador")
      .notNull()
      .references(() => usuarios.id),
  },
  (tabla) => [
    check(
      "actividades_tipo_check",
      sql`${tabla.tipo} in ('Torneo', 'Recreativa')`
    ),
    check(
      "actividades_estado_check",
      sql`${tabla.estado} in ('Programada', 'Finalizada')`
    ),
    check("actividades_cupo_check", sql`${tabla.cupoMaximo} > 0`),
    check(
      "actividades_horario_check",
      sql`${tabla.horaFin} > ${tabla.horaInicio}`
    ),
    index("actividades_fecha_idx").on(tabla.fechaActividad),
    index("actividades_estado_idx").on(tabla.estado),
    index("actividades_tipo_idx").on(tabla.tipo),
  ]
);

export const participantes = pgTable(
  "participantes",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    idActividad: varchar("id_actividad", { length: 10 })
      .notNull()
      .references(() => actividades.id, { onDelete: "cascade" }),
    idHabitacion: varchar("id_habitacion", { length: 10 })
      .notNull()
      .references(() => huespedEstancia.numeroHabitacion),
    nombre: varchar("nombre", { length: 150 }).notNull(),
    asistencia: varchar("asistencia", { length: 12 })
      .notNull()
      .default("Pendiente"),
    numEquipo: integer("num_equipo"),
  },
  (tabla) => [
    unique("participantes_actividad_habitacion_unique").on(
      tabla.idActividad,
      tabla.idHabitacion
    ),
    check(
      "participantes_asistencia_check",
      sql`${tabla.asistencia} in ('Pendiente', 'Asistió', 'No asistió')`
    ),
    check(
      "participantes_equipo_check",
      sql`${tabla.numEquipo} is null or ${tabla.numEquipo} between 1 and 4`
    ),
    index("participantes_actividad_idx").on(tabla.idActividad),
  ]
);

export const resultados = pgTable(
  "resultados",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    idActividad: varchar("id_actividad", { length: 10 }).notNull(),
    idHabitacion: varchar("id_habitacion", { length: 10 }).notNull(),
    posicion: integer("posicion").notNull(),
    importe: numeric("importe", { precision: 10, scale: 2 }).notNull(),
  },
  (tabla) => [
    uniqueIndex("resultados_actividad_posicion_unique")
      .on(tabla.idActividad, tabla.posicion)
      .where(sql`${tabla.posicion} > 1`),
    unique("resultados_actividad_habitacion_unique").on(
      tabla.idActividad,
      tabla.idHabitacion
    ),
    check("resultados_posicion_check", sql`${tabla.posicion} >= 1`),
    check("resultados_importe_check", sql`${tabla.importe} >= 0`),
    foreignKey({
      columns: [tabla.idActividad, tabla.idHabitacion],
      foreignColumns: [participantes.idActividad, participantes.idHabitacion],
      name: "resultados_participante_fk",
    }),
  ]
);

export const listasAsistencia = pgTable(
  "listas_asistencia",
  {
    folio: varchar("folio", { length: 20 }).primaryKey(),
    idActividad: varchar("id_actividad", { length: 10 })
      .notNull()
      .unique()
      .references(() => actividades.id, { onDelete: "cascade" }),
    fechaGeneracion: date("fecha_generacion", { mode: "string" })
      .notNull()
      .default(sql`current_date`),
    horaGeneracion: time("hora_generacion")
      .notNull()
      .default(sql`current_time`),
    idResponsable: integer("id_responsable")
      .notNull()
      .references(() => usuarios.id),
    observaciones: varchar("observaciones", { length: 500 }),
    firmaCoordinador: boolean("firma_coordinador").notNull().default(false),
  },
  (tabla) => [index("listas_asistencia_actividad_idx").on(tabla.idActividad)]
);

export const enviosAdministracion = pgTable(
  "envios_administracion",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    idActividad: varchar("id_actividad", { length: 10 })
      .notNull()
      .references(() => actividades.id, { onDelete: "cascade" }),
    folioOrigen: varchar("folio_origen", { length: 20 }).notNull().unique(),
    numeroHabitacion: varchar("numero_habitacion", { length: 10 })
      .notNull()
      .references(() => huespedEstancia.numeroHabitacion),
    nombreParticipante: varchar("nombre_participante", {
      length: 150,
    }).notNull(),
    tipoConcurso: varchar("tipo_concurso", { length: 10 }).notNull(),
    posicion: integer("posicion").notNull(),
    importe: numeric("importe", { precision: 10, scale: 2 }).notNull(),
    fechaHora: varchar("fecha_hora", { length: 25 }).notNull(),
    payload: jsonb("payload").notNull(),
    estado: varchar("estado", { length: 12 }).notNull().default("pendiente"),
    idMovimiento: integer("id_movimiento"),
    idCuenta: integer("id_cuenta"),
    acuse: jsonb("acuse"),
    error: varchar("error", { length: 1000 }),
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "string",
    })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "string",
    })
      .notNull()
      .defaultNow(),
  },
  (tabla) => [
    check(
      "envios_administracion_estado_check",
      sql`${tabla.estado} in ('pendiente', 'enviado', 'error')`
    ),
    index("envios_administracion_actividad_idx").on(tabla.idActividad),
  ]
);
