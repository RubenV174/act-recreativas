"use client";
import { useStore } from "@/lib/store";

/**
 * Sello de fecha de operación. Define qué día considera "hoy" la plataforma:
 * con la fecha real se mantiene neutro; simulada, se marca y permite volver.
 */
export default function FechaSistema() {
  const { fechaSistema, hoyReal, fijarFechaSistema } = useStore();
  const simulada = fechaSistema !== hoyReal;

  return (
    <div className={"fecha-sistema" + (simulada ? " simulada" : "")}>
      <label className="fecha-etiqueta" htmlFor="fecha-sistema">
        Fecha del sistema
      </label>
      <input
        id="fecha-sistema"
        className="fecha-campo"
        type="date"
        value={fechaSistema}
        min="2000-01-01"
        max="2100-12-31"
        onChange={(evento) => fijarFechaSistema(evento.target.value)}
        title="Define la fecha de hoy para toda la plataforma (demo)."
        suppressHydrationWarning
      />
      {simulada && (
        <span className="fecha-insignia" role="status">
          <i aria-hidden="true" />
          Fecha simulada
        </span>
      )}
      {simulada && (
        <button
          type="button"
          className="fecha-reset"
          onClick={() => fijarFechaSistema(hoyReal)}
          aria-label="Volver a la fecha real"
        >
          Hoy
        </button>
      )}
    </div>
  );
}
