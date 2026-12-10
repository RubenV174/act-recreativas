"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { formatDate, useSel, useStore } from "@/lib/store";
import { ActSelect, Alert, PageHead } from "@/components/ui";
import Fr01 from "@/components/Fr01";

/** Vista 3 · Preparar lista (SRA-1 Generar lista de participantes, formato FR01-01). */
function Contenido() {
  const { actividades, generarLista, toast, fechaSistema } = useStore();
  const [error, setError] = useState("");
  const [generando, setGenerando] = useState(false);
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
  const puedeGenerar = actividad.fecha <= fechaSistema;

  const generar = async () => {
    setGenerando(true);
    try {
      const folio = await generarLista(actividad.id);
      setError("");
      toast(
        "Lista generada",
        `${folio} de ${actividad.id} lista para tomar asistencia.`
      );
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : "No fue posible generar la lista."
      );
    } finally {
      setGenerando(false);
    }
  };

  return (
    <>
      <PageHead
        title="Preparar lista"
        sub="SRA-1 · Genera la lista FR01 al llegar la fecha del evento, solo con registros confirmados."
      >
        <button
          className="btn d"
          disabled={!puedeGenerar || actividad.listaGenerada || generando}
          onClick={generar}
        >
          {generando ? "Generando…" : "Generar lista"}
        </button>
      </PageHead>
      <ActSelect list={lista} value={actividad.id} onChange={setActividadId} />
      {error && (
        <Alert tono="destructive" titulo="No se puede generar la lista">
          {error}
        </Alert>
      )}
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

export default function PrepararLista() {
  return (
    <Suspense fallback={<div className="card empty">Cargando la lista…</div>}>
      <Contenido />
    </Suspense>
  );
}
