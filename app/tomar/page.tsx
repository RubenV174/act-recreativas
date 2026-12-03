"use client";
import Link from "next/link";
import { useSel, useStore } from "@/lib/store";
import { ActSelect, Alert, PageHead } from "@/components/ui";
import Fr01 from "@/components/Fr01";

/** Vista 4 · Tomar lista + formar equipos (SRA-2 Tomar asistencia, SRA-3 Finalizar actividad). */
export default function TomarLista() {
  const { actividades, update, toast } = useStore();
  const lista = actividades.filter(
    (actividad) => actividad.estado === "Programada"
  );
  const [actividadSeleccionada, setActividadId] = useSel(lista);
  const actividad = actividadSeleccionada;
  if (!actividad) {
    return (
      <>
        <PageHead title="Tomar lista" sub="SRA-2 y SRA-3" />
        <div className="card empty">
          No hay actividades programadas por realizar.
        </div>
      </>
    );
  }
  const pendientes = actividad.participantes.filter(
    (participante) => participante.asistencia === null
  ).length;
  const puedeFinalizar =
    actividad.listaGenerada &&
    pendientes === 0 &&
    actividad.participantes.length > 0;
  const finalizar = () => {
    update(actividad.id, (actual) => ({ ...actual, estado: "Finalizada" }));
    toast(
      "Actividad finalizada",
      actividad.tipo === "Torneo"
        ? "Continúa en Enviar ganadores."
        : "Sin torneo: no hay ganadores que enviar."
    );
  };
  return (
    <>
      <PageHead
        title="Tomar lista"
        sub="SRA-2 y SRA-3 · Marca la asistencia, forma los equipos y finaliza la actividad."
      >
        <button
          className="btn d"
          disabled={!puedeFinalizar}
          onClick={finalizar}
        >
          Finalizar actividad
        </button>
      </PageHead>
      <ActSelect list={lista} value={actividad.id} onChange={setActividadId} />
      {!actividad.listaGenerada ? (
        <Alert tono="warning" titulo="Primero genera la lista">
          Esta actividad aún no tiene lista FR01. Hazlo en{" "}
          <Link href="/lista" style={{ textDecoration: "underline" }}>
            Preparar lista
          </Link>
          .
        </Alert>
      ) : pendientes ? (
        <Alert tono="info" titulo="Asistencia incompleta">
          Faltan {pendientes} participantes por marcar para poder finalizar.
        </Alert>
      ) : (
        <Alert tono="success" titulo="Asistencia completa">
          Ya puedes finalizar la actividad.
        </Alert>
      )}
      {actividad.listaGenerada && <Fr01 actividad={actividad} take />}
    </>
  );
}
