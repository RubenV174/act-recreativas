"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "./ui";
import FechaSistema from "./FechaSistema";

const NAV = [
  {
    seccion: "1 · Creación",
    href: "/planificacion",
    label: "Planificación",
    icono: "cal",
    titulo: "Planificación de actividades",
  },
  {
    seccion: "2 · Registro",
    href: "/ofrecer",
    label: "Ofrecer actividades",
    icono: "users",
    titulo: "Ofrecer actividades",
  },
  {
    seccion: "3 · Realización",
    href: "/lista",
    label: "Preparar lista",
    icono: "clip",
    titulo: "Preparar lista",
  },
  {
    href: "/tomar",
    label: "Tomar lista",
    icono: "cc",
    titulo: "Tomar lista",
  },
  {
    href: "/ganadores",
    label: "Enviar ganadores",
    icono: "trophy",
    titulo: "Enviar ganadores",
  },
];

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { msg } = useStore();
  const [dark, setDark] = useState<boolean | null>(null);
  const toggle = () => {
    const actual = dark ?? matchMedia("(prefers-color-scheme:dark)").matches;
    document.documentElement.dataset.theme = actual ? "light" : "dark";
    setDark(!actual);
  };
  const actividadActual = NAV.find((item) => item.href === path);
  return (
    <>
      <aside>
        <div className="logo">
          <i>S</i>Sierra Madre
        </div>
        {NAV.map((item) => (
          <div key={item.href}>
            {item.seccion && <div className="ov">{item.seccion}</div>}
            <Link
              href={item.href}
              className={"nav" + (path === item.href ? " on" : "")}
            >
              <Icon icono={item.icono} />
              {item.label}
            </Link>
          </div>
        ))}
        <div className="user">
          <div className="av">CM</div>
          <div>
            Carlos Montaño<small>Coordinador recreativo</small>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div className="crumb">
            Hotel Sierra Madre /{" "}
            <b>{actividadActual?.titulo ?? "Actividades recreativas"}</b>
          </div>
          <div className="head-actions">
            <FechaSistema />
            <button
              className="btn g sm"
              onClick={toggle}
              aria-label="Cambiar tema"
            >
              <Icon icono={dark ? "sun" : "moon"} />
            </button>
          </div>
        </header>
        <div className="content">
          <div className="wrap">{children}</div>
        </div>
      </main>
      {msg && (
        <div className="toast show" role="status">
          <Icon icono="check" />
          <div>
            <b>{msg.titulo}</b>
            <span>{msg.detalle}</span>
          </div>
        </div>
      )}
    </>
  );
}
