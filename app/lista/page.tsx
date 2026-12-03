"use client";
import Link from "next/link";
import { HOY, formatDate, useSel, useStore } from "@/lib/store";
import { ActSelect, Alert, PageHead } from "@/components/ui";
import Fr01 from "@/components/Fr01";

/** Vista 3 · Preparar lista (SRA-1 Generar lista de participantes, formato FR01-01). */
export default function PrepararLista() {
  const { actividades, update, toast } = useStore();
  const lista = actividades.filter(
    (actividad) => actividad.estado === "Programada"
  );
  const [actividadSeleccionada, setActividadId] = useSel(lista);
  const actividad = actividadSeleccionada;
  if (!actividad) {
    return (
      <>
        <PageHead title="Preparar lista" sub="SRA-1" />
        <div className="card empty">No hay actividades programadas.</div>
      </>
    );
  }
  const puedeGenerar = actividad.fecha <= HOY;
  return (
    <>
      <PageHead
        title="Preparar lista"
        sub="SRA-1 · Genera la lista FR01 al llegar la fecha del evento, solo con registros confirmados."
      >
        <button
          className="btn d"
          disabled={!puedeGenerar || actividad.listaGenerada}
          onClick={() => {
            update(actividad.id, (actual) => ({
              ...actual,
              listaGenerada: true,
            }));
            toast(
              "Lista generada",
              `FR01 de ${actividad.id} lista para tomar asistencia.`
            );
          }}
        >
          Generar lista
        </button>
      </PageHead>
      <ActSelect list={lista} value={actividad.id} onChange={setActividadId} />
      {actividad.listaGenerada ? (
        <Alert tono="success" titulo="Lista generada">
          {actividad.participantes.length} participantes confirmados. Continúa
          en{" "}
          <Link href="/tomar" style={{ textDecoration: "underline" }}>
            Tomar lista
          </Link>
          .
        </Alert>
      ) : puedeGenerar ? (
        <Alert tono="warning" titulo="Lista pendiente">
          Hoy es la fecha del evento. Genera la lista para tomar asistencia.
        </Alert>
      ) : (
        <Alert tono="info" titulo="Aún no es la fecha del evento">
          La lista se genera el {formatDate(actividad.fecha)}.
        </Alert>
      )}
      {actividad.listaGenerada ? (
        <Fr01 actividad={actividad} take={false} />
      ) : (
        <div className="card empty">
          Aún no se genera la lista de esta actividad.
        </div>
      )}
    </>
  );
}
