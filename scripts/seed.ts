/**
 * Seed de datos de la web (actividades, participantes, listas, resultados…).
 *
 * Las estancias de huéspedes son propiedad de E01 y no viven en la base de la
 * web. Los participantes guardan un snapshot del nombre y la habitación; la
 * validación de la estancia se hace por HTTP al registrar.
 *
 * Si quieres datos de estancias para probar la integración, ejecuta en E01:
 *
 *     uv run python scripts/seed_huespedes.py
 */
import { config } from "dotenv";
import { sql } from "drizzle-orm";
import {
  AcuseAdministracion,
  PremioAdministracion,
  generarFolioOrigen,
} from "../lib/schemas";

config({ path: ".env.local" });
config();

const DIAS = (dias: number) => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().slice(0, 10);
};

type ParticipanteSeed = {
  idHabitacion: string;
  asistencia: "Pendiente" | "Asistió" | "No asistió";
  equipo: number | null;
};

type ActividadSeed = {
  id: string;
  nombre: string;
  tipo: "Torneo" | "Recreativa";
  fecha: string;
  horaInicio: string;
  horaFin: string;
  lugar: string;
  cupoMaximo: number;
  estado: "Programada" | "Finalizada";
  lista: boolean;
  participantes: ParticipanteSeed[];
  resultados?: { idHabitacion: string; posicion: number; importe: string }[];
  enviado?: boolean;
};

const HUESPEDES = [
  ["HAB-204", "Mariana Salcido Ruiz"],
  ["HAB-117", "Jorge Valenzuela"],
  ["HAB-312", "Ana Beltrán"],
  ["HAB-209", "Luis Encinas"],
  ["HAB-405", "Paola Duarte"],
  ["HAB-118", "Rodrigo Félix"],
  ["HAB-221", "Sofía Acuña"],
  ["HAB-330", "Diego Montoya"],
  ["HAB-501", "Camila Ortega"],
  ["HAB-502", "Iván Soto"],
] as const;

const NOMBRE = new Map<string, string>(
  HUESPEDES.map(([habitacion, nombre]) => [habitacion, nombre])
);

const pendiente = (idHabitacion: string): ParticipanteSeed => ({
  idHabitacion,
  asistencia: "Pendiente",
  equipo: null,
});

const asistio = (
  idHabitacion: string,
  equipo: number | null = null
): ParticipanteSeed => ({
  idHabitacion,
  asistencia: "Asistió",
  equipo,
});

const noAsistio = (idHabitacion: string): ParticipanteSeed => ({
  idHabitacion,
  asistencia: "No asistió",
  equipo: null,
});

const ACTIVIDADES: ActividadSeed[] = [
  {
    id: "ACT-012",
    nombre: "Búsqueda del tesoro",
    tipo: "Torneo",
    fecha: DIAS(-11),
    horaInicio: "11:00",
    horaFin: "13:00",
    lugar: "Jardines",
    cupoMaximo: 30,
    estado: "Finalizada",
    lista: true,
    participantes: [
      "HAB-204",
      "HAB-117",
      "HAB-312",
      "HAB-209",
      "HAB-405",
      "HAB-118",
    ].map((habitacion) => asistio(habitacion)),
    resultados: [
      { idHabitacion: "HAB-204", posicion: 1, importe: "150.25" },
      { idHabitacion: "HAB-117", posicion: 2, importe: "75.00" },
    ],
    enviado: true,
  },
  {
    id: "ACT-013",
    nombre: "Noche de trivia",
    tipo: "Torneo",
    fecha: DIAS(-1),
    horaInicio: "21:00",
    horaFin: "23:00",
    lugar: "Salón Sierra",
    cupoMaximo: 40,
    estado: "Finalizada",
    lista: true,
    participantes: [
      asistio("HAB-204", 1),
      asistio("HAB-117", 1),
      asistio("HAB-312", 2),
      noAsistio("HAB-209"),
      asistio("HAB-405", 2),
      asistio("HAB-118", 3),
      asistio("HAB-221", 3),
    ],
  },
  {
    id: "ACT-014",
    nombre: "Torneo de voleibol de playa",
    tipo: "Torneo",
    fecha: DIAS(0),
    horaInicio: "17:00",
    horaFin: "19:00",
    lugar: "Cancha de arena",
    cupoMaximo: 12,
    estado: "Programada",
    lista: false,
    participantes: [
      "HAB-204",
      "HAB-117",
      "HAB-312",
      "HAB-209",
      "HAB-405",
      "HAB-118",
      "HAB-221",
      "HAB-330",
    ].map(pendiente),
  },
  {
    id: "ACT-015",
    nombre: "Clase de yoga al amanecer",
    tipo: "Recreativa",
    fecha: DIAS(1),
    horaInicio: "07:00",
    horaFin: "08:00",
    lugar: "Terraza norte",
    cupoMaximo: 20,
    estado: "Programada",
    lista: false,
    participantes: ["HAB-204", "HAB-117", "HAB-312", "HAB-209", "HAB-405"].map(
      pendiente
    ),
  },
  {
    id: "ACT-016",
    nombre: "Taller de cerámica",
    tipo: "Recreativa",
    fecha: DIAS(2),
    horaInicio: "16:00",
    horaFin: "18:00",
    lugar: "Sala de arte",
    cupoMaximo: 8,
    estado: "Programada",
    lista: false,
    participantes: [
      "HAB-204",
      "HAB-117",
      "HAB-312",
      "HAB-209",
      "HAB-405",
      "HAB-118",
      "HAB-221",
      "HAB-330",
    ].map(pendiente),
  },
];

async function main() {
  const { db } = await import("../lib/db");
  const schema = await import("../lib/db/schema");
  const {
    actividades,
    enviosAdministracion,
    listasAsistencia,
    participantes,
    resultados,
    usuarios,
  } = schema;

  /* Usuarios base */
  let usuariosBase = await db.select().from(usuarios);
  if (usuariosBase.length === 0) {
    usuariosBase = await db
      .insert(usuarios)
      .values([
        { nombre: "Carlos Montaño", rol: "Coordinador" },
        { nombre: "Ernesto Valdez", rol: "Monitor" },
        { nombre: "Lucía Robles", rol: "Apoyo" },
      ])
      .returning();
  }
  const coordinador =
    usuariosBase.find((usuario) => usuario.rol === "Coordinador") ??
    usuariosBase[0];
  const monitor =
    usuariosBase.find((usuario) => usuario.rol === "Monitor") ??
    usuariosBase[0];

  /* Las estancias viven en E01; aquí solo se guardan snapshots. */

  for (const actividad of ACTIVIDADES) {
    await db
      .insert(actividades)
      .values({
        id: actividad.id,
        nombre: actividad.nombre,
        fechaActividad: actividad.fecha,
        horaInicio: actividad.horaInicio,
        horaFin: actividad.horaFin,
        lugar: actividad.lugar,
        tipo: actividad.tipo,
        cupoMaximo: actividad.cupoMaximo,
        estado: actividad.estado,
        fechaCreacion: DIAS(-12),
        idMonitor: monitor.id,
        idCoordinador: coordinador.id,
      })
      .onConflictDoNothing();

    for (const participante of actividad.participantes) {
      const nombre =
        NOMBRE.get(participante.idHabitacion) ?? participante.idHabitacion;
      await db
        .insert(participantes)
        .values({
          idActividad: actividad.id,
          idHabitacion: participante.idHabitacion,
          nombre,
          asistencia: participante.asistencia,
          numEquipo: participante.equipo,
        })
        .onConflictDoNothing();
    }

    if (actividad.lista) {
      await db
        .insert(listasAsistencia)
        .values({
          folio: `ACTR-${new Date().getFullYear()}-${actividad.id.slice(4).padStart(5, "0")}`,
          idActividad: actividad.id,
          fechaGeneracion: actividad.fecha,
          horaGeneracion: "08:30:00",
          idResponsable: coordinador.id,
          observaciones: "Sin incidencias",
          firmaCoordinador: true,
        })
        .onConflictDoNothing();
    }

    for (const resultado of actividad.resultados ?? []) {
      await db
        .insert(resultados)
        .values({
          idActividad: actividad.id,
          idHabitacion: resultado.idHabitacion,
          posicion: resultado.posicion,
          importe: resultado.importe,
        })
        .onConflictDoNothing();
    }

    if (actividad.enviado) {
      const primerLugar = actividad.resultados?.find(
        (resultado) => resultado.posicion === 1
      );
      if (primerLugar) {
        const folioOrigen = generarFolioOrigen(actividad.id);
        const premio = {
          numero_habitacion: primerLugar.idHabitacion,
          nombre_participante:
            NOMBRE.get(primerLugar.idHabitacion) ?? primerLugar.idHabitacion,
          tipo_concurso: actividad.tipo,
          posicion: primerLugar.posicion,
          fecha_hora: `${actividad.fecha}T13:00:00-07:00`,
          folio_origen: folioOrigen,
          importe: primerLugar.importe,
        };
        const acuse = {
          id_movimiento: Number(actividad.id.slice(4)),
          id_cuenta: 1,
          area_origen: "GAR" as const,
          folio_origen: folioOrigen,
          tipo: "ABONO" as const,
          concepto: `Premio: ${actividad.nombre}`,
          importe: primerLugar.importe,
          fecha_hora: premio.fecha_hora,
        };
        PremioAdministracion.parse(premio);
        AcuseAdministracion.parse(acuse);
        await db
          .insert(enviosAdministracion)
          .values({
            idActividad: actividad.id,
            folioOrigen,
            numeroHabitacion: primerLugar.idHabitacion,
            nombreParticipante: premio.nombre_participante,
            tipoConcurso: actividad.tipo,
            posicion: primerLugar.posicion,
            importe: primerLugar.importe,
            fechaHora: premio.fecha_hora,
            payload: premio,
            estado: "enviado",
            idMovimiento: acuse.id_movimiento,
            idCuenta: acuse.id_cuenta,
            acuse,
          })
          .onConflictDoNothing();
      }
    }
  }

  /* La secuencia debe continuar después de ACT-016. */
  await db.execute(
    sql`select setval('actividades_numero_seq', greatest((select max(substring(id from 5)::int) from actividades), 1), true)`
  );

  const resumen = await db.execute(
    sql`select
      (select count(*) from usuarios) as usuarios,
      (select count(*) from actividades) as actividades,
      (select count(*) from participantes) as participantes,
      (select count(*) from resultados) as resultados,
      (select count(*) from envios_administracion) as envios`
  );
  console.log("Seed completado:", resumen.rows[0]);

  const { pool } = await import("../lib/db");
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
