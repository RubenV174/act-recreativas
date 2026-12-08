"use client";
import { Suspense, useState } from "react";
import { formatDate, free, hoyISO, useStore } from "@/lib/store";
import { Alert, Badge, Dialog, PageHead } from "@/components/ui";
import { idHabitacion as esquemaHabitacion } from "@/lib/schemas";
import { ErrorApi } from "@/lib/api/client";

type Respuesta =
  | { resultado: "confirmada"; nombre: string }
  | { resultado: "rechazada"; codigo: string; mensaje: string };

/** Vista 2 · Ofrecer actividades (SRS-1 Consultar, SRS-2 Seleccionar, SRS-3 a SRS-6). */
function Contenido() {
  const { actividades, registrarParticipante } = useStore();
  const [tipo, setTipo] = useState("Todos");
  const [registrarId, setRegistrarId] = useState<string | null>(null);
  const [habitacion, setHabitacion] = useState("");
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);
  const [enviando, setEnviando] = useState(false);
  const hoy = hoyISO();
  const disponibles = actividades.filter(
    (actividad) =>
      actividad.estado === "Programada" &&
      actividad.fecha >= hoy &&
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

  async function registrar() {
    if (!seleccionada) return;
    const idHabitacion = habitacion.trim().toUpperCase();
    const validacion = esquemaHabitacion.safeParse(idHabitacion);
    if (!validacion.success) {
      setRespuesta({
        resultado: "rechazada",
        codigo: "R01",
        mensaje: validacion.error.issues[0]?.message ?? "Solicitud inválida.",
      });
      return;
    }
    setEnviando(true);
    try {
      const participante = await registrarParticipante(
        seleccionada.id,
        idHabitacion
      );
      setRespuesta({ resultado: "confirmada", nombre: participante.nombre });
    } catch (fallo) {
      setRespuesta({
        resultado: "rechazada",
        codigo: fallo instanceof ErrorApi ? (fallo.codigo ?? "R01") : "R01",
        mensaje:
          fallo instanceof Error
            ? fallo.message
            : "No fue posible completar el registro.",
      });
    } finally {
      setEnviando(false);
    }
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
              ? `${respuesta.nombre}, te esperamos. Recepción fue notificada.`
              : respuesta.mensaje}
          </Alert>
        )}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn o" onClick={cerrar}>
            Cerrar
          </button>
          <button className="btn d" onClick={registrar} disabled={enviando}>
            {enviando ? "Registrando…" : "Confirmar registro"}
          </button>
        </div>
      </Dialog>
    </>
  );
}

export default function Ofrecer() {
  return (
    <Suspense
      fallback={<div className="card empty">Cargando actividades…</div>}
    >
      <Contenido />
    </Suspense>
  );
}
