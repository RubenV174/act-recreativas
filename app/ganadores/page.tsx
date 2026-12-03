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
import { Resultado } from "@/lib/schemas";

/** Vista 5 · Enviar ganadores (SRA-4 Registrar resultados de torneo, SRA-5 Enviar a Administración). */
export default function Ganadores() {
  const { actividades, update, toast } = useStore();
  const lista = actividades.filter(
    (actividad) =>
      actividad.tipo === "Torneo" && actividad.estado === "Finalizada"
  );
  const [actividad, setActividadId] = useSel(lista);
  const [error, setError] = useState(false);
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

  function registrar() {
    const ganadores = actividad!.participantes
      .filter(
        (participante) =>
          participante.asistencia === true && participante.posicion
      )
      .sort(
        (primero, segundo) => (primero.posicion ?? 0) - (segundo.posicion ?? 0)
      );
    if (!ganadores.length) return setError(true);
    const parsed = Resultado.safeParse({
      actividadId: actividad!.id,
      ganadores: ganadores.map((ganador) => ({
        idHabitacion: ganador.idHabitacion,
        posicion: ganador.posicion ?? 0,
      })),
    });
    if (!parsed.success) return setError(true);
    update(actividad!.id, (actual) => ({
      ...actual,
      resultados: parsed.data.ganadores.map((ganador, indice) => ({
        idHabitacion: ganador.idHabitacion,
        nombre: ganadores[indice].nombre,
        posicion: ganador.posicion,
      })),
      enviado: parsed.data.enviado,
    }));
    toast("Resultados registrados", "Ya puedes enviarlos a Administración.");
  }
  function enviar() {
    const parsed = Resultado.safeParse({
      actividadId: actividad!.id,
      ganadores: (actividad!.resultados ?? []).map((resultado) => ({
        idHabitacion: resultado.idHabitacion,
        posicion: resultado.posicion,
      })),
      enviado: true,
    });
    if (parsed.success) {
      update(actividad!.id, (actual) => ({
        ...actual,
        resultados: (actividad!.resultados ?? []).map((resultado) => ({
          idHabitacion: resultado.idHabitacion,
          nombre: resultado.nombre,
          posicion: resultado.posicion,
        })),
        enviado: parsed.data.enviado,
      }));
    }
    setDialogo(false);
    toast("Ganadores enviados", "Administración confirmó la recepción.");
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
        <Alert tono="destructive" titulo="Falta un ganador">
          Selecciona el lugar de al menos un participante.
        </Alert>
      )}
      {actividad!.enviado && (
        <Alert tono="success" titulo="Enviado">
          Administración recibió las habitaciones ganadoras.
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
                    <th>Envío</th>
                  </tr>
                </thead>
                <tbody>
                  {actividad!.resultados!.map((resultado) => (
                    <tr key={resultado.idHabitacion}>
                      <td className="mono">{resultado.posicion}.º</td>
                      <td className="mono">{resultado.idHabitacion}</td>
                      <td>{resultado.nombre}</td>
                      <td>
                        {actividad!.enviado ? (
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
                      </tr>
                    ))}
                </tbody>
              </>
            )}
          </table>
        </div>
        {!tieneResultados && (
          <div className="foot">
            <span>Registra al menos un ganador.</span>
          </div>
        )}
      </div>
      <Dialog
        open={dialogo}
        onClose={() => setDialogo(false)}
        title="¿Enviar ganadores a Administración?"
        sub={`Se enviarán ${actividad!.resultados?.length ?? 0} habitaciones ganadoras de ${actividad!.id} a Administración. Esta acción no se puede deshacer.`}
        narrow
      >
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn o" onClick={() => setDialogo(false)}>
            Cancelar
          </button>
          <button className="btn d" onClick={enviar}>
            <Icon icono="send" />
            Enviar ganadores
          </button>
        </div>
      </Dialog>
    </>
  );
}
