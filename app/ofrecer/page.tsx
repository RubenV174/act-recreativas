"use client";
import { useState } from "react";
import { HOY, REG, fmt, free, useStore } from "@/lib/store";
import { Alert, Badge, Dialog, PageHead } from "@/components/ui";

type Res = { t: "success" | "destructive"; h: string; x: string };

/** Vista 2 · Ofrecer actividades (SRS-1 Consultar, SRS-2 Seleccionar, SRS-3 a SRS-6). */
export default function Ofrecer() {
  const { A, upd } = useStore();
  const [tipo, setTipo] = useState("Todos");
  const [regId, setRegId] = useState<string | null>(null);
  const [hab, setHab] = useState("");
  const [res, setRes] = useState<Res | null>(null);
  const L = A.filter(
    (a) =>
      a.e === "Programada" && a.d >= HOY && (tipo === "Todos" || a.t === tipo)
  );
  const sel = A.find((a) => a.id === regId);

  const close = () => {
    setRegId(null);
    setHab("");
    setRes(null);
  };
  function registrar() {
    if (!sel) return;
    const h = hab.trim().toUpperCase();
    if (!REG[h])
      return setRes({
        t: "destructive",
        h: "R01 · Solo para clientes",
        x: "No encontramos esa habitación. Las actividades son solo para huéspedes del hotel.",
      });
    if (free(sel) <= 0)
      return setRes({
        t: "destructive",
        h: "R02 · Sin disponibilidad",
        x: "La actividad no tiene cupo disponible.",
      });
    if (sel.P.some((p) => p.h === h))
      return setRes({
        t: "destructive",
        h: "Ya registrado",
        x: `${REG[h]} ya está inscrito en esta actividad.`,
      });
    upd(sel.id, (a) => ({
      ...a,
      P: [...a.P, { h, n: REG[h], eq: "N/A", a: null }],
    }));
    setRes({
      t: "success",
      h: "Registro confirmado",
      x: `${REG[h]}, te esperamos el ${fmt(sel.d)} a las ${sel.i}. Recepción fue notificada.`,
    });
  }
  return (
    <>
      <PageHead
        title="Actividades para huéspedes"
        sub="Elige una actividad y regístrate con tu habitación."
      >
        <div className="f">
          <label htmlFor="ftipo" className="sub" style={{ fontWeight: 400 }}>
            Tipo
          </label>
          <select
            id="ftipo"
            className="in"
            style={{ width: 160 }}
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
          >
            {["Todos", "Torneo", "Recreativa"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
      </PageHead>
      <Alert t="info" h="Solo para huéspedes">
        Las actividades son exclusivas para clientes del hotel.
      </Alert>
      <div className="ag">
        {L.map((a) => (
          <div key={a.id} className="card ac">
            <div className="row sp">
              <Badge t={a.t === "Torneo" ? "brand" : "neutral"}>{a.t}</Badge>
              {free(a) <= 0 ? (
                <Badge t="destructive">Cupo lleno</Badge>
              ) : (
                <Badge t="success">{free(a)} lugares</Badge>
              )}
            </div>
            <h3>{a.n}</h3>
            <p className="sub">
              {fmt(a.d)} ·{" "}
              <span className="mono">
                {a.i}–{a.f}
              </span>
              <br />
              {a.l}
            </p>
            <div>
              <div className="bar">
                <i style={{ width: `${(a.P.length / a.cupo) * 100}%` }} />
              </div>
              <small className="sub">
                {a.P.length} de {a.cupo} inscritos
              </small>
            </div>
            <button className="btn d" onClick={() => setRegId(a.id)}>
              Registrarme
            </button>
          </div>
        ))}
      </div>
      {!L.length && (
        <div className="card empty">
          No hay actividades programadas con este filtro.
        </div>
      )}
      <Dialog
        open={!!sel}
        onClose={close}
        title="Registrarme en la actividad"
        sub={sel?.n}
        narrow
      >
        <div className="f">
          <label htmlFor="rh">ID de habitación</label>
          <input
            id="rh"
            className="in mono"
            placeholder="H-501"
            value={hab}
            onChange={(e) => setHab(e.target.value)}
          />
          <small>
            Demo: H-501 y H-502 son huéspedes registrados; cualquier otro ID se
            rechaza (R01).
          </small>
        </div>
        {res && (
          <Alert t={res.t} h={res.h}>
            {res.x}
          </Alert>
        )}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn o" onClick={close}>
            Cerrar
          </button>
          <button className="btn d" onClick={registrar}>
            Confirmar registro
          </button>
        </div>
      </Dialog>
    </>
  );
}
