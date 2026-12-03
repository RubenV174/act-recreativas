"use client";
import Link from "next/link";
import { useSel, useStore } from "@/lib/store";
import { ActSelect, Alert, PageHead } from "@/components/ui";
import Fr01 from "@/components/Fr01";

/** Vista 4 · Tomar lista + formar equipos (SRA-2 Tomar asistencia, SRA-3 Finalizar actividad). */
export default function TomarLista() {
  const { A, upd, toast } = useStore();
  const list = A.filter((a) => a.e === "Programada");
  const [a, setId] = useSel(list);
  if (!a)
    return (
      <>
        <PageHead title="Tomar lista" sub="SRA-2 y SRA-3" />
        <div className="card empty">
          No hay actividades programadas por realizar.
        </div>
      </>
    );
  const pend = a.P.filter((r) => r.a === null).length;
  const ok = a.gen && pend === 0 && a.P.length > 0;
  const finalizar = () => {
    upd(a.id, (x) => ({ ...x, e: "Finalizada" }));
    toast(
      "Actividad finalizada",
      a.t === "Torneo"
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
        <button className="btn d" disabled={!ok} onClick={finalizar}>
          Finalizar actividad
        </button>
      </PageHead>
      <ActSelect list={list} value={a.id} onChange={setId} />
      {!a.gen ? (
        <Alert t="warning" h="Primero genera la lista">
          Esta actividad aún no tiene lista FR01. Hazlo en{" "}
          <Link href="/lista" style={{ textDecoration: "underline" }}>
            Preparar lista
          </Link>
          .
        </Alert>
      ) : pend ? (
        <Alert t="info" h="Asistencia incompleta">
          Faltan {pend} participantes por marcar para poder finalizar.
        </Alert>
      ) : (
        <Alert t="success" h="Asistencia completa">
          Ya puedes finalizar la actividad.
        </Alert>
      )}
      {a.gen && <Fr01 a={a} take />}
    </>
  );
}
