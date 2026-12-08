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
import { ResultadosAPI } from "@/lib/schemas";

type Asignacion = { posicion: number; importe: string };

/** Vista 5 · Enviar ganadores (SRA-4 Registrar resultados de torneo, SRA-5 Enviar a Administración). */
export default function Ganadores() {
  const { actividades, guardarResultados, enviarAdministracion, toast } =
    useStore();
  const lista = actividades.filter(
    (actividad) =>
      actividad.tipo === "Torneo" && actividad.estado === "Finalizada"
  );
  const [actividad, setActividadId] = useSel(lista);
  const [asignaciones, setAsignaciones] = useState<{
    id: string;
    valores: Record<string, Asignacion>;
  } | null>(null);
  const [error, setError] = useState<{
    id: string;
    mensaje: string;
  } | null>(null);
  const [dialogo, setDialogo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (!actividad) {
    return (
      <>
        <PageHead title="Enviar ganadores" sub="SRA-4 y SRA-5" />
        <div className="card empty">No hay torneos finalizados.</div>
      </>
    );
  }

  const tieneResultados = (actividad.resultados?.length ?? 0) > 0;
  const primerLugar = actividad.resultados?.find(
    (resultado) => resultado.posicion === 1
  );
  const participantesAsistieron = actividad.participantes.filter(
    (participante) => participante.asistencia === true
  );
  const valores = asignaciones?.id === actividad.id ? asignaciones.valores : {};
  const mensajeError = error?.id === actividad.id ? error.mensaje : "";

  const posicionRepetida = participantesAsistieron.some((participante) => {
    const posicion = valores[participante.idHabitacion]?.posicion;
    return (
      posicion > 1 &&
      participantesAsistieron.some(
        (otroParticipante) =>
          otroParticipante.idHabitacion !== participante.idHabitacion &&
          valores[otroParticipante.idHabitacion]?.posicion === posicion
      )
    );
  });

  const asignar = (habitacion: string, cambios: Partial<Asignacion>) =>
    setAsignaciones((previas) => {
      const base = previas?.id === actividad.id ? previas.valores : {};
      const previa = base[habitacion] ?? { posicion: 0, importe: "" };
      return {
        id: actividad.id,
        valores: { ...base, [habitacion]: { ...previa, ...cambios } },
      };
    });

  async function registrar() {
    const ganadores = participantesAsistieron
      .map((participante) => {
        const asignacion = valores[participante.idHabitacion];
        return {
          id_habitacion: participante.idHabitacion,
          posicion: asignacion?.posicion ?? 0,
          importe: asignacion?.importe ?? "",
        };
      })
      .filter((ganador) => ganador.posicion > 0)
      .sort((primero, segundo) => primero.posicion - segundo.posicion);
    if (posicionRepetida)
      return setError({
        id: actividad!.id,
        mensaje:
          "Solo puede haber un participante por lugar, excepto el primero.",
      });
    if (!ganadores.length)
      return setError({
        id: actividad!.id,
        mensaje: "Selecciona el lugar de al menos un participante.",
      });
    const parsed = ResultadosAPI.safeParse({ ganadores });
    if (!parsed.success)
      return setError({
        id: actividad!.id,
        mensaje:
          parsed.error.issues[0]?.message ??
          "Datos de los ganadores inválidos.",
      });
    setGuardando(true);
    try {
      await guardarResultados(
        actividad!.id,
        parsed.data.ganadores.map((ganador) => ({
          idHabitacion: ganador.id_habitacion,
          posicion: ganador.posicion,
          importe: ganador.importe,
        }))
      );
      setError(null);
      toast("Resultados registrados", "Ya puedes enviarlos a Administración.");
    } catch (fallo) {
      setError({
        id: actividad!.id,
        mensaje:
          fallo instanceof Error
            ? fallo.message
            : "No fue posible registrar los resultados.",
      });
    } finally {
      setGuardando(false);
    }
  }

  async function enviar() {
    setEnviando(true);
    try {
      const acuse = await enviarAdministracion(actividad!.id);
      setDialogo(false);
      setError(null);
      toast(
        "Ganadores enviados",
        `Administración registró ${acuse.folio_origen}.`
      );
    } catch (fallo) {
      setDialogo(false);
      setError({
        id: actividad!.id,
        mensaje:
          fallo instanceof Error
            ? fallo.message
            : "No fue posible enviar el premio.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <PageHead
        title="Enviar ganadores"
        sub="SRA-4 y SRA-5 · Solo torneos finalizados; cada ganador debe haber asistido."
      >
        {!tieneResultados ? (
          <button className="btn d" onClick={registrar} disabled={guardando}>
            {guardando ? "Registrando…" : "Registrar resultados"}
          </button>
        ) : (
          !actividad.enviado && (
            <button className="btn d" onClick={() => setDialogo(true)}>
              <Icon icono="send" />
              Enviar a Administración
            </button>
          )
        )}
      </PageHead>
      <ActSelect list={lista} value={actividad.id} onChange={setActividadId} />
      <div className="row">
        <Badge tono="success">1 · Finalizada</Badge>
        <Badge tono={tieneResultados ? "success" : "warning"}>
          2 · Resultados {tieneResultados ? "registrados" : "pendientes"}
        </Badge>
        <Badge tono={actividad.enviado ? "success" : "neutral"}>
          3 · {actividad.enviado ? "Enviado a Administración" : "Sin enviar"}
        </Badge>
      </div>
      {mensajeError && (
        <Alert tono="destructive" titulo="No se puede continuar">
          {mensajeError}
        </Alert>
      )}
      {actividad.enviado && (
        <Alert
          tono="success"
          titulo={
            actividad.acuse
              ? `Acuse ${actividad.acuse.folio_origen}`
              : "Enviado"
          }
        >
          {actividad.acuse ? (
            <>
              Movimiento {actividad.acuse.id_movimiento} · Cuenta{" "}
              {actividad.acuse.id_cuenta} · {actividad.acuse.concepto} ·{" "}
              <span className="mono">{actividad.acuse.importe}</span>
              <br />
              <span className="mono">{actividad.acuse.fecha_hora}</span>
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
                  {actividad.resultados!.map((resultado) => (
                    <tr key={resultado.idHabitacion}>
                      <td className="mono">{resultado.posicion}.º</td>
                      <td className="mono">{resultado.idHabitacion}</td>
                      <td>{resultado.nombre}</td>
                      <td className="mono">{resultado.importe}</td>
                      <td>
                        {resultado.posicion !== 1 ? (
                          <Badge tono="neutral">No se envía</Badge>
                        ) : actividad.enviado ? (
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
                  {participantesAsistieron.map((participante) => {
                    const asignacion = valores[participante.idHabitacion];
                    const posicionesOcupadas = new Set(
                      participantesAsistieron
                        .filter(
                          (otroParticipante) =>
                            otroParticipante.idHabitacion !==
                            participante.idHabitacion
                        )
                        .map(
                          (otroParticipante) =>
                            valores[otroParticipante.idHabitacion]?.posicion
                        )
                    );
                    return (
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
                            value={
                              valores[participante.idHabitacion]?.posicion ?? 0
                            }
                            onChange={(evento) =>
                              asignar(participante.idHabitacion, {
                                posicion: Number(evento.target.value),
                              })
                            }
                          >
                            <option value={0}>—</option>
                            <option value={1}>1</option>
                            <option
                              value={2}
                              disabled={posicionesOcupadas.has(2)}
                            >
                              2
                            </option>
                            <option
                              value={3}
                              disabled={posicionesOcupadas.has(3)}
                            >
                              3
                            </option>
                          </select>
                        </td>
                        <td>
                          <input
                            className="in mono"
                            style={{ height: 30, width: 100, padding: "0 6px" }}
                            inputMode="decimal"
                            placeholder="150.25"
                            aria-label={`Importe de ${participante.nombre}`}
                            disabled={!asignacion?.posicion}
                            value={asignacion?.importe ?? ""}
                            onChange={(evento) =>
                              asignar(participante.idHabitacion, {
                                importe: evento.target.value.replace(",", "."),
                              })
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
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
        sub={`Se enviará el 1.º lugar de ${actividad.id} (${primerLugar?.nombre ?? "sin ganador"}) por ${primerLugar?.importe ?? "sin importe"}. Esta acción no se puede deshacer.`}
        narrow
      >
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn o" onClick={() => setDialogo(false)}>
            Cancelar
          </button>
          <button className="btn d" onClick={enviar} disabled={enviando}>
            <Icon icono="send" />
            {enviando ? "Enviando…" : "Enviar premio"}
          </button>
        </div>
      </Dialog>
    </>
  );
}
