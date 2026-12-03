"use client";
import type { ReactNode } from "react";
import { fmt, folio, HOY, useStore, type Act, type Part } from "@/lib/store";
import { Badge, Icon } from "./ui";

const Fld = ({
  n,
  l,
  children,
}: {
  n: number;
  l: string;
  children: ReactNode;
}) => (
  <div className="fg">
    <span>
      {l} <em>({n})</em>
    </span>
    <b>{children}</b>
  </div>
);
const Num = ({ n }: { n: number }) => (
  <em style={{ font: "400 11px var(--font-mono)", fontStyle: "normal" }}>
    ({n})
  </em>
);

/** Formato FR01-01. take=true permite marcar asistencia, equipos y observaciones. */
export default function Fr01({ a, take }: { a: Act; take: boolean }) {
  const { upd } = useStore();
  const lock = !take || a.e === "Finalizada";
  const p = a.P;
  const k = p.filter((r) => r.a === true).length;
  const no = p.filter((r) => r.a === false).length;
  const setPart = (i: number, f: Partial<Part>) =>
    upd(a.id, (x) => ({
      ...x,
      P: x.P.map((r, j) => (j === i ? { ...r, ...f } : r)),
    }));
  return (
    <div className="card fr">
      <div className="frh">
        <small>SIERRA MADRE HOTEL RESORT – Actividades Recreativas</small>
        <h2>LISTA DE PARTICIPANTES Y CONTROL DE ASISTENCIA</h2>
        <Badge t="brand">CÓDIGO: FR01-01</Badge>
      </div>
      <section>
        <div className="fs">Datos de control</div>
        <div className="fgrid">
          <Fld n={1} l="No. folio">
            <span
              style={{
                font: "400 13px var(--font-mono)",
                textTransform: "none",
              }}
            >
              {folio(a)}
            </span>
          </Fld>
          <Fld n={2} l="Fecha">
            {fmt(HOY)}
          </Fld>
          <Fld n={3} l="Responsable">
            Carlos Montaño
          </Fld>
          <Fld n={4} l="Hora">
            09:15:00
          </Fld>
        </div>
      </section>
      <section>
        <div className="fs">Datos de la actividad</div>
        <div className="fgrid">
          <Fld n={5} l="Nombre de la actividad">
            {a.n}
          </Fld>
          <Fld n={6} l="Fecha de la actividad">
            {fmt(a.d)}
          </Fld>
          <Fld n={7} l="Horario">
            {a.i}–{a.f}
          </Fld>
          <Fld n={8} l="Lugar">
            {a.l}
          </Fld>
          <Fld n={9} l="Monitor responsable">
            Ernesto Valdez
          </Fld>
          <Fld n={10} l="Cupo / grupo">
            {a.cupo} personas
          </Fld>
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
                  N.º <Num n={11} />
                </th>
                <th>
                  ID de habitación <Num n={12} />
                </th>
                <th>
                  Nombre del participante <Num n={13} />
                </th>
                <th className="c">
                  Asistió <Num n={14} />
                </th>
                <th className="c">
                  No asistió <Num n={15} />
                </th>
                <th>
                  N.º de equipo <Num n={16} />
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: Math.max(14, p.length) }, (_, i) => {
                const r = p[i];
                if (!r)
                  return (
                    <tr key={i}>
                      <td className="mono">{i + 1}</td>
                      <td />
                      <td />
                      <td />
                      <td />
                      <td />
                    </tr>
                  );
                const box = (v: boolean) => (
                  <button
                    className={`chk ${r.a === v ? "on" : ""}`}
                    disabled={lock}
                    role="checkbox"
                    aria-checked={r.a === v}
                    aria-label={`${v ? "Asistió" : "No asistió"}: ${r.n}`}
                    onClick={() => setPart(i, { a: r.a === v ? null : v })}
                  >
                    {r.a === v && <Icon n="check" s={14} />}
                  </button>
                );
                return (
                  <tr key={r.h}>
                    <td className="mono">{i + 1}</td>
                    <td className="mono">{r.h}</td>
                    <td>{r.n}</td>
                    <td className="c">{box(true)}</td>
                    <td className="c">{box(false)}</td>
                    <td className="mono">
                      {lock ? (
                        r.eq
                      ) : (
                        <select
                          className="in"
                          style={{ height: 30, width: 76, padding: "0 6px" }}
                          value={r.eq}
                          aria-label={`Equipo de ${r.n}`}
                          onChange={(e) => setPart(i, { eq: e.target.value })}
                        >
                          {["N/A", "1", "2", "3", "4"].map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="sub" style={{ fontSize: 13, marginTop: 8 }}>
          {k} asistieron · {no} no asistieron · {p.length - k - no} pendientes.
          Solo una opción por participante.
        </p>
      </section>
      <section>
        <div className="fs">
          Incidencias / observaciones generales <Num n={17} />
        </div>
        <textarea
          className="in"
          rows={3}
          disabled={lock}
          placeholder="Sin incidencias"
          style={{ height: "auto", padding: "8px 12px", marginTop: 12 }}
          value={a.obs ?? ""}
          onChange={(e) => upd(a.id, (x) => ({ ...x, obs: e.target.value }))}
        />
      </section>
      <section style={{ textAlign: "center" }}>
        <div className="sig" />
        <div className="fs" style={{ border: 0, marginTop: 6 }}>
          Firma de coordinador recreativo <Num n={18} />
        </div>
      </section>
      <div className="frf">
        <span>FR01-01 – Lista de Participantes y Control de Asistencia</span>
        <span>Página 1 de 1</span>
      </div>
    </div>
  );
}
