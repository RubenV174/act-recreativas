import { and, asc, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  actividades,
  enviosAdministracion,
  listasAsistencia,
  participantes,
  resultados,
  usuarios,
} from "@/lib/db/schema";
import { ApiError, conflicto, noEncontrado } from "@/lib/api/errores";
import {
  AcuseAdministracion,
  PremioAdministracion,
  generarFolioOrigen,
  type ActividadAPI,
  type ActividadActualizarAPI,
  type ActividadCrearAPI,
  type EnvioAPI,
  type HuespedAPI,
  type ListaAPI,
  type ParticipanteAPI,
  type ResultadoAPI,
  type UsuarioAPI,
  type UsuarioActualizarAPI,
  type UsuarioCrearAPI,
} from "@/lib/schemas";
import { enviarPremioExterno } from "@/lib/api/administracion";
import { crearClienteE01 } from "@/lib/api/e01/client";

type ActividadFila = typeof actividades.$inferSelect;
type ParticipanteFila = typeof participantes.$inferSelect;
type ListaFila = typeof listasAsistencia.$inferSelect;
type ResultadoFila = typeof resultados.$inferSelect;
type EnvioFila = typeof enviosAdministracion.$inferSelect;
type UsuarioFila = typeof usuarios.$inferSelect;

export const hoyISO = () => new Date().toISOString().slice(0, 10);
const horaCorta = (hora: string) => hora.slice(0, 5);

/* ───────── Cliente de huéspedes (E01) ───────── */

const MENSAJE_E01_NO_DISPONIBLE =
  "No fue posible contactar al servicio de huéspedes (E01).";

const mensajeDeErrorE01 = (error: unknown): string | null => {
  if (typeof error !== "object" || error === null || !("detail" in error)) {
    return null;
  }
  const detalle = (error as { detail: unknown }).detail;
  if (typeof detalle === "string") return detalle;
  if (Array.isArray(detalle)) {
    const mensajes = detalle
      .map((item) =>
        typeof item === "object" && item !== null && "msg" in item
          ? String((item as { msg: unknown }).msg)
          : String(item)
      )
      .filter(Boolean);
    if (mensajes.length > 0) return mensajes.join("; ");
  }
  return null;
};

/**
 * Traduce un error HTTP de E01 a ApiError. Un 401/403 de E01 es un problema
 * de configuración del servicio (token), no del usuario de la web.
 */
const errorHttpE01 = (
  response: Response,
  error: unknown,
  mensaje: string
): ApiError => {
  if (response.status === 401 || response.status === 403) {
    return new ApiError(
      503,
      "El servicio de huéspedes rechazó la autenticación del servicio.",
      "E01_NO_AUTORIZADO"
    );
  }
  return new ApiError(response.status, mensajeDeErrorE01(error) ?? mensaje);
};

/** Mantiene los ApiError de negocio y convierte fallos de red en 503. */
const errorE01 = (fallo: unknown): ApiError => {
  if (fallo instanceof ApiError) return fallo;
  return new ApiError(503, MENSAJE_E01_NO_DISPONIBLE, "E01_NO_DISPONIBLE");
};

/* ───────── Mapeadores ───────── */

const usuarioDTO = (fila: UsuarioFila): UsuarioAPI => ({
  id: fila.id,
  nombre: fila.nombre,
  rol: fila.rol as UsuarioAPI["rol"],
});

const participanteDTO = (fila: ParticipanteFila): ParticipanteAPI => ({
  id: fila.id,
  id_habitacion: fila.idHabitacion,
  nombre: fila.nombre,
  asistencia: fila.asistencia as ParticipanteAPI["asistencia"],
  num_equipo: fila.numEquipo,
});

const listaDTO = (fila: ListaFila, responsable: string): ListaAPI => ({
  folio: fila.folio,
  fecha_generacion: fila.fechaGeneracion,
  hora_generacion: fila.horaGeneracion,
  id_responsable: fila.idResponsable,
  responsable,
  observaciones: fila.observaciones,
  firma_coordinador: fila.firmaCoordinador,
});

const resultadoDTO = (fila: ResultadoFila, nombre: string): ResultadoAPI => ({
  id_habitacion: fila.idHabitacion,
  nombre,
  posicion: fila.posicion,
  importe: fila.importe,
});

const envioDTO = (fila: EnvioFila): EnvioAPI => {
  const acuse = fila.acuse ? AcuseAdministracion.safeParse(fila.acuse) : null;
  return {
    id: fila.id,
    folio_origen: fila.folioOrigen,
    estado: fila.estado as EnvioAPI["estado"],
    id_movimiento: fila.idMovimiento,
    id_cuenta: fila.idCuenta,
    acuse: acuse?.success ? acuse.data : null,
    error: fila.error,
    fecha_hora: fila.fechaHora,
    created_at: String(fila.createdAt),
    updated_at: String(fila.updatedAt),
  };
};

/* ───────── Consultas de actividades ───────── */

const construirActividades = async (
  filas: ActividadFila[]
): Promise<ActividadAPI[]> => {
  if (filas.length === 0) return [];
  const ids = filas.map((fila) => fila.id);

  const [
    filasParticipantes,
    filasListas,
    filasResultados,
    filasEnvios,
    filasUsuarios,
  ] = await Promise.all([
    db
      .select()
      .from(participantes)
      .where(inArray(participantes.idActividad, ids))
      .orderBy(asc(participantes.id)),
    db
      .select()
      .from(listasAsistencia)
      .where(inArray(listasAsistencia.idActividad, ids)),
    db
      .select()
      .from(resultados)
      .where(inArray(resultados.idActividad, ids))
      .orderBy(asc(resultados.posicion)),
    db
      .select()
      .from(enviosAdministracion)
      .where(inArray(enviosAdministracion.idActividad, ids))
      .orderBy(desc(enviosAdministracion.id)),
    db.select().from(usuarios),
  ]);

  const usuarioPorId = new Map(filasUsuarios.map((fila) => [fila.id, fila]));
  const participantesPorActividad = new Map<string, ParticipanteFila[]>();
  for (const fila of filasParticipantes) {
    const lista = participantesPorActividad.get(fila.idActividad) ?? [];
    lista.push(fila);
    participantesPorActividad.set(fila.idActividad, lista);
  }
  const listaPorActividad = new Map(
    filasListas.map((fila) => [fila.idActividad, fila])
  );
  const resultadosPorActividad = new Map<string, ResultadoFila[]>();
  for (const fila of filasResultados) {
    const lista = resultadosPorActividad.get(fila.idActividad) ?? [];
    lista.push(fila);
    resultadosPorActividad.set(fila.idActividad, lista);
  }
  const envioPorActividad = new Map<string, EnvioFila>();
  for (const fila of filasEnvios) {
    if (!envioPorActividad.has(fila.idActividad)) {
      envioPorActividad.set(fila.idActividad, fila);
    }
  }

  return filas.map((fila) => {
    const monitor = usuarioPorId.get(fila.idMonitor);
    const coordinador = usuarioPorId.get(fila.idCoordinador);
    const filaLista = listaPorActividad.get(fila.id);
    const filaEnvio = envioPorActividad.get(fila.id);
    const participantesActividad = participantesPorActividad.get(fila.id) ?? [];
    const nombres = new Map(
      participantesActividad.map((participante) => [
        participante.idHabitacion,
        participante.nombre,
      ])
    );

    return {
      id: fila.id,
      nombre: fila.nombre,
      fecha_actividad: fila.fechaActividad,
      hora_inicio: horaCorta(fila.horaInicio),
      hora_fin: horaCorta(fila.horaFin),
      lugar: fila.lugar,
      tipo: fila.tipo as ActividadAPI["tipo"],
      cupo_maximo: fila.cupoMaximo,
      estado: fila.estado as ActividadAPI["estado"],
      fecha_creacion: fila.fechaCreacion,
      id_monitor: fila.idMonitor,
      id_coordinador: fila.idCoordinador,
      monitor: monitor?.nombre ?? "Sin monitor",
      coordinador: coordinador?.nombre ?? "Sin coordinador",
      inscritos: participantesActividad.length,
      lista_generada: Boolean(filaLista),
      lista: filaLista
        ? listaDTO(filaLista, coordinador?.nombre ?? "Sin coordinador")
        : null,
      participantes: participantesActividad.map(participanteDTO),
      resultados: (resultadosPorActividad.get(fila.id) ?? []).map((resultado) =>
        resultadoDTO(resultado, nombres.get(resultado.idHabitacion) ?? "")
      ),
      envio: filaEnvio ? envioDTO(filaEnvio) : null,
    };
  });
};

export type FiltrosActividad = {
  fecha?: string;
  tipo?: string;
  estado?: string;
  q?: string;
};

export async function listarActividades(
  filtros: FiltrosActividad = {}
): Promise<ActividadAPI[]> {
  const condiciones = [];
  if (filtros.fecha) {
    condiciones.push(eq(actividades.fechaActividad, filtros.fecha));
  }
  if (filtros.tipo) condiciones.push(eq(actividades.tipo, filtros.tipo));
  if (filtros.estado) condiciones.push(eq(actividades.estado, filtros.estado));
  if (filtros.q) {
    const patron = `%${filtros.q}%`;
    condiciones.push(
      or(ilike(actividades.nombre, patron), ilike(actividades.lugar, patron))
    );
  }

  const filas = await db
    .select()
    .from(actividades)
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(desc(actividades.fechaActividad), desc(actividades.id));

  return construirActividades(filas);
}

export async function obtenerActividad(
  id: string
): Promise<ActividadAPI | null> {
  const filas = await db
    .select()
    .from(actividades)
    .where(eq(actividades.id, id))
    .limit(1);
  const [actividad] = await construirActividades(filas);
  return actividad ?? null;
}

export async function exigirActividad(id: string): Promise<ActividadAPI> {
  const actividad = await obtenerActividad(id);
  if (!actividad) throw noEncontrado(`No existe la actividad ${id}.`);
  return actividad;
}

const resolverResponsables = async (
  idMonitor?: number,
  idCoordinador?: number
) => {
  const filas = await db.select().from(usuarios);
  const monitor = idMonitor
    ? filas.find((fila) => fila.id === idMonitor)
    : (filas.find((fila) => fila.rol === "Monitor") ??
      filas.find((fila) => fila.rol === "Coordinador"));
  const coordinador = idCoordinador
    ? filas.find((fila) => fila.id === idCoordinador)
    : filas.find((fila) => fila.rol === "Coordinador");
  if (!monitor) {
    throw new ApiError(
      422,
      "No hay un monitor disponible; crea un usuario con rol Monitor."
    );
  }
  if (!coordinador) {
    throw new ApiError(
      422,
      "No hay un coordinador disponible; crea un usuario con rol Coordinador."
    );
  }
  return { monitor, coordinador };
};

export async function crearActividad(
  datos: ActividadCrearAPI,
  fechaSistema: string = hoyISO()
): Promise<ActividadAPI> {
  const { monitor, coordinador } = await resolverResponsables(
    datos.id_monitor,
    datos.id_coordinador
  );
  const [fila] = await db
    .insert(actividades)
    .values({
      nombre: datos.nombre,
      fechaActividad: datos.fecha_actividad,
      horaInicio: datos.hora_inicio,
      horaFin: datos.hora_fin,
      lugar: datos.lugar,
      tipo: datos.tipo,
      cupoMaximo: datos.cupo_maximo,
      estado: "Programada",
      fechaCreacion: fechaSistema,
      idMonitor: monitor.id,
      idCoordinador: coordinador.id,
    })
    .returning();
  return exigirActividad(fila.id);
}

export async function actualizarActividad(
  id: string,
  datos: ActividadActualizarAPI
): Promise<ActividadAPI> {
  await exigirActividad(id);
  if (datos.id_monitor || datos.id_coordinador) {
    await resolverResponsables(datos.id_monitor, datos.id_coordinador);
  }
  const cambios: Partial<typeof actividades.$inferInsert> = {};
  if (datos.nombre !== undefined) cambios.nombre = datos.nombre;
  if (datos.tipo !== undefined) cambios.tipo = datos.tipo;
  if (datos.fecha_actividad !== undefined) {
    cambios.fechaActividad = datos.fecha_actividad;
  }
  if (datos.hora_inicio !== undefined) cambios.horaInicio = datos.hora_inicio;
  if (datos.hora_fin !== undefined) cambios.horaFin = datos.hora_fin;
  if (datos.lugar !== undefined) cambios.lugar = datos.lugar;
  if (datos.cupo_maximo !== undefined) cambios.cupoMaximo = datos.cupo_maximo;
  if (datos.id_monitor !== undefined) cambios.idMonitor = datos.id_monitor;
  if (datos.id_coordinador !== undefined) {
    cambios.idCoordinador = datos.id_coordinador;
  }
  if (Object.keys(cambios).length > 0) {
    await db.update(actividades).set(cambios).where(eq(actividades.id, id));
  }
  return exigirActividad(id);
}

export async function eliminarActividad(id: string): Promise<void> {
  await exigirActividad(id);
  const [participantesTotal, listasTotal, resultadosTotal, enviosTotal] =
    await Promise.all([
      db
        .select({ total: count() })
        .from(participantes)
        .where(eq(participantes.idActividad, id)),
      db
        .select({ total: count() })
        .from(listasAsistencia)
        .where(eq(listasAsistencia.idActividad, id)),
      db
        .select({ total: count() })
        .from(resultados)
        .where(eq(resultados.idActividad, id)),
      db
        .select({ total: count() })
        .from(enviosAdministracion)
        .where(eq(enviosAdministracion.idActividad, id)),
    ]);
  const dependencias =
    Number(participantesTotal[0]?.total) +
    Number(listasTotal[0]?.total) +
    Number(resultadosTotal[0]?.total) +
    Number(enviosTotal[0]?.total);
  if (dependencias > 0) {
    throw conflicto(
      "La actividad tiene participantes, lista, resultados o envíos; no se puede eliminar."
    );
  }
  await db.delete(actividades).where(eq(actividades.id, id));
}

/* ───────── Participantes ───────── */

export async function listarParticipantes(
  idActividad: string
): Promise<ParticipanteAPI[]> {
  await exigirActividad(idActividad);
  const filas = await db
    .select()
    .from(participantes)
    .where(eq(participantes.idActividad, idActividad))
    .orderBy(asc(participantes.id));
  return filas.map(participanteDTO);
}

async function validarHuespedEnE01(idHabitacion: string): Promise<HuespedAPI> {
  try {
    return await obtenerHuesped(idHabitacion);
  } catch (fallo) {
    if (fallo instanceof ApiError && fallo.status === 404) {
      throw new ApiError(
        409,
        "No encontramos esa habitación. Las actividades son solo para huéspedes del hotel.",
        "R01"
      );
    }
    throw fallo;
  }
}

export async function registrarParticipante(
  idActividad: string,
  idHabitacion: string
): Promise<ParticipanteAPI> {
  // La estancia se valida contra E01 antes de abrir la transacción: no se
  // retiene un lock de la web mientras Render puede estar despertando.
  const huesped = await validarHuespedEnE01(idHabitacion);

  return db.transaction(async (tx) => {
    const [actividad] = await tx
      .select()
      .from(actividades)
      .where(eq(actividades.id, idActividad))
      .for("update");
    if (!actividad)
      throw noEncontrado(`No existe la actividad ${idActividad}.`);
    if (actividad.estado !== "Programada") {
      throw conflicto("La actividad ya está finalizada.");
    }
    const [existente] = await tx
      .select()
      .from(participantes)
      .where(
        and(
          eq(participantes.idActividad, idActividad),
          eq(participantes.idHabitacion, idHabitacion)
        )
      )
      .limit(1);
    if (existente) {
      throw conflicto(
        `${huesped.nombre_huesped} ya está inscrito en esta actividad.`,
        "YA_REGISTRADO"
      );
    }
    const [conteo] = await tx
      .select({ total: count() })
      .from(participantes)
      .where(eq(participantes.idActividad, idActividad));
    if (Number(conteo?.total ?? 0) >= actividad.cupoMaximo) {
      throw conflicto("La actividad no tiene cupo disponible.", "R02");
    }
    const [fila] = await tx
      .insert(participantes)
      .values({
        idActividad,
        idHabitacion,
        nombre: huesped.nombre_huesped,
        asistencia: "Pendiente",
        numEquipo: null,
      })
      .returning();
    return participanteDTO(fila);
  });
}

export async function eliminarParticipante(
  idActividad: string,
  idHabitacion: string
): Promise<void> {
  await exigirActividad(idActividad);
  const [resultado] = await db
    .select({ total: count() })
    .from(resultados)
    .where(
      and(
        eq(resultados.idActividad, idActividad),
        eq(resultados.idHabitacion, idHabitacion)
      )
    );
  if (Number(resultado?.total ?? 0) > 0) {
    throw conflicto("El participante tiene resultados registrados.");
  }
  const eliminados = await db
    .delete(participantes)
    .where(
      and(
        eq(participantes.idActividad, idActividad),
        eq(participantes.idHabitacion, idHabitacion)
      )
    )
    .returning({ id: participantes.id });
  if (eliminados.length === 0) {
    throw noEncontrado("El participante no está inscrito en esta actividad.");
  }
}

/* ───────── Lista FR01-01 ───────── */

const folioDeActividad = (id: string, fechaSistema: string) =>
  `ACTR-${fechaSistema.slice(0, 4)}-${id.slice(4).padStart(5, "0")}`;

export async function generarLista(
  idActividad: string,
  fechaSistema: string = hoyISO()
): Promise<ListaAPI> {
  return db.transaction(async (tx) => {
    const [actividad] = await tx
      .select()
      .from(actividades)
      .where(eq(actividades.id, idActividad))
      .for("update");
    if (!actividad)
      throw noEncontrado(`No existe la actividad ${idActividad}.`);
    const [existente] = await tx
      .select()
      .from(listasAsistencia)
      .where(eq(listasAsistencia.idActividad, idActividad))
      .limit(1);
    if (existente) {
      const [responsable] = await tx
        .select()
        .from(usuarios)
        .where(eq(usuarios.id, existente.idResponsable))
        .limit(1);
      return listaDTO(existente, responsable?.nombre ?? "Sin coordinador");
    }
    if (actividad.fechaActividad > fechaSistema) {
      throw conflicto(
        `La lista se genera el día del evento (${actividad.fechaActividad}).`
      );
    }
    const [fila] = await tx
      .insert(listasAsistencia)
      .values({
        folio: folioDeActividad(idActividad, fechaSistema),
        idActividad,
        fechaGeneracion: fechaSistema,
        horaGeneracion: new Date().toTimeString().slice(0, 8),
        idResponsable: actividad.idCoordinador,
        observaciones: null,
        firmaCoordinador: false,
      })
      .returning();
    const [responsable] = await tx
      .select()
      .from(usuarios)
      .where(eq(usuarios.id, fila.idResponsable))
      .limit(1);
    return listaDTO(fila, responsable?.nombre ?? "Sin coordinador");
  });
}

export async function obtenerLista(idActividad: string): Promise<ListaAPI> {
  const [fila] = await db
    .select()
    .from(listasAsistencia)
    .where(eq(listasAsistencia.idActividad, idActividad))
    .limit(1);
  if (!fila) throw noEncontrado("La actividad aún no tiene lista FR01.");
  const [responsable] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, fila.idResponsable))
    .limit(1);
  return listaDTO(fila, responsable?.nombre ?? "Sin coordinador");
}

export async function actualizarLista(
  idActividad: string,
  datos: { observaciones?: string | null; firma_coordinador?: boolean }
): Promise<ListaAPI> {
  const cambios: Partial<typeof listasAsistencia.$inferInsert> = {};
  if (datos.observaciones !== undefined) {
    cambios.observaciones = datos.observaciones;
  }
  if (datos.firma_coordinador !== undefined) {
    cambios.firmaCoordinador = datos.firma_coordinador;
  }
  if (Object.keys(cambios).length > 0) {
    const actualizadas = await db
      .update(listasAsistencia)
      .set(cambios)
      .where(eq(listasAsistencia.idActividad, idActividad))
      .returning({ folio: listasAsistencia.folio });
    if (actualizadas.length === 0) {
      throw noEncontrado("La actividad aún no tiene lista FR01.");
    }
  }
  return obtenerLista(idActividad);
}

/* ───────── Asistencia y finalización ───────── */

export async function marcarAsistencia(
  idActividad: string,
  asistencias: {
    id_habitacion: string;
    asistencia: "Pendiente" | "Asistió" | "No asistió";
    num_equipo: number | null;
  }[],
  observaciones?: string
): Promise<ActividadAPI> {
  await db.transaction(async (tx) => {
    const [actividad] = await tx
      .select()
      .from(actividades)
      .where(eq(actividades.id, idActividad))
      .for("update");
    if (!actividad)
      throw noEncontrado(`No existe la actividad ${idActividad}.`);
    if (actividad.estado === "Finalizada") {
      throw conflicto("La actividad ya está finalizada.");
    }
    const [lista] = await tx
      .select()
      .from(listasAsistencia)
      .where(eq(listasAsistencia.idActividad, idActividad))
      .limit(1);
    if (!lista) {
      throw conflicto("Primero genera la lista FR01 de la actividad.");
    }
    const filas = await tx
      .select()
      .from(participantes)
      .where(eq(participantes.idActividad, idActividad));
    const porHabitacion = new Map(
      filas.map((fila) => [fila.idHabitacion, fila])
    );
    for (const asistencia of asistencias) {
      if (!porHabitacion.has(asistencia.id_habitacion)) {
        throw new ApiError(
          422,
          `${asistencia.id_habitacion} no está inscrito en la actividad.`
        );
      }
      await tx
        .update(participantes)
        .set({
          asistencia: asistencia.asistencia,
          numEquipo: asistencia.num_equipo,
        })
        .where(
          and(
            eq(participantes.idActividad, idActividad),
            eq(participantes.idHabitacion, asistencia.id_habitacion)
          )
        );
    }
    if (observaciones !== undefined) {
      await tx
        .update(listasAsistencia)
        .set({ observaciones })
        .where(eq(listasAsistencia.idActividad, idActividad));
    }
  });
  return exigirActividad(idActividad);
}

export async function finalizarActividad(
  idActividad: string
): Promise<ActividadAPI> {
  await db.transaction(async (tx) => {
    const [actividad] = await tx
      .select()
      .from(actividades)
      .where(eq(actividades.id, idActividad))
      .for("update");
    if (!actividad)
      throw noEncontrado(`No existe la actividad ${idActividad}.`);
    if (actividad.estado === "Finalizada") return;
    const [lista] = await tx
      .select()
      .from(listasAsistencia)
      .where(eq(listasAsistencia.idActividad, idActividad))
      .limit(1);
    if (!lista) {
      throw conflicto("Primero genera la lista FR01 de la actividad.");
    }
    const [conteo] = await tx
      .select({ total: count() })
      .from(participantes)
      .where(eq(participantes.idActividad, idActividad));
    if (Number(conteo?.total ?? 0) === 0) {
      throw conflicto("La actividad no tiene participantes.");
    }
    const [pendientes] = await tx
      .select({ total: count() })
      .from(participantes)
      .where(
        and(
          eq(participantes.idActividad, idActividad),
          eq(participantes.asistencia, "Pendiente")
        )
      );
    if (Number(pendientes?.total ?? 0) > 0) {
      throw conflicto(
        `Faltan ${Number(pendientes?.total)} participantes por marcar asistencia.`
      );
    }
    await tx
      .update(actividades)
      .set({ estado: "Finalizada" })
      .where(eq(actividades.id, idActividad));
  });
  return exigirActividad(idActividad);
}

/* ───────── Resultados y Administración ───────── */

export async function listarResultados(
  idActividad: string
): Promise<ResultadoAPI[]> {
  const actividad = await exigirActividad(idActividad);
  return actividad.resultados;
}

export async function guardarResultados(
  idActividad: string,
  ganadores: { id_habitacion: string; posicion: number; importe: string }[]
): Promise<ActividadAPI> {
  await db.transaction(async (tx) => {
    const [actividad] = await tx
      .select()
      .from(actividades)
      .where(eq(actividades.id, idActividad))
      .for("update");
    if (!actividad)
      throw noEncontrado(`No existe la actividad ${idActividad}.`);
    if (actividad.tipo !== "Torneo") {
      throw conflicto("Solo los torneos registran resultados.");
    }
    if (actividad.estado !== "Finalizada") {
      throw conflicto("Finaliza la actividad antes de registrar resultados.");
    }
    const [envio] = await tx
      .select()
      .from(enviosAdministracion)
      .where(eq(enviosAdministracion.idActividad, idActividad))
      .limit(1);
    if (envio?.estado === "enviado") {
      throw conflicto(
        "El premio ya fue enviado a Administración; no se pueden cambiar los resultados."
      );
    }
    const posiciones = new Set<number>();
    const habitaciones = new Set<string>();
    for (const ganador of ganadores) {
      if (ganador.posicion > 1 && posiciones.has(ganador.posicion)) {
        throw new ApiError(
          422,
          `La posición ${ganador.posicion} está repetida.`
        );
      }
      if (habitaciones.has(ganador.id_habitacion)) {
        throw new ApiError(
          422,
          `El participante ${ganador.id_habitacion} está repetido.`
        );
      }
      posiciones.add(ganador.posicion);
      habitaciones.add(ganador.id_habitacion);
      const [participante] = await tx
        .select()
        .from(participantes)
        .where(
          and(
            eq(participantes.idActividad, idActividad),
            eq(participantes.idHabitacion, ganador.id_habitacion)
          )
        )
        .limit(1);
      if (!participante) {
        throw new ApiError(
          422,
          `${ganador.id_habitacion} no está inscrito en la actividad.`
        );
      }
      if (participante.asistencia !== "Asistió") {
        throw new ApiError(
          422,
          `${ganador.id_habitacion} no tiene asistencia confirmada.`
        );
      }
    }
    await tx.delete(resultados).where(eq(resultados.idActividad, idActividad));
    for (const ganador of ganadores) {
      await tx.insert(resultados).values({
        idActividad,
        idHabitacion: ganador.id_habitacion,
        posicion: ganador.posicion,
        importe: ganador.importe,
      });
    }
  });
  return exigirActividad(idActividad);
}

export type ResultadoEnvio = {
  envio: EnvioAPI;
  acuse: AcuseAdministracion;
  status: 200 | 201;
};

/* Fecha simulada del sistema con la hora real en el offset de Administración. */
const fechaHoraDeSistema = (fechaSistema: string) => {
  const ahora = new Date(Date.now() - 7 * 60 * 60_000);
  return `${fechaSistema}T${ahora.toISOString().slice(11, 19)}-07:00`;
};

export async function enviarAdministracion(
  idActividad: string,
  fechaSistema: string = hoyISO()
): Promise<ResultadoEnvio> {
  const actividad = await exigirActividad(idActividad);
  if (actividad.tipo !== "Torneo") {
    throw conflicto("Solo los torneos envían premios a Administración.");
  }
  if (actividad.estado !== "Finalizada") {
    throw conflicto("Finaliza la actividad antes de enviar el premio.");
  }
  const primerLugar = actividad.resultados.find(
    (resultado) => resultado.posicion === 1
  );
  if (!primerLugar) {
    throw conflicto("Registra el primer lugar antes de enviar el premio.");
  }

  let [envioFila] = await db
    .select()
    .from(enviosAdministracion)
    .where(eq(enviosAdministracion.idActividad, idActividad))
    .orderBy(desc(enviosAdministracion.id))
    .limit(1);

  if (envioFila?.estado === "enviado") {
    const acuse = envioFila.acuse
      ? AcuseAdministracion.safeParse(envioFila.acuse)
      : null;
    if (!acuse?.success) {
      throw new ApiError(
        500,
        "El envío figura como enviado pero no tiene un acuse válido."
      );
    }
    return { envio: envioDTO(envioFila), acuse: acuse.data, status: 200 };
  }

  if (envioFila?.estado === "pendiente") {
    throw conflicto(
      "Hay un envío en curso para esta actividad. Intenta de nuevo."
    );
  }

  let premio: PremioAdministracion;
  if (envioFila?.estado === "error") {
    const payload = PremioAdministracion.safeParse(envioFila.payload);
    if (!payload.success) {
      throw new ApiError(500, "El envío anterior tiene un payload inválido.");
    }
    premio = payload.data;
  } else {
    premio = PremioAdministracion.parse({
      numero_habitacion: primerLugar.id_habitacion,
      nombre_participante: primerLugar.nombre,
      tipo_concurso: actividad.tipo,
      posicion: primerLugar.posicion,
      fecha_hora: fechaHoraDeSistema(fechaSistema),
      folio_origen: generarFolioOrigen(idActividad),
      importe: primerLugar.importe,
    });
    [envioFila] = await db
      .insert(enviosAdministracion)
      .values({
        idActividad,
        folioOrigen: premio.folio_origen,
        numeroHabitacion: premio.numero_habitacion,
        nombreParticipante: premio.nombre_participante,
        tipoConcurso: premio.tipo_concurso,
        posicion: premio.posicion,
        importe: premio.importe,
        fechaHora: premio.fecha_hora,
        payload: premio,
        estado: "pendiente",
      })
      .returning();
  }

  try {
    const { acuse } = await enviarPremioExterno(premio, actividad.nombre);
    const [actualizado] = await db
      .update(enviosAdministracion)
      .set({
        estado: "enviado",
        idMovimiento: acuse.id_movimiento,
        idCuenta: acuse.id_cuenta,
        acuse,
        error: null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(enviosAdministracion.id, envioFila.id))
      .returning();
    return { envio: envioDTO(actualizado), acuse, status: 201 };
  } catch (error) {
    const mensaje =
      error instanceof Error
        ? error.message
        : "Error desconocido de Administración.";
    await db
      .update(enviosAdministracion)
      .set({
        estado: "error",
        error: mensaje.slice(0, 1000),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(enviosAdministracion.id, envioFila.id));
    throw error;
  }
}

export async function listarEnvios(idActividad: string): Promise<EnvioAPI[]> {
  await exigirActividad(idActividad);
  const filas = await db
    .select()
    .from(enviosAdministracion)
    .where(eq(enviosAdministracion.idActividad, idActividad))
    .orderBy(desc(enviosAdministracion.id));
  return filas.map(envioDTO);
}

/* ───────── Usuarios y huéspedes ───────── */

export async function listarUsuarios(): Promise<UsuarioAPI[]> {
  const filas = await db.select().from(usuarios).orderBy(asc(usuarios.id));
  return filas.map(usuarioDTO);
}

export async function obtenerUsuario(id: number): Promise<UsuarioAPI> {
  const [fila] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, id))
    .limit(1);
  if (!fila) throw noEncontrado(`No existe el usuario ${id}.`);
  return usuarioDTO(fila);
}

export async function crearUsuario(
  datos: UsuarioCrearAPI
): Promise<UsuarioAPI> {
  const [fila] = await db.insert(usuarios).values(datos).returning();
  return usuarioDTO(fila);
}

export async function actualizarUsuario(
  id: number,
  datos: UsuarioActualizarAPI
): Promise<UsuarioAPI> {
  if (Object.keys(datos).length > 0) {
    const filas = await db
      .update(usuarios)
      .set(datos)
      .where(eq(usuarios.id, id))
      .returning();
    if (filas.length === 0) throw noEncontrado(`No existe el usuario ${id}.`);
    return usuarioDTO(filas[0]);
  }
  return obtenerUsuario(id);
}

export async function eliminarUsuario(id: number): Promise<void> {
  await obtenerUsuario(id);
  const [monitor] = await db
    .select({ total: count() })
    .from(actividades)
    .where(eq(actividades.idMonitor, id));
  const [coordinador] = await db
    .select({ total: count() })
    .from(actividades)
    .where(eq(actividades.idCoordinador, id));
  const [responsable] = await db
    .select({ total: count() })
    .from(listasAsistencia)
    .where(eq(listasAsistencia.idResponsable, id));
  if (
    Number(monitor?.total ?? 0) +
      Number(coordinador?.total ?? 0) +
      Number(responsable?.total ?? 0) >
    0
  ) {
    throw conflicto("El usuario tiene actividades o listas asignadas.");
  }
  await db.delete(usuarios).where(eq(usuarios.id, id));
}

export async function listarHuespedes(q?: string): Promise<HuespedAPI[]> {
  try {
    const { data, error, response } = await crearClienteE01().GET(
      "/api/actividades/huespedes",
      q ? { params: { query: { q } } } : {}
    );
    if (response.ok && data) return data;
    throw errorHttpE01(
      response,
      error,
      "No fue posible consultar las estancias de huéspedes."
    );
  } catch (fallo) {
    throw errorE01(fallo);
  }
}

export async function obtenerHuesped(
  numeroHabitacion: string
): Promise<HuespedAPI> {
  try {
    const { data, error, response } = await crearClienteE01().GET(
      "/api/actividades/huespedes/{numero_habitacion}",
      { params: { path: { numero_habitacion: numeroHabitacion } } }
    );
    if (response.ok && data) return data;
    if (response.status === 404) {
      throw noEncontrado(`No existe la estancia ${numeroHabitacion}.`);
    }
    throw errorHttpE01(
      response,
      error,
      `No fue posible consultar la estancia ${numeroHabitacion}.`
    );
  } catch (fallo) {
    throw errorE01(fallo);
  }
}

export async function verificarBaseDeDatos(): Promise<boolean> {
  try {
    await db.select().from(usuarios).limit(1);
    return true;
  } catch {
    return false;
  }
}
