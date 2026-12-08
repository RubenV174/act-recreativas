"use client";
import { useState, type ReactNode } from "react";
import {
  formatDate,
  folio,
  useStore,
  type Actividad,
  type Participante,
} from "@/lib/store";
import { Badge, Icon } from "./ui";
import { EstadoAsistencia } from "@/lib/schemas";
import { z } from "zod";

const Campo = ({
  numero,
  etiqueta,
  children,
}: {
  numero: number;
  etiqueta: string;
  children: ReactNode;
}) => (
  <div className="fg">
    <span>
      {etiqueta} <em>({numero})</em>
    </span>
    <b>{children}</b>
  </div>
);
const Numero = ({ numero }: { numero: number }) => (
  <em style={{ font: "400 11px var(--font-mono)", fontStyle: "normal" }}>
    ({numero})
  </em>
);

/** Formato FR01-01. take=true permite marcar asistencia, equipos y observaciones. */
export default function Fr01({
  actividad,
  take,
}: {
  actividad: Actividad;
  take: boolean;
}) {
  const { guardarObservaciones, marcarAsistencia } = useStore();
  const lock = !take || actividad.estado === "Finalizada";
  const participantes = actividad.participantes;
  const observacionesGuardadas = actividad.lista?.observaciones ?? "";
  const [borrador, setBorrador] = useState<{
    id: string;
    valor: string;
  } | null>(null);
  const observaciones =
    borrador?.id === actividad.id ? borrador.valor : observacionesGuardadas;

  const asistieron = participantes.filter(
    (participante) => participante.asistencia === true
  ).length;
  const noAsistieron = participantes.filter(
    (participante) => participante.asistencia === false
  ).length;
  const marcar = (indice: number, cambios: Partial<Participante>) => {
    const proximos = participantes.map((participante, posicionLista) =>
      posicionLista === indice ? { ...participante, ...cambios } : participante
    );
    const asistencias = proximos.map((participante) => ({
      idHabitacion: participante.idHabitacion,
      asistencia: (participante.asistencia === null
        ? "Pendiente"
        : participante.asistencia
          ? "Asistió"
          : "No asistió") as z.infer<typeof EstadoAsistencia>,
      equipo: participante.equipo,
    }));
    void marcarAsistencia(actividad.id, asistencias).catch(() => {
      /* el store conserva el mensaje de error y recarga el estado */
    });
  };

  return (
    <div className="card fr">
      <div className="frh">
        <small>SIERRA MADRE HOTEL RESORT – Actividades Recreativas</small>
        <h2>LISTA DE PARTICIPANTES Y CONTROL DE ASISTENCIA</h2>
        <Badge tono="brand">CÓDIGO: FR01-01</Badge>
      </div>
      <section>
        <div className="fs">Datos de control</div>
        <div className="fgrid">
          <Campo numero={1} etiqueta="No. folio">
            <span
              style={{
                font: "400 13px var(--font-mono)",
                textTransform: "none",
              }}
            >
              {folio(actividad)}
            </span>
          </Campo>
          <Campo numero={2} etiqueta="Fecha">
            {formatDate(actividad.lista?.fechaGeneracion ?? actividad.fecha)}
          </Campo>
          <Campo numero={3} etiqueta="Responsable">
            {actividad.lista?.responsable ?? actividad.coordinador}
          </Campo>
          <Campo numero={4} etiqueta="Hora">
            {actividad.lista?.horaGeneracion ?? "—"}
          </Campo>
        </div>
      </section>
      <section>
        <div className="fs">Datos de la actividad</div>
        <div className="fgrid">
          <Campo numero={5} etiqueta="Nombre de la actividad">
            {actividad.nombre}
          </Campo>
          <Campo numero={6} etiqueta="Fecha de la actividad">
            {formatDate(actividad.fecha)}
          </Campo>
          <Campo numero={7} etiqueta="Horario">
            {actividad.horaInicio}–{actividad.horaFin}
          </Campo>
          <Campo numero={8} etiqueta="Lugar">
            {actividad.lugar}
          </Campo>
          <Campo numero={9} etiqueta="Monitor responsable">
            {actividad.monitor}
          </Campo>
          <Campo numero={10} etiqueta="Cupo / grupo">
            {actividad.cupoMaximo} personas
          </Campo>
        </div>
      </section>
      <section>
        <div className="fs">Listado de participantes</div>
        <div
          className="tw"
          style={{ marginTop: 12, border: "1px solid var(--border)" }}
        >
          <table>
            <thead>
              <tr>
                <th>
                  N.º <Numero numero={11} />
                </th>
                <th>
                  ID de habitación <Numero numero={12} />
                </th>
                <th>
                  Nombre del participante <Numero numero={13} />
                </th>
                <th className="c">
                  Asistió <Numero numero={14} />
                </th>
                <th className="c">
                  No asistió <Numero numero={15} />
                </th>
                <th>
                  N.º de equipo <Numero numero={16} />
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from(
                { length: Math.max(14, participantes.length) },
                (_, indiceFila) => {
                  const participante = participantes[indiceFila];
                  if (!participante)
                    return (
                      <tr key={indiceFila}>
                        <td className="mono">{indiceFila + 1}</td>
                        <td />
                        <td />
                        <td />
                        <td />
                        <td />
                      </tr>
                    );
                  return (
                    <tr key={participante.idHabitacion}>
                      <td className="mono">{indiceFila + 1}</td>
                      <td className="mono">{participante.idHabitacion}</td>
                      <td>{participante.nombre}</td>
                      <td className="c">
                        <button
                          className={`chk ${participante.asistencia === true ? "on" : ""}`}
                          disabled={lock}
                          role="checkbox"
                          aria-checked={participante.asistencia === true}
                          aria-label={`Asistió: ${participante.nombre}`}
                          onClick={() =>
                            marcar(indiceFila, {
                              asistencia:
                                participante.asistencia === true ? null : true,
                            })
                          }
                        >
                          {participante.asistencia === true && (
                            <Icon icono="check" size={14} />
                          )}
                        </button>
                      </td>
                      <td className="c">
                        <button
                          className={`chk ${participante.asistencia === false ? "on" : ""}`}
                          disabled={lock}
                          role="checkbox"
                          aria-checked={participante.asistencia === false}
                          aria-label={`No asistió: ${participante.nombre}`}
                          onClick={() =>
                            marcar(indiceFila, {
                              asistencia:
                                participante.asistencia === false
                                  ? null
                                  : false,
                            })
                          }
                        >
                          {participante.asistencia === false && (
                            <Icon icono="check" size={14} />
                          )}
                        </button>
                      </td>
                      <td className="mono">
                        {lock ? (
                          participante.equipo
                        ) : (
                          <select
                            className="in"
                            style={{ height: 30, width: 76, padding: "0 6px" }}
                            value={participante.equipo}
                            aria-label={`Equipo de ${participante.nombre}`}
                            onChange={(evento) =>
                              marcar(indiceFila, {
                                equipo: evento.target.value,
                              })
                            }
                          >
                            {["N/A", "1", "2", "3", "4"].map((opcion) => (
                              <option key={opcion}>{opcion}</option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                }
              )}
            </tbody>
          </table>
        </div>
        <p className="sub" style={{ fontSize: 13, marginTop: 8 }}>
          {asistieron} asistieron · {noAsistieron} no asistieron ·{" "}
          {participantes.length - asistieron - noAsistieron} pendientes. Solo
          una opción por participante.
        </p>
      </section>
      <section>
        <div className="fs">
          Incidencias / observaciones generales <Numero numero={17} />
        </div>
        <textarea
          className="in"
          rows={3}
          disabled={lock}
          placeholder="Sin incidencias"
          style={{ height: "auto", padding: "8px 12px", marginTop: 12 }}
          value={observaciones}
          onChange={(evento) =>
            setBorrador({ id: actividad.id, valor: evento.target.value })
          }
          onBlur={() => {
            if (observaciones !== observacionesGuardadas) {
              void guardarObservaciones(actividad.id, observaciones).catch(
                () => {
                  /* el store conserva el mensaje de error y recarga el estado */
                }
              );
            }
          }}
        />
      </section>
      <section style={{ textAlign: "center" }}>
        <div className="sig" />
        <div className="fs" style={{ border: 0, marginTop: 6 }}>
          Firma de coordinador recreativo <Numero numero={18} />
        </div>
      </section>
      <div className="frf">
        <span>FR01-01 – Lista de Participantes y Control de Asistencia</span>
        <span>Página 1 de 1</span>
      </div>
    </div>
  );
}
