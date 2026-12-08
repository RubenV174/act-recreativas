import {
  asistenciaABool,
  type ActividadAPI,
  type AcuseAdministracion,
  type ParticipanteAPI,
} from "@/lib/schemas";

export type Participante = {
  idHabitacion: string;
  nombre: string;
  equipo: string;
  asistencia: boolean | null;
  posicion?: number;
  importe?: string;
};

export type Lista = {
  folio: string;
  fechaGeneracion: string;
  horaGeneracion: string;
  idResponsable: number;
  responsable: string;
  observaciones: string | null;
  firmaCoordinador: boolean;
};

export type Envio = {
  folioOrigen: string;
  estado: "pendiente" | "enviado" | "error";
  fechaHora: string;
  error: string | null;
  acuse: AcuseAdministracion | null;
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
  lista?: Lista;
  participantes: Participante[];
  resultados?: {
    idHabitacion: string;
    nombre: string;
    posicion: number;
    importe: string;
  }[];
  enviado: boolean;
  acuse?: AcuseAdministracion;
  envio?: Envio;
  monitor: string;
  coordinador: string;
};

export const aParticipante = (dto: ParticipanteAPI): Participante => ({
  idHabitacion: dto.id_habitacion,
  nombre: dto.nombre,
  equipo: dto.num_equipo ? String(dto.num_equipo) : "N/A",
  asistencia: asistenciaABool(dto.asistencia),
});

export const aActividad = (dto: ActividadAPI): Actividad => ({
  id: dto.id,
  nombre: dto.nombre,
  tipo: dto.tipo,
  fecha: dto.fecha_actividad,
  horaInicio: dto.hora_inicio,
  horaFin: dto.hora_fin,
  lugar: dto.lugar,
  cupoMaximo: dto.cupo_maximo,
  estado: dto.estado,
  listaGenerada: dto.lista_generada,
  lista: dto.lista
    ? {
        folio: dto.lista.folio,
        fechaGeneracion: dto.lista.fecha_generacion,
        horaGeneracion: dto.lista.hora_generacion,
        idResponsable: dto.lista.id_responsable,
        responsable: dto.lista.responsable,
        observaciones: dto.lista.observaciones,
        firmaCoordinador: dto.lista.firma_coordinador,
      }
    : undefined,
  participantes: dto.participantes.map(aParticipante),
  resultados: dto.resultados.length
    ? dto.resultados.map((resultado) => ({
        idHabitacion: resultado.id_habitacion,
        nombre: resultado.nombre,
        posicion: resultado.posicion,
        importe: resultado.importe,
      }))
    : undefined,
  enviado: dto.envio?.estado === "enviado",
  acuse: dto.envio?.acuse ?? undefined,
  envio: dto.envio
    ? {
        folioOrigen: dto.envio.folio_origen,
        estado: dto.envio.estado,
        fechaHora: dto.envio.fecha_hora,
        error: dto.envio.error,
        acuse: dto.envio.acuse,
      }
    : undefined,
  monitor: dto.monitor,
  coordinador: dto.coordinador,
});
