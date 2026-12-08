"use client";
import { useState } from "react";
import { ESTADO_TONO, formatDate, useStore, type Actividad } from "@/lib/store";
import { ActividadCrear } from "@/lib/schemas";
import { Alert, Badge, Dialog, Icon, PageHead } from "@/components/ui";

/** Siguiente fecha en formato local AAAA-MM-DD. */
const fechaManana = () => {
  const ahora = new Date();
  ahora.setDate(ahora.getDate() + 1);
  const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

type FormularioActividad = {
  nombre: string;
  tipo: Actividad["tipo"];
  cupoMaximo: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  lugar: string;
};

/** Vista 1 · Planificación de actividades (SCA-1 Crear/Programar, SCA-2 Mostrar). */
export default function Planificacion() {
  const { actividades } = useStore();
  const [open, setOpen] = useState(false);
  const [formulario, setFormulario] = useState<FormularioActividad>({
    nombre: "",
    tipo: "Torneo",
    cupoMaximo: "20",
    fecha: "",
    horaInicio: "17:00",
    horaFin: "19:00",
    lugar: "Alberca principal",
  });
  return (
    <>
      <PageHead
        title="Planificación de actividades"
        sub="SCA-1 y SCA-2 · Solo el coordinador recreativo programa actividades."
      >
        <button
          className="btn d"
          onClick={() => {
            setFormulario((actual) => ({ ...actual, fecha: fechaManana() }));
            setOpen(true);
          }}
        >
          <Icon icono="plus" />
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
                <th className="r">Inscritos</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {actividades.map((actividad) => (
                <tr key={actividad.id}>
                  <td className="mono">{actividad.id}</td>
                  <td style={{ fontWeight: 500 }}>{actividad.nombre}</td>
                  <td>
                    <Badge
                      tono={actividad.tipo === "Torneo" ? "brand" : "neutral"}
                    >
                      {actividad.tipo}
                    </Badge>
                  </td>
                  <td>{formatDate(actividad.fecha)}</td>
                  <td className="mono">
                    {actividad.horaInicio}–{actividad.horaFin}
                  </td>
                  <td>{actividad.lugar}</td>
                  <td className="r mono">
                    {actividad.participantes.length}/{actividad.cupoMaximo}
                  </td>
                  <td>
                    <Badge tono={ESTADO_TONO[actividad.estado]}>
                      {actividad.estado}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="foot">
          <span>{actividades.length} actividades</span>
          <span>Estados permitidos: Programada y Finalizada</span>
        </div>
      </div>
      <Crear
        open={open}
        onClose={() => setOpen(false)}
        formulario={formulario}
        setFormulario={setFormulario}
      />
    </>
  );
}

function Crear({
  open,
  onClose,
  formulario,
  setFormulario,
}: {
  open: boolean;
  onClose: () => void;
  formulario: FormularioActividad;
  setFormulario: React.Dispatch<React.SetStateAction<FormularioActividad>>;
}) {
  const { actividades, crearActividad, toast } = useStore();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const set =
    (campo: keyof typeof formulario) =>
    (evento: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setFormulario({ ...formulario, [campo]: evento.target.value });

  async function save() {
    const parsed = ActividadCrear.safeParse({
      nombre: formulario.nombre.trim(),
      tipo: formulario.tipo,
      fecha: formulario.fecha,
      horaInicio: formulario.horaInicio,
      horaFin: formulario.horaFin,
      lugar: formulario.lugar,
      cupoMaximo: Number(formulario.cupoMaximo),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Datos inválidos.");
      return;
    }
    const duplicada = actividades.some(
      (actividad) =>
        actividad.nombre.toLowerCase() === parsed.data.nombre.toLowerCase() &&
        actividad.fecha === parsed.data.fecha &&
        actividad.horaInicio === parsed.data.horaInicio &&
        actividad.horaFin === parsed.data.horaFin
    );
    if (duplicada)
      return setError(
        "Ya existe una actividad con el mismo nombre, fecha y horario."
      );
    setGuardando(true);
    try {
      const actividad = await crearActividad(parsed.data);
      setError("");
      setFormulario({ ...formulario, nombre: "" });
      onClose();
      toast("Actividad creada", `${actividad.id} quedó Programada.`);
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : "No se pudo crear la actividad."
      );
    } finally {
      setGuardando(false);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Crear actividad"
      sub="Queda en estado Programada y se ofrece a los huéspedes."
    >
      {error && (
        <Alert tono="destructive" titulo="Alta rechazada">
          {error}
        </Alert>
      )}
      <div className="f">
        <label htmlFor="fn">Nombre</label>
        <input
          id="fn"
          className="in"
          placeholder="Torneo de voleibol de playa"
          value={formulario.nombre}
          onChange={set("nombre")}
        />
      </div>
      <div className="two">
        <div className="f">
          <label htmlFor="ft">Tipo</label>
          <select
            id="ft"
            className="in"
            value={formulario.tipo}
            onChange={set("tipo")}
          >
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
            value={formulario.cupoMaximo}
            onChange={set("cupoMaximo")}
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
            value={formulario.fecha}
            onChange={set("fecha")}
          />
        </div>
        <div className="f">
          <label htmlFor="fl">Lugar</label>
          <input
            id="fl"
            className="in"
            value={formulario.lugar}
            onChange={set("lugar")}
          />
        </div>
      </div>
      <div className="two">
        <div className="f">
          <label htmlFor="fi">Hora de inicio</label>
          <input
            id="fi"
            className="in"
            type="time"
            value={formulario.horaInicio}
            onChange={set("horaInicio")}
          />
        </div>
        <div className="f">
          <label htmlFor="ff">Hora de término</label>
          <input
            id="ff"
            className="in"
            type="time"
            value={formulario.horaFin}
            onChange={set("horaFin")}
          />
        </div>
      </div>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn o" onClick={onClose}>
          Cancelar
        </button>
        <button className="btn d" onClick={save} disabled={guardando}>
          {guardando ? "Creando…" : "Crear actividad"}
        </button>
      </div>
    </Dialog>
  );
}
