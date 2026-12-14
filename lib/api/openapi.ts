import { z } from "zod";
import { createDocument } from "zod-openapi";
import {
  ActividadAPI,
  ActividadActualizarAPI,
  ActividadCrearAPI,
  AsistenciaAPI,
  EnvioAPI,
  ErrorAPI,
  FiltroActividadesAPI,
  HuespedAPI,
  ListaAPI,
  ListaActualizarAPI,
  ParticipanteAPI,
  RegistroParticipanteAPI,
  ResultadosAPI,
  ResultadoAPI,
  UsuarioAPI,
  UsuarioActualizarAPI,
  UsuarioCrearAPI,
  AcuseAdministracion,
  idActividad,
  idHabitacion,
} from "@/lib/schemas";

const contenido = (schema: z.ZodType) => ({
  "application/json": { schema },
});

const respuesta = (description: string, schema: z.ZodType) => ({
  description,
  content: contenido(schema),
});

const error = (description: string) => respuesta(description, ErrorAPI);

const RespuestaActividad = z.object({ actividad: ActividadAPI });
const RespuestaActividades = z.object({
  actividades: z.array(ActividadAPI),
});
const RespuestaParticipantes = z.object({
  participantes: z.array(ParticipanteAPI),
});
const RespuestaRegistro = z.object({
  resultado: z.literal("confirmada"),
  participante: ParticipanteAPI,
});
const RespuestaLista = z.object({ lista: ListaAPI, actividad: ActividadAPI });
const RespuestaResultados = z.object({
  resultados: z.array(ResultadoAPI),
});
const RespuestaEnvio = z.object({
  envio: EnvioAPI,
  acuse: AcuseAdministracion,
});
const RespuestaEnvios = z.object({ envios: z.array(EnvioAPI) });
const RespuestaUsuarios = z.object({
  usuarios: z.array(UsuarioAPI),
});
const RespuestaUsuario = z.object({ usuario: UsuarioAPI });
const RespuestaHuespedes = z.object({
  huespedes: z.array(HuespedAPI),
});
const RespuestaHuesped = z.object({ huesped: HuespedAPI });
const RespuestaSalud = z.object({
  status: z.enum(["ok", "error"]),
  base_datos: z.enum(["ok", "error"]),
  hora: z.string(),
});

const parametroIdActividad = z.object({ id: idActividad });
const parametroParticipante = z.object({
  id: idActividad,
  habitacion: idHabitacion,
});
const parametroUsuario = z.object({
  id: z.number().int().positive(),
});
const parametroHuesped = z.object({ habitacion: idHabitacion });

export const documentoOpenAPI = createDocument({
  openapi: "3.1.0",
  info: {
    title: "API de Actividades Recreativas",
    version: "1.0.0",
    description:
      "API del Hotel Sierra Madre para planificar actividades (SCA), registrar huéspedes (SRS), preparar la lista FR01-01 y tomar asistencia (SRA), y enviar el premio del primer lugar a Administración (SRA-5).",
  },
  tags: [
    { name: "Salud", description: "Estado del servicio" },
    { name: "Actividades", description: "SCA-1 y SCA-2" },
    { name: "Participantes", description: "SRS-2 a SRS-6" },
    { name: "Lista FR01-01", description: "SRA-1" },
    { name: "Asistencia", description: "SRA-2 y SRA-3" },
    { name: "Resultados", description: "SRA-4" },
    { name: "Administración", description: "SRA-5" },
    { name: "Usuarios", description: "Monitores, coordinadores y apoyo" },
    { name: "Huéspedes", description: "Estancias de Recepción (E01)" },
  ],
  paths: {
    "/api/health": {
      get: {
        tags: ["Salud"],
        summary: "Estado del servicio y de la base de datos",
        responses: {
          "200": respuesta("Servicio operativo", RespuestaSalud),
          "503": respuesta("Base de datos no disponible", RespuestaSalud),
        },
      },
    },
    "/api/v1/actividades": {
      get: {
        tags: ["Actividades"],
        summary: "Listar actividades (SCA-2)",
        requestParams: { query: FiltroActividadesAPI },
        responses: {
          "200": respuesta("Actividades encontradas", RespuestaActividades),
          "422": error("Filtros inválidos"),
        },
      },
      post: {
        tags: ["Actividades"],
        summary: "Crear y programar una actividad (SCA-1)",
        requestBody: {
          required: true,
          content: contenido(ActividadCrearAPI),
        },
        responses: {
          "201": respuesta("Actividad creada", RespuestaActividad),
          "422": error("Datos inválidos"),
        },
      },
    },
    "/api/v1/actividades/{id}": {
      get: {
        tags: ["Actividades"],
        summary: "Consultar una actividad completa",
        requestParams: { path: parametroIdActividad },
        responses: {
          "200": respuesta("Actividad encontrada", RespuestaActividad),
          "404": error("Actividad no encontrada"),
        },
      },
      patch: {
        tags: ["Actividades"],
        summary: "Editar una actividad",
        requestParams: { path: parametroIdActividad },
        requestBody: {
          required: true,
          content: contenido(ActividadActualizarAPI),
        },
        responses: {
          "200": respuesta("Actividad actualizada", RespuestaActividad),
          "404": error("Actividad no encontrada"),
          "422": error("Datos inválidos"),
        },
      },
      delete: {
        tags: ["Actividades"],
        summary: "Eliminar una actividad sin dependencias",
        requestParams: { path: parametroIdActividad },
        responses: {
          "204": { description: "Actividad eliminada" },
          "404": error("Actividad no encontrada"),
          "409": error("La actividad tiene dependencias"),
        },
      },
    },
    "/api/v1/actividades/{id}/participantes": {
      get: {
        tags: ["Participantes"],
        summary: "Listar participantes de una actividad",
        requestParams: { path: parametroIdActividad },
        responses: {
          "200": respuesta("Participantes encontrados", RespuestaParticipantes),
          "404": error("Actividad no encontrada"),
        },
      },
      post: {
        tags: ["Participantes"],
        summary: "Registrar un huésped (SRS-2 a SRS-6)",
        requestParams: { path: parametroIdActividad },
        requestBody: {
          required: true,
          content: contenido(RegistroParticipanteAPI),
        },
        responses: {
          "201": respuesta("Registro confirmado", RespuestaRegistro),
          "409": error("R01, R02 o YA_REGISTRADO"),
          "422": error("Datos inválidos"),
        },
      },
    },
    "/api/v1/actividades/{id}/participantes/{habitacion}": {
      delete: {
        tags: ["Participantes"],
        summary: "Dar de baja a un participante",
        requestParams: { path: parametroParticipante },
        responses: {
          "204": { description: "Participante eliminado" },
          "404": error("Participante no encontrado"),
          "409": error("El participante tiene resultados"),
        },
      },
    },
    "/api/v1/actividades/{id}/lista": {
      get: {
        tags: ["Lista FR01-01"],
        summary: "Consultar la lista FR01-01",
        requestParams: { path: parametroIdActividad },
        responses: {
          "200": respuesta("Lista FR01-01", RespuestaLista),
          "404": error("La actividad no tiene lista"),
        },
      },
      post: {
        tags: ["Lista FR01-01"],
        summary: "Generar la lista FR01-01 (SRA-1)",
        requestParams: { path: parametroIdActividad },
        responses: {
          "201": respuesta("Lista generada", RespuestaLista),
          "404": error("Actividad no encontrada"),
          "409": error("Aún no es la fecha del evento"),
        },
      },
      patch: {
        tags: ["Lista FR01-01"],
        summary: "Actualizar observaciones y firma",
        requestParams: { path: parametroIdActividad },
        requestBody: {
          required: true,
          content: contenido(ListaActualizarAPI),
        },
        responses: {
          "200": respuesta("Lista actualizada", RespuestaLista),
          "404": error("La actividad no tiene lista"),
        },
      },
    },
    "/api/v1/actividades/{id}/asistencia": {
      patch: {
        tags: ["Asistencia"],
        summary: "Marcar asistencia y equipos (SRA-2)",
        requestParams: { path: parametroIdActividad },
        requestBody: {
          required: true,
          content: contenido(AsistenciaAPI),
        },
        responses: {
          "200": respuesta("Asistencia registrada", RespuestaActividad),
          "409": error("La lista no existe o la actividad terminó"),
          "422": error("Datos inválidos"),
        },
      },
    },
    "/api/v1/actividades/{id}/finalizar": {
      post: {
        tags: ["Asistencia"],
        summary: "Finalizar la actividad (SRA-3)",
        requestParams: { path: parametroIdActividad },
        responses: {
          "200": respuesta("Actividad finalizada", RespuestaActividad),
          "409": error("Falta lista, participantes o asistencia"),
        },
      },
    },
    "/api/v1/actividades/{id}/resultados": {
      get: {
        tags: ["Resultados"],
        summary: "Consultar resultados",
        requestParams: { path: parametroIdActividad },
        responses: {
          "200": respuesta("Resultados registrados", RespuestaResultados),
          "404": error("Actividad no encontrada"),
        },
      },
      put: {
        tags: ["Resultados"],
        summary: "Registrar resultados del torneo (SRA-4)",
        requestParams: { path: parametroIdActividad },
        requestBody: {
          required: true,
          content: contenido(ResultadosAPI),
        },
        responses: {
          "200": respuesta("Resultados registrados", RespuestaActividad),
          "409": error("El premio ya fue enviado"),
          "422": error("Ganadores inválidos"),
        },
      },
    },
    "/api/v1/actividades/{id}/enviar-administracion": {
      post: {
        tags: ["Administración"],
        summary: "Enviar el premio del primer lugar (SRA-5)",
        requestParams: { path: parametroIdActividad },
        responses: {
          "201": respuesta("Premio enviado", RespuestaEnvio),
          "200": respuesta(
            "Reenvío idempotente: acuse ya registrado",
            RespuestaEnvio
          ),
          "409": error("Envío en curso o datos incompletos"),
          "502": error("Administración devolvió un error"),
          "503": error("Administración no está configurada"),
          "504": error("Administración no respondió a tiempo"),
        },
      },
    },
    "/api/v1/actividades/{id}/envios": {
      get: {
        tags: ["Administración"],
        summary: "Auditoría de envíos de una actividad",
        requestParams: { path: parametroIdActividad },
        responses: {
          "200": respuesta("Envíos registrados", RespuestaEnvios),
          "404": error("Actividad no encontrada"),
        },
      },
    },
    "/api/v1/usuarios": {
      get: {
        tags: ["Usuarios"],
        summary: "Listar usuarios",
        responses: {
          "200": respuesta("Usuarios encontrados", RespuestaUsuarios),
        },
      },
      post: {
        tags: ["Usuarios"],
        summary: "Crear un usuario",
        requestBody: {
          required: true,
          content: contenido(UsuarioCrearAPI),
        },
        responses: {
          "201": respuesta("Usuario creado", RespuestaUsuario),
          "422": error("Datos inválidos"),
        },
      },
    },
    "/api/v1/usuarios/{id}": {
      get: {
        tags: ["Usuarios"],
        summary: "Consultar un usuario",
        requestParams: { path: parametroUsuario },
        responses: {
          "200": respuesta("Usuario encontrado", RespuestaUsuario),
          "404": error("Usuario no encontrado"),
        },
      },
      patch: {
        tags: ["Usuarios"],
        summary: "Actualizar un usuario",
        requestParams: { path: parametroUsuario },
        requestBody: {
          required: true,
          content: contenido(UsuarioActualizarAPI),
        },
        responses: {
          "200": respuesta("Usuario actualizado", RespuestaUsuario),
          "404": error("Usuario no encontrado"),
        },
      },
      delete: {
        tags: ["Usuarios"],
        summary: "Eliminar un usuario sin referencias",
        requestParams: { path: parametroUsuario },
        responses: {
          "204": { description: "Usuario eliminado" },
          "404": error("Usuario no encontrado"),
          "409": error("El usuario tiene actividades o listas"),
        },
      },
    },
    "/api/v1/huespedes": {
      get: {
        tags: ["Huéspedes"],
        summary: "Listar estancias (proxy E01)",
        requestParams: {
          query: z.object({ q: z.string().optional() }),
        },
        responses: {
          "200": respuesta("Estancias encontradas", RespuestaHuespedes),
        },
      },
    },
    "/api/v1/huespedes/{habitacion}": {
      get: {
        tags: ["Huéspedes"],
        summary: "Consultar una estancia (proxy E01)",
        requestParams: { path: parametroHuesped },
        responses: {
          "200": respuesta("Estancia encontrada", RespuestaHuesped),
          "404": error("Estancia no encontrada"),
          "422": error("Formato de habitación inválido"),
        },
      },
    },
    "/api/openapi": {
      get: {
        tags: ["Salud"],
        summary: "Documento OpenAPI 3.1",
        responses: {
          "200": {
            description: "Especificación OpenAPI",
            content: contenido(z.record(z.string(), z.unknown())),
          },
        },
      },
    },
  },
});

export type DocumentoOpenAPI = typeof documentoOpenAPI;
