"use client";
import { useEffect, type ReactNode } from "react";
import { formatDate, type Actividad } from "@/lib/store";

const ICONOS: Record<string, string> = {
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 1 0 0 7.8"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  cc: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2m1 11 2 2 4-4"/>',
  trophy:
    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1.2 1.2C7.8 18.6 7 20 7 22M14 14.7V17c0 .6.5 1 1.2 1.2C14.2 18.6 14 20 14 22M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  send: '<path d="m22 2-7 20-4-9-9-4ZM22 2 11 13"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  moon: '<circle cx="12" cy="12" r="3"/><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
};
export const Icon = ({
  icono,
  size = 16,
}: {
  icono: string;
  size?: number;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: ICONOS[icono] }}
  />
);
export const Badge = ({
  tono,
  children,
}: {
  tono: string;
  children: ReactNode;
}) => <span className={`b ${tono}`}>{children}</span>;
export const Alert = ({
  tono,
  titulo,
  children,
}: {
  tono: "info" | "success" | "warning" | "destructive";
  titulo: string;
  children?: ReactNode;
}) => (
  <div className={`alert ${tono}`} role="status">
    <Icon icono="info" />
    <div>
      <b>{titulo}</b>
      {children}
    </div>
  </div>
);
export const PageHead = ({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children?: ReactNode;
}) => (
  <div className="row sp">
    <div>
      <h1>{title}</h1>
      <p className="sub">{sub}</p>
    </div>
    {children}
  </div>
);
export function Dialog({
  open,
  onClose,
  title,
  sub,
  narrow,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  sub?: string;
  narrow?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const kd = (e: KeyboardEvent) =>
      e.key === "Escape" && onClose();
    addEventListener("keydown", kd);
    return () => removeEventListener("keydown", kd);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="ov-bg open" onClick={onClose}>
      <div
        className="dlg"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={narrow ? { maxWidth: 440 } : undefined}
        onClick={(evento) => evento.stopPropagation()}
      >
        <div>
          <h2>{title}</h2>
          {sub && <p className="sub">{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
export function ActSelect({
  list,
  value,
  onChange,
}: {
  list: Actividad[];
  value?: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="f" style={{ maxWidth: 460 }}>
      <label htmlFor="ssel">Actividad</label>
      <select
        id="ssel"
        className="in"
        value={value}
        onChange={(evento) => onChange(evento.target.value)}
      >
        {list.map((actividad) => (
          <option key={actividad.id} value={actividad.id}>
            {actividad.id} · {actividad.nombre} · {formatDate(actividad.fecha)}
          </option>
        ))}
      </select>
    </div>
  );
}
