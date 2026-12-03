"use client";
import Link from "next/link";
import { HOY, fmt, useSel, useStore } from "@/lib/store";
import { ActSelect, Alert, PageHead } from "@/components/ui";
import Fr01 from "@/components/Fr01";

/** Vista 3 · Preparar lista (SRA-1 Generar lista de participantes, formato FR01-01). */
export default function PrepararLista() {
  const { A, upd, toast } = useStore();
  const list = A.filter((a) => a.e === "Programada");
  const [a, setId] = useSel(list);
  if (!a)
    return (
      <>
        <PageHead title="Preparar lista" sub="SRA-1" />
        <div className="card empty">No hay actividades programadas.</div>
      </>
    );
  const can = a.d <= HOY;
  return (
    <>
      <PageHead
        title="Preparar lista"
        sub="SRA-1 · Genera la lista FR01 al llegar la fecha del evento, solo con registros confirmados."
      >
        <button
          className="btn d"
          disabled={!can || a.gen}
          onClick={() => {
            upd(a.id, (x) => ({ ...x, gen: true }));
            toast(
              "Lista generada",
              `FR01 de ${a.id} lista para tomar asistencia.`
            );
          }}
        >
          Generar lista
        </button>
      </PageHead>
      <ActSelect list={list} value={a.id} onChange={setId} />
      {a.gen ? (
        <Alert t="success" h="Lista generada">
          {a.P.length} participantes confirmados. Continúa en{" "}
          <Link href="/tomar" style={{ textDecoration: "underline" }}>
            Tomar lista
          </Link>
          .
        </Alert>
      ) : can ? (
        <Alert t="warning" h="Lista pendiente">
          Hoy es la fecha del evento. Genera la lista para tomar asistencia.
        </Alert>
      ) : (
        <Alert t="info" h="Aún no es la fecha del evento">
          La lista se genera el {fmt(a.d)}.
        </Alert>
      )}
      {a.gen ? (
        <Fr01 a={a} take={false} />
      ) : (
        <div className="card empty">
          Aún no se genera la lista de esta actividad.
        </div>
      )}
    </>
  );
}
