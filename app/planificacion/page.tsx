"use client";
import { useState } from "react";
import { ESTADO_TONO, REC, fmt, useStore, type Act } from "@/lib/store";
import { Alert, Badge, Dialog, Icon, PageHead } from "@/components/ui";

/** Vista 1 · Planificación de actividades (SCA-1 Crear/Programar, SCA-2 Mostrar). */
export default function Planificacion() {
  const { A } = useStore();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PageHead
        title="Planificación de actividades"
        sub="SCA-1 y SCA-2 · Solo el coordinador recreativo programa actividades."
      >
        <button className="btn d" onClick={() => setOpen(true)}>
          <Icon n="plus" />
          Crear actividad
        </button>
      </PageHead>
      <div className="card">
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Folio</th>
                <th>Actividad</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Horario</th>
                <th>Lugar</th>
                <th>Recursos</th>
                <th className="r">Inscritos</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {A.map((a) => (
                <tr key={a.id}>
                  <td className="mono">{a.id}</td>
                  <td style={{ fontWeight: 500 }}>{a.n}</td>
                  <td>
                    <Badge t={a.t === "Torneo" ? "brand" : "neutral"}>
                      {a.t}
                    </Badge>
                  </td>
                  <td>{fmt(a.d)}</td>
                  <td className="mono">
                    {a.i}–{a.f}
                  </td>
                  <td>{a.l}</td>
                  <td>{a.rec.length ? `${a.rec.length} asignados` : "—"}</td>
                  <td className="r mono">
                    {a.P.length}/{a.cupo}
                  </td>
                  <td>
                    <Badge t={ESTADO_TONO[a.e]}>{a.e}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="foot">
          <span>{A.length} actividades</span>
          <span>Estados permitidos: Programada y Finalizada</span>
        </div>
      </div>
      <Crear open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function Crear({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { A, add, toast } = useStore();
  const [f, setF] = useState({
    n: "",
    t: "Torneo" as Act["t"],
    cupo: "20",
    d: "2026-11-21",
    i: "17:00",
    f: "19:00",
    l: "Alberca principal",
  });
  const [rec, setRec] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const set =
    (k: keyof typeof f) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setF({ ...f, [k]: e.target.value });

  function save() {
    const n = f.n.trim(),
      cupo = Number(f.cupo);
    let m = "";
    if (!n || !f.d || !f.i || !f.f || f.cupo === "")
      m =
        "Faltan datos obligatorios: nombre, fecha, horario, cupo máximo y tipo.";
    else if (cupo <= 0) m = "El cupo máximo debe ser mayor que cero.";
    else if (f.f <= f.i)
      m = "La hora de término debe ser posterior a la de inicio.";
    else if (
      A.some(
        (x) =>
          x.n.toLowerCase() === n.toLowerCase() &&
          x.d === f.d &&
          x.i === f.i &&
          x.f === f.f
      )
    )
      m = "Ya existe una actividad con el mismo nombre, fecha y horario.";
    if (m) return setErr(m);
    const id = add({
      n,
      t: f.t,
      d: f.d,
      i: f.i,
      f: f.f,
      l: f.l,
      cupo,
      e: "Programada",
      rec,
      gen: false,
      P: [],
    });
    setErr("");
    setF({ ...f, n: "" });
    setRec([]);
    onClose();
    toast("Actividad creada", `${id} quedó Programada.`);
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Crear actividad"
      sub="Queda en estado Programada y se ofrece a los huéspedes."
    >
      {err && (
        <Alert t="destructive" h="Alta rechazada">
          {err}
        </Alert>
      )}
      <div className="f">
        <label htmlFor="fn">Nombre</label>
        <input
          id="fn"
          className="in"
          placeholder="Torneo de voleibol de playa"
          value={f.n}
          onChange={set("n")}
        />
      </div>
      <div className="two">
        <div className="f">
          <label htmlFor="ft">Tipo</label>
          <select id="ft" className="in" value={f.t} onChange={set("t")}>
            <option>Torneo</option>
            <option>Recreativa</option>
          </select>
        </div>
        <div className="f">
          <label htmlFor="fc">Cupo máximo</label>
          <input
            id="fc"
            className="in mono"
            type="number"
            min={1}
            value={f.cupo}
            onChange={set("cupo")}
          />
        </div>
      </div>
      <div className="two">
        <div className="f">
          <label htmlFor="fd">Fecha</label>
          <input
            id="fd"
            className="in"
            type="date"
            value={f.d}
            onChange={set("d")}
          />
        </div>
        <div className="f">
          <label htmlFor="fl">Lugar</label>
          <input id="fl" className="in" value={f.l} onChange={set("l")} />
        </div>
      </div>
      <div className="two">
        <div className="f">
          <label htmlFor="fi">Hora de inicio</label>
          <input
            id="fi"
            className="in"
            type="time"
            value={f.i}
            onChange={set("i")}
          />
        </div>
        <div className="f">
          <label htmlFor="ff">Hora de término</label>
          <input
            id="ff"
            className="in"
            type="time"
            value={f.f}
            onChange={set("f")}
          />
        </div>
      </div>
      <div className="f">
        <label>Recursos</label>
        <div className="rg">
          {REC.map((r) => (
            <label key={r} className="ck">
              <input
                type="checkbox"
                checked={rec.includes(r)}
                onChange={() =>
                  setRec(
                    rec.includes(r) ? rec.filter((x) => x !== r) : [...rec, r]
                  )
                }
              />
              {r}
            </label>
          ))}
        </div>
      </div>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn o" onClick={onClose}>
          Cancelar
        </button>
        <button className="btn d" onClick={save}>
          Crear actividad
        </button>
      </div>
    </Dialog>
  );
}
