"use client";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

export type Part = {
  h: string;
  n: string;
  eq: string;
  a: boolean | null;
  pos?: number;
};
export type Act = {
  id: string;
  n: string;
  t: "Torneo" | "Recreativa";
  d: string;
  i: string;
  f: string;
  l: string;
  cupo: number;
  e: "Programada" | "Finalizada";
  rec: string[];
  gen: boolean;
  P: Part[];
  obs?: string;
  res?: { h: string; n: string; pos: number }[];
  enviado?: boolean;
};

// Fecha "de hoy" fija para la demo; en producción usa new Date().
export const HOY = "2026-11-18";
// Registro de huéspedes (en producción lo consulta SRS-3 al microservicio de Recepción).
export const REG: Record<string, string> = {
  "H-204": "Mariana Salcido Ruiz",
  "H-117": "Jorge Valenzuela",
  "H-312": "Ana Beltrán",
  "H-209": "Luis Encinas",
  "H-405": "Paola Duarte",
  "H-118": "Rodrigo Félix",
  "H-221": "Sofía Acuña",
  "H-330": "Diego Montoya",
  "H-501": "Camila Ortega",
  "H-502": "Iván Soto",
};
export const REC = [
  "Red de voleibol",
  "Balones oficiales",
  "Sistema de sonido",
  "Mesa de registro",
  "Premios (vales)",
  "Proyector",
];
export const ESTADO_TONO = {
  Programada: "info",
  Finalizada: "success",
} as const;
export const fmt = (d: string) => d.split("-").reverse().join("/");
export const folio = (a: Act) =>
  "ACTR-2026-" + String(+a.id.slice(4)).padStart(5, "0");
export const free = (a: Act) => a.cupo - a.P.length;

const mk = (n: number, f?: (j: number) => boolean | null): Part[] =>
  Object.keys(REG)
    .slice(0, n)
    .map((h, j) => ({ h, n: REG[h], eq: "N/A", a: f ? f(j) : null }));

const SEED: Act[] = [
  {
    id: "ACT-014",
    n: "Torneo de voleibol de playa",
    t: "Torneo",
    d: "2026-11-18",
    i: "17:00",
    f: "19:00",
    l: "Cancha de arena",
    cupo: 12,
    e: "Programada",
    rec: ["Red de voleibol", "Balones oficiales", "Premios (vales)"],
    gen: false,
    P: mk(8),
  },
  {
    id: "ACT-015",
    n: "Clase de yoga al amanecer",
    t: "Recreativa",
    d: "2026-11-19",
    i: "07:00",
    f: "08:00",
    l: "Terraza norte",
    cupo: 20,
    e: "Programada",
    rec: ["Mesa de registro"],
    gen: false,
    P: mk(5),
  },
  {
    id: "ACT-016",
    n: "Taller de cerámica",
    t: "Recreativa",
    d: "2026-11-20",
    i: "16:00",
    f: "18:00",
    l: "Sala de arte",
    cupo: 8,
    e: "Programada",
    rec: [],
    gen: false,
    P: mk(8),
  },
  {
    id: "ACT-013",
    n: "Noche de trivia",
    t: "Torneo",
    d: "2026-11-17",
    i: "21:00",
    f: "23:00",
    l: "Salón Sierra",
    cupo: 40,
    e: "Finalizada",
    rec: ["Sistema de sonido"],
    gen: true,
    P: mk(7, (j) => j !== 3).map((p, j) => ({ ...p, eq: String((j % 3) + 1) })),
  },
  {
    id: "ACT-012",
    n: "Búsqueda del tesoro",
    t: "Torneo",
    d: "2026-11-07",
    i: "11:00",
    f: "13:00",
    l: "Jardines",
    cupo: 30,
    e: "Finalizada",
    rec: ["Premios (vales)"],
    gen: true,
    P: mk(6, () => true),
    res: [
      { h: "H-204", n: REG["H-204"], pos: 1 },
      { h: "H-117", n: REG["H-117"], pos: 2 },
    ],
    enviado: true,
  },
];

type Ctx = {
  A: Act[];
  msg: { t: string; d: string } | null;
  upd: (id: string, f: (a: Act) => Act) => void;
  add: (a: Omit<Act, "id">) => string;
  toast: (t: string, d: string) => void;
};
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);

/** Devuelve la actividad seleccionada de una lista (o la primera) y su setter. */
export function useSel(list: Act[]) {
  const [id, setId] = useState("");
  return [list.find((x) => x.id === id) ?? list[0], setId] as const;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [A, setA] = useState<Act[]>(SEED);
  const [msg, setMsg] = useState<Ctx["msg"]>(null);
  const upd = useCallback(
    (id: string, f: (a: Act) => Act) =>
      setA((l) => l.map((a) => (a.id === id ? f(a) : a))),
    []
  );
  const add = useCallback(
    (a: Omit<Act, "id">) => {
      const id = "ACT-0" + (Math.max(...A.map((x) => +x.id.slice(4))) + 1);
      setA((l) => [...l, { ...a, id }]);
      return id;
    },
    [A]
  );
  const toast = useCallback((t: string, d: string) => {
    setMsg({ t, d });
    setTimeout(() => setMsg(null), 5000);
  }, []);
  return (
    <C.Provider value={{ A, msg, upd, add, toast }}>{children}</C.Provider>
  );
}
