"use client";
import { useState } from "react";
import { useSel, useStore } from "@/lib/store";
import {
  ActSelect,
  Alert,
  Badge,
  Dialog,
  Icon,
  PageHead,
} from "@/components/ui";
import {
  AcuseAdministracion,
  PremioAdministracion,
  Resultado,
  fechaHoraAhora,
  generarFolioOrigen,
} from "@/lib/schemas";

/** Vista 5 · Enviar ganadores (SRA-4 Registrar resultados de torneo, SRA-5 Enviar a Administración). */
export default function Ganadores() {
  const { actividades, update, toast } = useStore();
  const lista = actividades.filter(
    (actividad) =>
      actividad.tipo === "Torneo" && actividad.estado === "Finalizada"
  );
  const [actividad, setActividadId] = useSel(lista);
  const [error, setError] = useState("");
  const [dialogo, setDialogo] = useState(false);
  if (!actividad) {
    return (
      <>
        <PageHead title="Enviar ganadores" sub="SRA-4 y SRA-5" />
        <div className="card empty">No hay torneos finalizados.</div>
      </>
    );
  }
  const tieneResultados = !!actividad.resultados;
  const primerLugar = actividad.resultados?.find(
    (resultado) => resultado.posicion === 1
  );

  function registrar() {
    const ganadores = actividad!.participantes
      .filter(
        (participante) =>
          participante.asistencia === true && participante.posicion
      )
      .sort(
        (primero, segundo) => (primero.posicion ?? 0) - (segundo.posicion ?? 0)
      );
    if (!ganadores.length)
      return setError("Selecciona el lugar de al menos un participante.");
    const parsed = Resultado.safeParse({
      actividadId: actividad!.id,
      ganadores: ganadores.map((ganador) => ({
        idHabitacion: ganador.idHabitacion,
        posicion: ganador.posicion ?? 0,
        importe: ganador.importe ?? "",
      })),
    });
    if (!parsed.success)
      return setError(
        parsed.error.issues[0]?.message ?? "Datos de los ganadores inválidos."
      );
    update(actividad!.id, (actual) => ({
      ...actual,
      resultados: parsed.data.ganadores.map((ganador, indice) => ({
        idHabitacion: ganador.idHabitacion,
        nombre: ganadores[indice].nombre,
        posicion: ganador.posicion,
        importe: ganador.importe,
      })),
      enviado: parsed.data.enviado,
    }));
    setError("");
    toast("Resultados registrados", "Ya puedes enviarlos a Administración.");
  }
  function enviar() {
    const premio = {
      numero_habitacion: primerLugar?.idHabitacion ?? "",
      nombre_participante: primerLugar?.nombre ?? "",
      tipo_concurso: actividad!.tipo,
      posicion: primerLugar?.posicion ?? 0,
      fecha_hora: fechaHoraAhora(),
      folio_origen: generarFolioOrigen(actividad!.id),
      importe: primerLugar?.importe ?? "",
    };
    const parsed = PremioAdministracion.safeParse(premio);
    if (!parsed.success) {
      setDialogo(false);
      return setError(
        parsed.error.issues[0]?.message ??
          "El premio no cumple el contrato de Administración."
      );
    }
    // TODO SRA-5: POST a process.env.ADMINISTRACION_API_URL con parsed.data y
    // validar la respuesta con RespuestaAdministracion.
    // Sin llamada real (demo): se simula el acuse 201 con el contrato de la API.
    const acuse = AcuseAdministracion.safeParse({
      id_movimiento: Number(parsed.data.folio_origen.slice(-3)),
      id_cuenta: 1,
      area_origen: "GAR",
      folio_origen: parsed.data.folio_origen,
      tipo: "ABONO",
      concepto: `Premio: ${actividad!.nombre}`,
      importe: parsed.data.importe,
      fecha_hora: parsed.data.fecha_hora,
    });
    if (!acuse.success) {
      setDialogo(false);
      return setError("El acuse simulado no cumple el contrato.");
    }
    update(actividad!.id, (actual) => ({
      ...actual,
      enviado: true,
      acuse: acuse.data,
    }));
    setDialogo(false);
    setError("");
    toast(
      "Ganadores enviados",
      `Administración registró ${acuse.data.folio_origen}.`
    );
  }
  return (
    <>
      <PageHead
        title="Enviar ganadores"
        sub="SRA-4 y SRA-5 · Solo torneos finalizados; cada ganador debe haber asistido."
      >
        {!tieneResultados ? (
          <button className="btn d" onClick={registrar}>
            Registrar resultados
          </button>
        ) : (
          !actividad!.enviado && (
            <button className="btn d" onClick={() => setDialogo(true)}>
              <Icon icono="send" />
              Enviar a Administración
            </button>
          )
        )}
      </PageHead>
      <ActSelect list={lista} value={actividad!.id} onChange={setActividadId} />
      <div className="row">
        <Badge tono="success">1 · Finalizada</Badge>
        <Badge tono={tieneResultados ? "success" : "warning"}>
          2 · Resultados {tieneResultados ? "registrados" : "pendientes"}
        </Badge>
        <Badge tono={actividad!.enviado ? "success" : "neutral"}>
          3 · {actividad!.enviado ? "Enviado a Administración" : "Sin enviar"}
        </Badge>
      </div>
      {error && (
        <Alert tono="destructive" titulo="No se puede continuar">
          {error}
        </Alert>
      )}
      {actividad!.enviado && (
        <Alert
          tono="success"
          titulo={
            actividad!.acuse
              ? `Acuse ${actividad!.acuse.folio_origen}`
              : "Enviado"
          }
        >
          {actividad!.acuse ? (
            <>
              Movimiento {actividad!.acuse.id_movimiento} · Cuenta{" "}
              {actividad!.acuse.id_cuenta} · {actividad!.acuse.concepto} ·{" "}
              <span className="mono">{actividad!.acuse.importe}</span>
              <br />
              <span className="mono">{actividad!.acuse.fecha_hora}</span>
            </>
          ) : (
            "Administración recibió las habitaciones ganadoras."
          )}
        </Alert>
      )}
      <div className="card">
        <div className="tw">
          <table>
            {tieneResultados ? (
              <>
                <thead>
                  <tr>
                    <th>Lugar</th>
                    <th>ID de habitación</th>
                    <th>Ganador</th>
                    <th>Importe</th>
                    <th>Envío</th>
                  </tr>
                </thead>
                <tbody>
                  {actividad!.resultados!.map((resultado) => (
                    <tr key={resultado.idHabitacion}>
                      <td className="mono">{resultado.posicion}.º</td>
                      <td className="mono">{resultado.idHabitacion}</td>
                      <td>{resultado.nombre}</td>
                      <td className="mono">{resultado.importe}</td>
                      <td>
                        {resultado.posicion !== 1 ? (
                          <Badge tono="neutral">No se envía</Badge>
                        ) : actividad!.enviado ? (
                          <Badge tono="success">Enviado</Badge>
                        ) : (
                          <Badge tono="warning">Pendiente</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr>
                    <th>ID de habitación</th>
                    <th>Participante con asistencia</th>
                    <th>Lugar</th>
                    <th>Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {actividad!.participantes
                    .map((participante, indice) => ({ participante, indice }))
                    .filter(
                      ({ participante }) => participante.asistencia === true
                    )
                    .map(({ participante, indice }) => (
                      <tr key={participante.idHabitacion}>
                        <td className="mono">{participante.idHabitacion}</td>
                        <td>{participante.nombre}</td>
                        <td>
                          <select
                            className="in"
                            style={{
                              height: 30,
                              width: 90,
                              padding: "0 6px",
                            }}
                            aria-label={`Lugar de ${participante.nombre}`}
                            value={participante.posicion ?? 0}
                            onChange={(evento) =>
                              update(actividad!.id, (actual) => ({
                                ...actual,
                                participantes: actual.participantes.map(
                                  (otroParticipante, j) =>
                                    j === indice
                                      ? {
                                          ...otroParticipante,
                                          posicion: Number(evento.target.value),
                                        }
                                      : otroParticipante
                                ),
                              }))
                            }
                          >
                            <option value={0}>—</option>
                            <option value={1}>1</option>
                            <option value={2}>2</option>
                            <option value={3}>3</option>
                          </select>
                        </td>
                        <td>
                          <input
                            className="in mono"
                            style={{ height: 30, width: 100, padding: "0 6px" }}
                            inputMode="decimal"
                            placeholder="150.25"
                            aria-label={`Importe de ${participante.nombre}`}
                            disabled={!participante.posicion}
                            value={participante.importe ?? ""}
                            onChange={(evento) =>
                              update(actividad!.id, (actual) => ({
                                ...actual,
                                participantes: actual.participantes.map(
                                  (otroParticipante, j) =>
                                    j === indice
                                      ? {
                                          ...otroParticipante,
                                          importe: evento.target.value.replace(
                                            ",",
                                            "."
                                          ),
                                        }
                                      : otroParticipante
                                ),
                              }))
                            }
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </>
            )}
          </table>
        </div>
        <div className="foot">
          <span>Importes con dos decimales (ej. 150.25).</span>
          <span>Solo se envía el premio del 1.º lugar.</span>
        </div>
      </div>
      <Dialog
        open={dialogo}
        onClose={() => setDialogo(false)}
        title="¿Enviar el premio a Administración?"
        sub={`Se enviará el 1.º lugar de ${actividad!.id} (${primerLugar?.nombre ?? "sin ganador"}) por ${primerLugar?.importe ?? "sin importe"} con folio ${generarFolioOrigen(actividad!.id)}. Esta acción no se puede deshacer.`}
        narrow
      >
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn o" onClick={() => setDialogo(false)}>
            Cancelar
          </button>
          <button className="btn d" onClick={enviar}>
            <Icon icono="send" />
            Enviar premio
          </button>
        </div>
      </Dialog>
    </>
  );
}
