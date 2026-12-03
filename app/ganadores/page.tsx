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

/** Vista 5 · Enviar ganadores (SRA-4 Registrar resultados de torneo, SRA-5 Enviar a Administración). */
export default function Ganadores() {
  const { A, upd, toast } = useStore();
  const list = A.filter((a) => a.t === "Torneo" && a.e === "Finalizada");
  const [a, setId] = useSel(list);
  const [err, setErr] = useState(false);
  const [dlg, setDlg] = useState(false);
  if (!a)
    return (
      <>
        <PageHead title="Enviar ganadores" sub="SRA-4 y SRA-5" />
        <div className="card empty">No hay torneos finalizados.</div>
      </>
    );
  const reg = !!a.res;

  function registrar() {
    const w = a.P.filter((p) => p.a && p.pos).sort((x, y) => x.pos! - y.pos!);
    if (!w.length) return setErr(true);
    setErr(false);
    upd(a.id, (x) => ({
      ...x,
      res: w.map((p) => ({ h: p.h, n: p.n, pos: p.pos! })),
    }));
    toast("Resultados registrados", "Ya puedes enviarlos a Administración.");
  }
  function enviar() {
    upd(a.id, (x) => ({ ...x, enviado: true }));
    setDlg(false);
    toast("Ganadores enviados", "Administración confirmó la recepción.");
  }
  return (
    <>
      <PageHead
        title="Enviar ganadores"
        sub="SRA-4 y SRA-5 · Solo torneos finalizados; cada ganador debe haber asistido."
      >
        {!reg ? (
          <button className="btn d" onClick={registrar}>
            Registrar resultados
          </button>
        ) : (
          !a.enviado && (
            <button className="btn d" onClick={() => setDlg(true)}>
              <Icon n="send" />
              Enviar a Administración
            </button>
          )
        )}
      </PageHead>
      <ActSelect
        list={list}
        value={a.id}
        onChange={(id) => {
          setId(id);
          setErr(false);
        }}
      />
      <div className="row">
        <Badge t="success">1 · Finalizada</Badge>
        <Badge t={reg ? "success" : "warning"}>
          2 · Resultados {reg ? "registrados" : "pendientes"}
        </Badge>
        <Badge t={a.enviado ? "success" : "neutral"}>
          3 · {a.enviado ? "Enviado a Administración" : "Sin enviar"}
        </Badge>
      </div>
      {err && (
        <Alert t="destructive" h="Falta un ganador">
          Selecciona el lugar de al menos un participante.
        </Alert>
      )}
      {a.enviado && (
        <Alert t="success" h="Enviado">
          Administración recibió las habitaciones ganadoras.
        </Alert>
      )}
      <div className="card">
        <div className="tw">
          <table>
            {reg ? (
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
                  {a.res!.map((r) => (
                    <tr key={r.h}>
                      <td className="mono">{r.pos}.º</td>
                      <td className="mono">{r.h}</td>
                      <td>{r.n}</td>
                      <td>
                        {a.enviado ? (
                          <Badge t="success">Enviado</Badge>
                        ) : (
                          <Badge t="warning">Pendiente</Badge>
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
                  {a.P.map(
                    (r, i) =>
                      r.a && (
                        <tr key={r.h}>
                          <td className="mono">{r.h}</td>
                          <td>{r.n}</td>
                          <td>
                            <select
                              className="in"
                              style={{
                                height: 30,
                                width: 90,
                                padding: "0 6px",
                              }}
                              aria-label={`Lugar de ${r.n}`}
                              value={r.pos ?? 0}
                              onChange={(e) =>
                                upd(a.id, (x) => ({
                                  ...x,
                                  P: x.P.map((p, j) =>
                                    j === i
                                      ? { ...p, pos: Number(e.target.value) }
                                      : p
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
                      )
                  )}
                </tbody>
              </>
            )}
          </table>
        </div>
        {!reg && (
          <div className="foot">
            <span>Registra al menos un ganador.</span>
          </div>
        )}
      </div>
      <Dialog
        open={dlg}
        onClose={() => setDlg(false)}
        title="¿Enviar ganadores a Administración?"
        sub={`Se enviarán ${a.res?.length ?? 0} habitaciones ganadoras de ${a.id} a Administración. Esta acción no se puede deshacer.`}
        narrow
      >
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn o" onClick={() => setDlg(false)}>
            Cancelar
          </button>
          <button className="btn d" onClick={enviar}>
            <Icon n="send" />
            Enviar ganadores
          </button>
        </div>
      </Dialog>
    </>
  );
}
