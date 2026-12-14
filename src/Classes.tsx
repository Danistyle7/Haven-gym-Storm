import { useState, useEffect, useRef } from "react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Users,
  Clock3,
  ListChecks,
  Armchair,
} from "lucide-react";
import { type Member, pretty, shift } from "./club";
import {
  type Session,
  key,
  initial,
  available,
  percent,
  totals,
  sortSessions,
  weekdays,
  monday,
} from "./schedule";
import { ClassForm, Roster } from "./ClassForms";
import "./classes.css";

function Results({ rows }: { rows: Session[] }) {
  const [by, group] = useState<"name" | "coach" | "start">("name");
  const groups = [...new Set(rows.map((s) => s[by]))]
    .map((label) => ({ label, ...totals(rows.filter((s) => s[by] === label)) }))
    .sort(
      (a, b) =>
        b.booked / b.capacity - a.booked / a.capacity || b.waiting - a.waiting,
    );
  return (
    <section className="analysis">
      <div className="comparison">
        <h2>Demanda y asistencia</h2>
        <select
          aria-label="Comparar por"
          value={by}
          onChange={(e) => group(e.target.value as typeof by)}
        >
          <option value="name">Por actividad</option>
          <option value="start">Por horario</option>
          <option value="coach">Por instructor</option>
        </select>
      </div>
      <p>
        De mayor a menor ocupación. La asistencia compara presentes y reservas
        únicamente en clases con lista cerrada.
      </p>
      {groups.map((g) => (
        <div className="ranking" key={g.label}>
          <div>
            <b>{g.label}</b>
            <small>
              {g.booked} de {g.capacity} cupos
            </small>
          </div>
          <div>
            <b>{percent(g.booked, g.capacity)}</b>
            <small>Ocupación</small>
            <progress value={g.booked} max={g.capacity} />
          </div>
          <div>
            <b>{g.full}</b>
            <small>Clases llenas</small>
          </div>
          <div>
            <b>{g.free}</b>
            <small>Cupos libres</small>
          </div>
          <div>
            <b>{g.waiting}</b>
            <small>En espera</small>
          </div>
          <div>
            <b>{percent(g.attended, g.expected)}</b>
            <small>
              {g.expected
                ? g.attended + "/" + g.expected + " asistieron"
                : g.completed
                  ? "Sin reservas"
                  : "Sin listas cerradas"}
            </small>
          </div>
        </div>
      ))}
      {!groups.length && <p>Sin clases para comparar en este período.</p>}
    </section>
  );
}

export default function Classes({
  members,
  today,
}: {
  members: Member[];
  today: string;
}) {
  const [all, set] = useState(() => initial(members, today));
  const [week, go] = useState(() => monday(today));
  const [mode, show] = useState<"list" | "form" | "">("");
  const [target, select] = useState<Session>();
  const [analysis, compare] = useState(false);
  const [span, range] = useState(1);
  const [activity, filter] = useState("");
  const [coach, instructor] = useState("");
  const [view, choose] = useState("");
  const [notice, say] = useState("");
  const [error, fail] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    if (mode && !d.open) d.showModal();
    if (!mode) d.close();
    d.scrollTop = 0;
  }, [mode]);
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === key && e.newValue) {
        set(JSON.parse(e.newValue));
        show("");
        say("Agenda actualizada desde otra pestaña.");
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => say(""), 4500);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  const days = weekdays.map((_, i) => shift(week, i));
  const from = analysis ? shift(week, -7 * (span - 1)) : week;
  const rows = all
    .filter(
      (s) =>
        s.day >= from &&
        s.day <= days[6] &&
        (!activity || activity === s.name) &&
        (!coach || coach === s.coach),
    )
    .sort(sortSessions);
  const live = rows.filter((s) => !s.cancelled);
  const stats = totals(live);
  const visible =
    view === "Canceladas"
      ? rows.filter((s) => s.cancelled)
      : live.filter(
          (s) =>
            !view ||
            (view === "Llenas"
              ? !available(s)
              : view === "Con cupos"
                ? available(s) > 0
                : view === "En espera"
                  ? s.waiting.length > 0
                  : !s.closed),
        );
  const dates = days.filter((d, i) => i < 5 || rows.some((s) => s.day === d));
  const clear = () => {
    filter("");
    instructor("");
    choose("");
  };
  function begin(s?: Session) {
    say("");
    fail("");
    select(
      s ?? {
        id: "",
        name: "",
        coach: "",
        room: "",
        day: days.includes(today) || week < today ? today : week,
        start: "16:00",
        end: "17:00",
        limit: 10,
        booked: [],
        waiting: [],
        present: [],
        closed: false,
        cancelled: false,
      },
    );
    show(s ? "list" : "form");
  }
  function commit(batch: Session[], msg: string) {
    const next = all
      .filter((s) => !batch.some((b) => b.id === s.id))
      .concat(batch);
    try {
      if (localStorage.getItem(key) !== JSON.stringify(all)) {
        set(initial(members, today));
        show("");
        say("La agenda cambió. Volvé a abrir la clase.");
        return;
      }
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      fail("No se pudo guardar. Revisá el almacenamiento del navegador.");
      return;
    }
    fail("");
    set(next);
    select(batch[0]);
    say(msg);
    if (mode === "form") {
      clear();
      go(monday(batch[0].day));
      compare(false);
      show("list");
    }
  }
  const msg = error ? (
    <p role="alert">{error}</p>
  ) : notice ? (
    <div className="notice" role="status">
      {notice}
    </div>
  ) : null;
  return (
    <main className="shell calendar">
      <div className="heading">
        <div>
          <div className="eyebrow">
            Administración · Demo local · {pretty(today)}
          </div>
          <h1>Clases y reservas</h1>
        </div>
        <div className="buttons">
          <button onClick={() => compare(!analysis)}>
            {analysis ? (
              <>
                <CalendarDays />
                Cronograma
              </>
            ) : (
              <>
                <ChartNoAxesCombined />
                Resultados
              </>
            )}
          </button>
          <button className="primary" onClick={() => begin()}>
            <Plus />
            Nueva clase
          </button>
        </div>
      </div>
      <div className="weekBar">
        <div className="range">
          <button
            aria-label="Semana anterior"
            onClick={() => go(shift(week, -7))}
          >
            <ChevronLeft />
          </button>
          <b>
            {pretty(from)} – {pretty(days[6])}
          </b>
          <button
            aria-label="Semana siguiente"
            onClick={() => go(shift(week, 7))}
          >
            <ChevronRight />
          </button>
          <button onClick={() => go(monday(today))}>Hoy</button>
        </div>
        <div className="filters">
          {(["name", "coach"] as const).map((field, i) => (
            <select
              key={field}
              aria-label={i ? "Instructor" : "Actividad"}
              value={i ? coach : activity}
              onChange={(e) => (i ? instructor : filter)(e.target.value)}
            >
              <option value="">{i ? "Instructores" : "Actividades"}</option>
              {[...new Set(all.map((s) => s[field]))].sort().map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
          {analysis ? (
            <select
              aria-label="Período de resultados"
              value={span}
              onChange={(e) => range(Number(e.target.value))}
            >
              <option value={1}>1 semana</option>
              <option value={3}>3 semanas</option>
              <option value={4}>4 semanas</option>
              <option value={8}>8 semanas</option>
            </select>
          ) : (
            <select
              aria-label="Filtrar clases"
              value={view}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Todas</option>
              {[
                "Llenas",
                "Con cupos",
                "En espera",
                "Sin cerrar",
                "Canceladas",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
        </div>
      </div>
      <div className="stats">
        <div>
          <Users />
          <span>
            {analysis && span > 1
              ? "Ocupación del período"
              : "Ocupación semanal"}
            <b>{percent(stats.booked, stats.capacity)}</b>
            <small>
              {stats.booked} de {stats.capacity} cupos
            </small>
          </span>
        </div>
        <div>
          <ListChecks />
          <span>
            Clases llenas
            <b>
              {stats.full} / {live.length}
            </b>
            <small>{stats.free} cupos libres</small>
          </span>
        </div>
        <div>
          <Armchair />
          <span>
            En espera<b>{stats.waiting}</b>
            <small>Solicitudes</small>
          </span>
        </div>
        <div>
          <Clock3 />
          <span>
            Asistencia real<b>{percent(stats.attended, stats.expected)}</b>
            <small>
              {stats.completed === 1
                ? "1 lista cerrada"
                : stats.completed + " listas cerradas"}
            </small>
          </span>
        </div>
      </div>
      {analysis ? (
        <Results rows={live} />
      ) : (
        <>
          <div className="boardHead">
            <h2>Cronograma</h2>
            <p>
              {visible.length} clases · {view || "Toda la semana"}{" "}
              {(activity || coach || view) && (
                <button onClick={clear}>Limpiar filtros</button>
              )}
            </p>
          </div>
          {!visible.length ? (
            <div className="empty">Sin clases para esta selección.</div>
          ) : (
            <div
              className="board"
              style={{
                gridTemplateColumns:
                  "repeat(" + dates.length + ",minmax(0,1fr))",
              }}
            >
              {dates.map((date, i) => (
                <section className={date === today ? "today" : ""} key={date}>
                  <h3>
                    {weekdays[i]} <span>{Number(date.slice(-2))}</span>
                  </h3>
                  {visible
                    .filter((s) => s.day === date)
                    .map((s) => {
                      const free = available(s);
                      return (
                        <button
                          className={
                            "lesson " +
                            (s.cancelled
                              ? "cancelled"
                              : s.closed
                                ? "closed"
                                : free === 0
                                  ? "full"
                                  : free <= 2
                                    ? "near"
                                    : "open")
                          }
                          key={s.id}
                          onClick={() => begin(s)}
                        >
                          <span>
                            {s.start} – {s.end}
                          </span>
                          <b>{s.name}</b>
                          <small>{s.coach}</small>
                          <progress value={s.booked.length} max={s.limit} />
                          <span className="level">
                            {s.cancelled
                              ? "Cancelada"
                              : s.closed
                                ? s.present.length +
                                  "/" +
                                  s.booked.length +
                                  " presentes"
                                : s.booked.length +
                                  "/" +
                                  s.limit +
                                  " · " +
                                  (!free
                                    ? "Llena"
                                    : free === 1
                                      ? "1 libre"
                                      : free + " libres")}
                          </span>
                          {!!s.waiting.length && !s.cancelled && (
                            <small>{s.waiting.length} en espera</small>
                          )}
                        </button>
                      );
                    })}
                  {!visible.some((s) => s.day === date) && (
                    <small>Sin clases</small>
                  )}
                </section>
              ))}
            </div>
          )}
        </>
      )}
      <p className="hint">
        Datos de demostración · Los horarios, instructores y cupos se guardan en
        este navegador. Los totales semanales excluyen cancelaciones.
      </p>
      {!mode && msg}
      <dialog
        ref={dialog}
        aria-labelledby="classTitle"
        onCancel={() => show("")}
      >
        <div className="modalTitle">
          <h2 id="classTitle">
            {mode === "list"
              ? "Reservas y asistencia"
              : target?.id
                ? "Editar clase"
                : "Nueva clase"}
          </h2>
          <button aria-label="Cerrar" onClick={() => show("")}>
            <X />
          </button>
        </div>
        <div className="body" key={mode}>
          {mode && msg}
          {target && mode === "form" && (
            <ClassForm
              all={all}
              members={members}
              today={today}
              session={target}
              back={() => show(target.id ? "list" : "")}
              save={(batch) =>
                commit(
                  batch,
                  target.id
                    ? "Cambios guardados"
                    : batch.length === 1
                      ? "Clase creada"
                      : batch.length + " clases creadas",
                )
              }
            />
          )}
          {target && mode === "list" && (
            <Roster
              all={all}
              members={members}
              today={today}
              session={target}
              edit={() => {
                say("");
                show("form");
              }}
              save={(s, text) => commit([s], text)}
            />
          )}
        </div>
      </dialog>
    </main>
  );
}
