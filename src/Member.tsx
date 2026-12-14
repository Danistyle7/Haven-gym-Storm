import { useState, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Check,
  Download,
  Banknote,
  QrCode,
  PenLine,
  RefreshCw,
  LogIn,
} from "lucide-react";
import {
  plans,
  plusMonths,
  pretty,
  status,
  eligible,
  todayVisit,
  type Member,
  type Period,
} from "./club";

export function Enrollment({
  member,
  editing,
  members,
  day,
  save,
}: {
  member?: Member;
  editing: boolean;
  members: Member[];
  day: string;
  save: (m: Member) => void;
}) {
  const previous = member?.periods[0];
  const [plan, setPlan] = useState(previous?.plan ?? 0);
  const price = (id: number) =>
    String(previous?.plan === id ? previous.amount : plans[id].amount);
  const [amount, setAmount] = useState(price(plan));
  const [method, setMethod] = useState(previous?.method ?? "Efectivo");
  const [chosenStart, setStart] = useState(day);
  const [error, setError] = useState("");
  const [number, complement] = member?.ci.split("-") ?? [];
  const renewing = !!member && !editing;
  const start = renewing ? day : chosenStart;
  const end =
    start && start.length === 10 ? plusMonths(start, plans[plan].months) : "";
  return (
    <form
      className="enroll"
      onSubmit={(e) => {
        e.preventDefault();
        if (!editing && (!end || end <= day))
          return setError("La fecha elegida ya deja el plan vencido.");
        const period: Period = {
          plan,
          start,
          end,
          method,
          amount: Number(amount),
          visits: [],
        };
        if (renewing) {
          if (!["Vencida", "Agotada"].includes(status(member.periods[0], day)))
            return setError("Esta membresía aún no necesita renovarse.");
          save({ ...member, periods: [period, ...member.periods] });
          return;
        }
        const data = new FormData(e.currentTarget);
        const name = String(data.get("name")).trim().replace(/\s+/g, " ");
        const digits = String(data.get("ci")).trim();
        const extra = String(data.get("complement") ?? "")
          .trim()
          .toUpperCase();
        const ci = digits + (extra ? "-" + extra : "");
        if (!/\p{L}/u.test(name) || name.length < 2)
          return setError("Ingresá el nombre del cliente.");
        if (!/^\d+$/.test(digits))
          return setError("Ingresá solo números en la cédula de identidad.");
        if (extra && !/^[A-Z0-9]{2}$/.test(extra))
          return setError(
            "El complemento lleva dos caracteres, por ejemplo 1K.",
          );
        const duplicate = members.find(
          (m) => m.id !== member?.id && m.ci === ci,
        );
        if (duplicate)
          return setError(
            "Ese carnet ya pertenece a " +
              duplicate.name +
              ". Abrí su ficha en Clientes.",
          );
        save({
          id: member?.id ?? crypto.randomUUID(),
          name,
          ci,
          periods: member?.periods ?? [period],
        });
      }}
    >
      {renewing && previous ? (
        <div className="renewInfo">
          <h3>{member.name}</h3>
          <p>CI {member.ci}</p>
          <p>
            {plans[previous.plan].name} ·{" "}
            {previous.end <= day
              ? "Venció el " + pretty(previous.end)
              : "Ingresos agotados"}
          </p>
          <p>
            Último pago · Bs {previous.amount} · {previous.method}
          </p>
        </div>
      ) : (
        <>
          <label>
            Nombre y apellido
            <input
              name="name"
              required
              maxLength={60}
              placeholder="Ej. Lucía Morales"
              defaultValue={member?.name}
            />
          </label>
          <div className="ciFields">
            <label>
              Cédula de identidad
              <input
                name="ci"
                required
                maxLength={20}
                inputMode="numeric"
                placeholder="Ej. 7348261"
                defaultValue={number}
              />
            </label>

            <label>
              Complemento (opcional)
              <input
                name="complement"
                maxLength={2}
                placeholder="Ej. 1K"
                defaultValue={complement}
                autoCapitalize="characters"
              />
            </label>
          </div>
        </>
      )}
      {!editing && (
        <>
          <div className="pair">
            <label>
              Plan
              <select
                value={plan}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setPlan(id);
                  setAmount(price(id));
                }}
              >
                {plans.map((p, i) => (
                  <option key={i} value={i}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            {renewing ? (
              <div className="renewDates" aria-live="polite">
                Nuevo período
                <b>
                  {pretty(day)} – {pretty(end)}
                </b>
              </div>
            ) : (
              <label>
                Inicio
                <input
                  required
                  type="date"
                  min="2000-01-01"
                  max="2099-12-31"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </label>
            )}
          </div>
          <p className="period">
            {plan === 2 ? "30 ingresos en 3 meses" : "1 mes calendario"} ·{" "}
            {renewing ? (
              "La misma tarjeta QR sigue válida."
            ) : (
              <>
                Vence el <b>{end && pretty(end)}</b>
              </>
            )}
          </p>
          <div className="pair">
            <label>
              Pago recibido (Bs)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                max="99999"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <fieldset>
              <legend>Forma de pago</legend>
              <div>
                {["Efectivo", "QR"].map((m, i) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={method === m}
                    onClick={() => setMethod(m)}
                  >
                    {i ? <QrCode /> : <Banknote />}
                    {m}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <p>
            Importes de ejemplo. Al guardar se registra el pago recibido en
            recepción. No se procesa ningún cobro.
          </p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary">
        <Check />
        {editing
          ? "Guardar cambios"
          : member
            ? "Confirmar renovación"
            : "Registrar cliente"}
      </button>
    </form>
  );
}

export function Profile({
  member: m,
  day,
  action,
  enter,
}: {
  member: Member;
  day: string;
  action: (mode: "edit" | "renew") => void;
  enter: () => void;
}) {
  const code = useRef<HTMLCanvasElement>(null);
  const p = m.periods[0],
    state = status(p, day),
    today = todayVisit(m, day);
  function download() {
    const card = document.createElement("canvas");
    card.width = 1120;
    card.height = 580;
    const ctx = card.getContext("2d")!;
    ctx.fillStyle = "#131316";
    ctx.fillRect(0, 0, 1120, 580);
    ctx.fillStyle = "#ef302b";
    ctx.fillRect(0, 0, 1120, 14);
    ctx.font = "italic 800 68px Barlow Condensed, sans-serif";
    ctx.fillText("HAVEN GYM", 54, 114);
    ctx.fillStyle = "white";
    ctx.font = "600 44px Barlow, sans-serif";
    ctx.fillText(m.name, 54, 230, 550);
    ctx.font = "32px Barlow, sans-serif";
    ctx.fillText(plans[p.plan].name, 54, 290);
    ctx.fillText("Inicio   " + pretty(p.start), 54, 410);
    ctx.fillText("Vence   " + pretty(p.end), 54, 466);
    ctx.drawImage(code.current!, 634, 70, 440, 440);
    const link = document.createElement("a");
    link.href = card.toDataURL();
    link.download = "Haven-" + m.name + ".png";
    link.click();
  }
  return (
    <>
      <div className="pass">
        <div>
          <img src="./assets/logo.png" alt="Haven Gym" />
          <h3>{m.name}</h3>
          <p>
            {plans[p.plan].name} · {state}
          </p>
        </div>
        <QRCodeCanvas
          value={"HAVEN:" + m.id}
          size={440}
          level="M"
          marginSize={4}
          ref={code}
        />
        <div className="validity">
          <span>
            Inicio <b>{pretty(p.start)}</b>
          </span>
          <span>
            Vencimiento <b>{pretty(p.end)}</b>
          </span>
        </div>
      </div>
      <div className="inline">
        <span>CI {m.ci}</span>
        <button onClick={() => action("edit")}>
          <PenLine />
          Editar datos
        </button>
      </div>
      <div className="profileActions">
        <button onClick={download}>
          <Download />
          Guardar tarjeta
        </button>
        {eligible(p, day) ? (
          <button className="primary" disabled={!!today} onClick={enter}>
            {today ? (
              <>
                <Check />
                Ingresó {today.time}
              </>
            ) : (
              <>
                <LogIn />
                Marcar ingreso
              </>
            )}
          </button>
        ) : (
          state !== "Pendiente" && (
            <button className="primary" onClick={() => action("renew")}>
              <RefreshCw />
              Renovar plan
            </button>
          )
        )}
      </div>
      <div className="inline">
        <b>Asistencia del período</b>
        <b>
          {p.visits.length} {p.visits.length === 1 ? "día" : "días"}
          {p.plan === 2 ? " · " + (30 - p.visits.length) + " disponibles" : ""}
        </b>
      </div>
      <div className="punch">
        {Array.from({ length: Math.max(30, p.visits.length) }, (_, i) => {
          const v = p.visits[p.visits.length - i - 1];
          return (
            <span
              key={i}
              className={v ? "used" : ""}
              title={v && pretty(v.day) + " · " + v.time}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
      {m.periods.map((period, i) => (
        <details key={i} open={!i}>
          <summary>
            {i
              ? plans[period.plan].name + " · " + pretty(period.start)
              : "Pago e historial"}{" "}
            · {period.visits.length} ingresos
          </summary>
          <p>
            {pretty(period.start)} – {pretty(period.end)}
            <br />
            Pago de la membresía · Bs {period.amount} · {period.method}
          </p>
          {!period.visits.length && <p>Sin ingresos registrados.</p>}
          {period.visits.map((v) => (
            <div key={v.day} className="visit">
              <span>{pretty(v.day)}</span>
              <b>{v.time}</b>
            </div>
          ))}
        </details>
      ))}
    </>
  );
}
