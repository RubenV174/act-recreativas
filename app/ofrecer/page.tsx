"use client";
import { useState } from "react";
import {
  HOY,
  REGISTRO_HUESPEDES,
  formatDate,
  free,
  useStore,
} from "@/lib/store";
import { Alert, Badge, Dialog, PageHead } from "@/components/ui";
import {
  Participante,
  RespuestaRegistro,
  SolicitudRegistro,
} from "@/lib/schemas";

/** Vista 2 · Ofrecer actividades (SRS-1 Consultar, SRS-2 Seleccionar, SRS-3 a SRS-6). */
export default function Ofrecer() {
  const { actividades, update } = useStore();
  const [tipo, setTipo] = useState("Todos");
  const [registrarId, setRegistrarId] = useState<string | null>(null);
  const [habitacion, setHabitacion] = useState("");
  const [respuesta, setRespuesta] = useState<RespuestaRegistro | null>(null);
  const disponibles = actividades.filter(
    (actividad) =>
      actividad.estado === "Programada" &&
      actividad.fecha >= HOY &&
      (tipo === "Todos" || actividad.tipo === tipo)
  );
  const seleccionada = actividades.find(
    (actividad) => actividad.id === registrarId
  );

  const cerrar = () => {
    setRegistrarId(null);
    setHabitacion("");
    setRespuesta(null);
  };
  function registrar() {
    if (!seleccionada) return;
    const idHabitacion = habitacion.trim().toUpperCase();
    const solicitud = SolicitudRegistro.safeParse({
      actividadId: seleccionada.id,
      idHabitacion,
    });
    if (!solicitud.success) {
      setRespuesta({
        resultado: "rechazada",
        codigo: "R01",
        mensaje: solicitud.error.issues[0]?.message ?? "Solicitud inválida.",
      });
      return;
    }
    const participante: Participante = {
      actividadId: solicitud.data.actividadId,
      idHabitacion: solicitud.data.idHabitacion,
      nombre: REGISTRO_HUESPEDES[idHabitacion] ?? "",
      asistencia: "Pendiente",
      equipo: "N/A",
    };
    if (!REGISTRO_HUESPEDES[idHabitacion])
      return setRespuesta({
        resultado: "rechazada",
        codigo: "R01",
        mensaje:
          "No encontramos esa habitación. Las actividades son solo para huéspedes del hotel.",
      });
    if (free(seleccionada) <= 0)
      return setRespuesta({
        resultado: "rechazada",
        codigo: "R02",
        mensaje: "La actividad no tiene cupo disponible.",
      });
    if (
      seleccionada.participantes.some(
        (participante) => participante.idHabitacion === idHabitacion
      )
    )
      return setRespuesta({
        resultado: "rechazada",
        codigo: "YA_REGISTRADO",
        mensaje: `${REGISTRO_HUESPEDES[idHabitacion]} ya está inscrito en esta actividad.`,
      });
    update(seleccionada.id, (actividad) => ({
      ...actividad,
      participantes: [
        ...actividad.participantes,
        {
          idHabitacion,
          nombre: REGISTRO_HUESPEDES[idHabitacion],
          equipo: "N/A",
          asistencia: null,
        },
      ],
    }));
    setRespuesta({ resultado: "confirmada", participante });
  }
  return (
    <>
      <PageHead
        title="Actividades para huéspedes"
        sub="Elige una actividad y regístrate con tu habitación."
      >
        <div className="f">
          <label htmlFor="ftipo" className="sub" style={{ fontWeight: 400 }}>
            Tipo
          </label>
          <select
            id="ftipo"
            className="in"
            style={{ width: 160 }}
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value)}
          >
            {["Todos", "Torneo", "Recreativa"].map((opcion) => (
              <option key={opcion}>{opcion}</option>
            ))}
          </select>
        </div>
      </PageHead>
      <Alert tono="info" titulo="Solo para huéspedes">
        Las actividades son exclusivas para clientes del hotel.
      </Alert>
      <div className="ag">
        {disponibles.map((actividad) => (
          <div key={actividad.id} className="card ac">
            <div className="row sp">
              <Badge tono={actividad.tipo === "Torneo" ? "brand" : "neutral"}>
                {actividad.tipo}
              </Badge>
              {free(actividad) <= 0 ? (
                <Badge tono="destructive">Cupo lleno</Badge>
              ) : (
                <Badge tono="success">{free(actividad)} lugares</Badge>
              )}
            </div>
            <h3>{actividad.nombre}</h3>
            <p className="sub">
              {formatDate(actividad.fecha)} ·{" "}
              <span className="mono">
                {actividad.horaInicio}–{actividad.horaFin}
              </span>
              <br />
              {actividad.lugar}
            </p>
            <div>
              <div className="bar">
                <i
                  style={{
                    width: `${(actividad.participantes.length / actividad.cupoMaximo) * 100}%`,
                  }}
                />
              </div>
              <small className="sub">
                {actividad.participantes.length} de {actividad.cupoMaximo}{" "}
                inscritos
              </small>
            </div>
            <button
              className="btn d"
              onClick={() => setRegistrarId(actividad.id)}
            >
              Registrarme
            </button>
          </div>
        ))}
      </div>
      {!disponibles.length && (
        <div className="card empty">
          No hay actividades programadas con este filtro.
        </div>
      )}
      <Dialog
        open={!!seleccionada}
        onClose={cerrar}
        title="Registrarme en la actividad"
        sub={seleccionada?.nombre}
        narrow
      >
        <div className="f">
          <label htmlFor="rh">ID de habitación</label>
          <input
            id="rh"
            className="in mono"
            placeholder="HAB-501"
            value={habitacion}
            onChange={(evento) => setHabitacion(evento.target.value)}
          />
          <small>
            Demo: HAB-501 y HAB-502 son huéspedes registrados; cualquier otro ID
            se rechaza (R01).
          </small>
        </div>
        {respuesta && (
          <Alert
            tono={
              respuesta.resultado === "confirmada" ? "success" : "destructive"
            }
            titulo={
              respuesta.resultado === "confirmada"
                ? "Registro confirmado"
                : respuesta.codigo
            }
          >
            {respuesta.resultado === "confirmada"
              ? `${respuesta.participante.nombre}, te esperamos. Recepción fue notificada.`
              : respuesta.mensaje}
          </Alert>
        )}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn o" onClick={cerrar}>
            Cerrar
          </button>
          <button className="btn d" onClick={registrar}>
            Confirmar registro
          </button>
        </div>
      </Dialog>
    </>
  );
}
