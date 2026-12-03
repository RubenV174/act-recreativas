"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "./ui";

const NAV = [
  {
    g: "1 · Creación",
    href: "/planificacion",
    label: "Planificación",
    icon: "cal",
    title: "Planificación de actividades",
  },
  {
    g: "2 · Registro",
    href: "/ofrecer",
    label: "Ofrecer actividades",
    icon: "users",
    title: "Ofrecer actividades",
  },
  {
    g: "3 · Realización",
    href: "/lista",
    label: "Preparar lista",
    icon: "clip",
    title: "Preparar lista",
  },
  { href: "/tomar", label: "Tomar lista", icon: "cc", title: "Tomar lista" },
  {
    href: "/ganadores",
    label: "Enviar ganadores",
    icon: "trophy",
    title: "Enviar ganadores",
  },
];

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { msg } = useStore();
  const [dark, setDark] = useState<boolean | null>(null);
  const toggle = () => {
    const d = dark ?? matchMedia("(prefers-color-scheme:dark)").matches;
    document.documentElement.dataset.theme = d ? "light" : "dark";
    setDark(!d);
  };
  const cur = NAV.find((n) => n.href === path);
  return (
    <>
      <aside>
        <div className="logo">
          <i>S</i>Sierra Madre
        </div>
        {NAV.map((n) => (
          <div key={n.href}>
            {n.g && <div className="ov">{n.g}</div>}
            <Link
              href={n.href}
              className={"nav" + (path === n.href ? " on" : "")}
            >
              <Icon n={n.icon} />
              {n.label}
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
          <div>
            Hotel Sierra Madre /{" "}
            <b>{cur?.title ?? "Actividades recreativas"}</b>
          </div>
          <button
            className="btn g sm"
            onClick={toggle}
            aria-label="Cambiar tema"
          >
            <Icon n={dark ? "sun" : "moon"} />
          </button>
        </header>
        <div className="content">
          <div className="wrap">{children}</div>
        </div>
      </main>
      {msg && (
        <div className="toast show" role="status">
          <Icon n="check" />
          <div>
            <b>{msg.t}</b>
            <span>{msg.d}</span>
          </div>
        </div>
      )}
    </>
  );
}
