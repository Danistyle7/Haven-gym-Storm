import { useEffect, useRef, useState, lazy, Suspense } from "react";
import {
  Users,
  ScanLine,
  ArrowLeft,
  UserPlus,
  Search,
  X,
  Check,
  LogIn,
  ChevronRight,
  CalendarClock,
  CircleAlert,
  ContactRound,
  RefreshCw,
  CalendarDays,
} from "lucide-react";
import {
  storageKey,
  normalize,
  samples,
  upgradeSamples,
  pretty,
  plans,
  eligible,
  now,
  status,
  todayVisit,
  type Member,
} from "./club";
import { Enrollment, Profile } from "./Member";
import "./admin.css";
const Scanner = lazy(() => import("./Scanner"));
const Classes = lazy(() => import("./Classes"));
function DailyLog({
  members,
  day,
  profile,
}: {
  members: Member[];
  day: string;
  profile: (m: Member) => void;
}) {
  const [selected, setDate] = useState("");
  const date = selected || day;
  const visits = members
    .flatMap((m) => {
      const visit = todayVisit(m, date);
      return visit ? [{ m, ...visit }] : [];
    })
    .sort((a, b) => b.time.localeCompare(a.time));
  return (
    <section className="daily">
      <div className="dailyHead">
        <div>
          <b>{visits.length}</b> {visits.length === 1 ? "ingreso" : "ingresos"}{" "}
          {day === date ? "hoy" : "el " + pretty(date)}
        </div>
        {date !== day && <button onClick={() => setDate("")}>Hoy</button>}
        <input
          type="date"
          max={day}
          aria-label="Consultar ingresos por fecha"
          value={date}
          onChange={(e) => {
            if (e.target.value <= day) setDate(e.target.value);
          }}
        />
      </div>
      <div className="recent">
        {visits.map(({ m, time }) => (
          <button key={m.id} onClick={() => profile(m)}>
            <Check />
            <span>
              {m.name}
              <small>{time}</small>
            </span>
          </button>
        ))}
        {!visits.length && <p>Sin ingresos registrados en esta fecha.</p>}
      </div>
    </section>
  );
}
type Mode = "new" | "scan" | "profile" | "edit" | "renew" | "";
const titles = {
  new: "Nuevo cliente",
  scan: "Escanear tarjeta",
  profile: "Ficha del cliente",
  edit: "Editar cliente",
  renew: "Renovar membresía",
};
function load() {
  const data = localStorage.getItem(storageKey);
  const initial: Member[] = data ? JSON.parse(data) : samples(now().day);
  if (data) upgradeSamples(initial);
  const updated = JSON.stringify(initial);
  if (updated !== data) localStorage.setItem(storageKey, updated);
  return initial;
}
export default function Admin({
  attendance,
  classes,
}: {
  attendance: boolean;
  classes: boolean;
}) {
  const [members, set] = useState(load);
  const [day, date] = useState(now().day);
  const [mode, open] = useState<Mode>("");
  const [id, select] = useState("");
  const [q, search] = useState("");
  const [filter, filterBy] = useState("");
  const [plan, byPlan] = useState("");
  const [order, sort] = useState(
    attendance ? "Último ingreso" : "Más recientes",
  );
  const [notice, notify] = useState({ text: "", error: false, undo: "" });
  const [error, fail] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const timer = useRef<number>(0);
  const current = members.find((m) => m.id === id);
  useEffect(() => {
    const interval = setInterval(() => date(now().day), 15000);
    function sync(e: StorageEvent) {
      if (e.key === storageKey && e.newValue) {
        set(JSON.parse(e.newValue));
        open("");
        fail("Se actualizaron los datos desde otra pestaña.");
      }
    }
    addEventListener("storage", sync);
    return () => {
      clearInterval(interval);
      clearTimeout(timer.current);
      removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (mode && !d.open) d.showModal();
    if (mode === "new" || mode === "edit")
      d.querySelector<HTMLInputElement>("[name=name]")?.focus();
    if (!mode) d.close();
    d.scrollTop = 0;
  }, [mode]);
  function message(text: string, error = false, undo = "") {
    notify({ text, error, undo });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => notify({ text: "", error: false, undo: "" }),
      7000,
    );
  }
  function save(m: Member) {
    const next = members.some((x) => x.id === m.id)
      ? members.map((x) => (x.id === m.id ? m : x))
      : [m, ...members];
    try {
      if (localStorage.getItem(storageKey) !== JSON.stringify(members)) {
        set(load());
        open("");
        fail("La lista cambió. Revisá los datos antes de repetir la acción.");
        return false;
      }
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      fail(
        "No se pudo guardar en este navegador. Revisá el almacenamiento local.",
      );
      return false;
    }
    set(next);
    fail("");
    return true;
  }
  function profile(m: Member) {
    select(m.id);
    open("profile");
  }
  function mark(m: Member, source = "Recepción", continuous = false) {
    const stamp = now(),
      p = m.periods[0],
      existing = todayVisit(m, stamp.day);
    date(stamp.day);
    if (existing || !eligible(p, stamp.day)) {
      if (!continuous) profile(m);
      message(
        m.name +
          " · " +
          (existing
            ? "Ya ingresó a las " + existing.time
            : "Membresía " + status(p, stamp.day).toLowerCase()),
        true,
      );
      return;
    }
    const visits = [{ ...stamp, source }, ...p.visits];
    if (save({ ...m, periods: [{ ...p, visits }, ...m.periods.slice(1)] })) {
      if (mode === "scan" && !continuous) open("");
      search("");
      message(
        m.name + " · Ingreso " + stamp.time + " · Visita " + visits.length,
        false,
        m.id,
      );
    }
  }
  function undo() {
    const m = members.find((x) => x.id === notice.undo);
    if (!m || m.periods[0].visits[0]?.day !== now().day) return;
    const [p, ...past] = m.periods;
    if (save({ ...m, periods: [{ ...p, visits: p.visits.slice(1) }, ...past] }))
      message("Ingreso anulado");
  }
  const rows = members.map((m, index) => {
    const p = m.periods[0],
      v = todayVisit(m, day),
      state = status(p, day);
    const last = m.periods.find((x) => x.visits.length)?.visits[0];
    return { m, index, p, v, state, last };
  });
  const results = rows.filter(
    ({ m, p, v, state }) =>
      (!q ||
        normalize(m.name).includes(normalize(q)) ||
        normalize(m.ci).includes(normalize(q))) &&
      (!plan || plans[p.plan].name === plan) &&
      (!filter ||
        (filter === "Hoy"
          ? !!v
          : filter === "Sin marcar"
            ? !v && eligible(p, day)
            : filter === "Vencida"
              ? ["Vencida", "Agotada"].includes(state)
              : state === filter)),
  );
  results.sort((a, b) => {
    if (order === "Nombre A–Z") return a.m.name.localeCompare(b.m.name, "es");
    if (order === "Vencimiento") return a.p.end.localeCompare(b.p.end);
    if (order === "Último ingreso")
      return ((b.last?.day ?? "") + (b.last?.time ?? "")).localeCompare(
        (a.last?.day ?? "") + (a.last?.time ?? ""),
      );
    return a.index - b.index;
  });
  const stats = [
    { label: "Clientes", icon: Users, key: "", count: rows.length },
    {
      label: "Ingresos hoy",
      icon: ScanLine,
      key: "Hoy",
      count: rows.filter((r) => r.v).length,
    },
    {
      label: "Vencen en 5 días",
      icon: CalendarClock,
      key: "Por vencer",
      count: rows.filter((r) => r.state === "Por vencer").length,
    },
    {
      label: "Sin vigencia",
      icon: CircleAlert,
      key: "Vencida",
      count: rows.filter((r) => ["Vencida", "Agotada"].includes(r.state))
        .length,
    },
  ];
  const toast = notice.text && (
    <div role="status" className={"notice " + (notice.error ? "warn" : "")}>
      {notice.error ? <CircleAlert /> : <Check />}
      {notice.text}
      {notice.undo && <button onClick={undo}>Deshacer</button>}
      <button aria-label="Ocultar aviso" onClick={() => message("")}>
        <X />
      </button>
    </div>
  );
  return (
    <div className="admin">
      <div className="mast">
        <div className="shell">
          <img src="./assets/logo.png" alt="Haven Gym" />
          <a
            href="#clientes"
            aria-current={!attendance && !classes ? "page" : undefined}
          >
            <Users />
            Clientes
          </a>
          <a href="#ingresos" aria-current={attendance ? "page" : undefined}>
            <ScanLine />
            Asistencia
          </a>
          <a href="#clases" aria-current={classes ? "page" : undefined}>
            <CalendarDays />
            Clases
          </a>
          <a href="#inicio">
            <ArrowLeft />
            Sitio web
          </a>
        </div>
      </div>
      {classes ? (
        <Suspense fallback="Abriendo agenda…">
          <Classes members={members} today={day} />
        </Suspense>
      ) : (
        <>
          <main className="shell">
            <div className="heading">
              <div>
                <div className="eyebrow">
                  Administración · Demo local · {pretty(day)}
                </div>
                <h1>{attendance ? "Control de asistencia" : "Clientes"}</h1>
              </div>
              <div className="buttons">
                <button
                  className={attendance ? "primary" : ""}
                  onClick={() => open("scan")}
                >
                  <ScanLine />
                  Escanear QR
                </button>
                <button
                  className={!attendance ? "primary" : ""}
                  onClick={() => {
                    select("");
                    open("new");
                  }}
                >
                  <UserPlus />
                  Nuevo cliente
                </button>
              </div>
            </div>
            {attendance ? (
              <DailyLog members={members} day={day} profile={profile} />
            ) : (
              <div className="stats">
                {stats.map(({ key, label, count, icon: Icon }) => (
                  <button
                    key={key}
                    aria-pressed={filter === key}
                    onClick={() => {
                      filterBy(filter === key ? "" : key);
                      search("");
                      byPlan("");
                    }}
                  >
                    <Icon />
                    <span>
                      {label}
                      <b>{count}</b>
                    </span>
                  </button>
                ))}
              </div>
            )}
            <section className="directory">
              <div className="tools">
                <div className="find">
                  <Search />
                  <input
                    type="search"
                    aria-label="Buscar cliente"
                    placeholder="Buscar por nombre o CI"
                    value={q}
                    onChange={(e) => search(e.target.value)}
                    onKeyDown={(e) => {
                      if (
                        e.key !== "Enter" ||
                        !attendance ||
                        e.nativeEvent.isComposing
                      )
                        return;
                      e.preventDefault();
                      const exact = results.find(
                        (r) => q.trim().toUpperCase() === r.m.ci,
                      );
                      if (exact) mark(exact.m);
                      else
                        message(
                          "No hay coincidencia exacta. Revisá el CI o los filtros.",
                          true,
                        );
                    }}
                  />
                </div>
                <select
                  aria-label="Estado"
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                >
                  <option value="">Todos los estados</option>
                  <option>Activa</option>
                  <option>Por vencer</option>
                  <option value="Vencida">Vencida o agotada</option>
                  <option>Pendiente</option>
                  <option value="Hoy">Ingresaron hoy</option>
                  <option value="Sin marcar">Sin marcar hoy</option>
                </select>
                <select
                  aria-label="Plan"
                  value={plan}
                  onChange={(e) => byPlan(e.target.value)}
                >
                  <option value="">Todos los planes</option>
                  {plans.map((p) => (
                    <option key={p.name}>{p.name}</option>
                  ))}
                </select>
                <select
                  aria-label="Ordenar"
                  value={order}
                  onChange={(e) => sort(e.target.value)}
                >
                  {[
                    "Más recientes",
                    "Nombre A–Z",
                    "Vencimiento",
                    "Último ingreso",
                  ].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div className="summary">
                {results.length} de {members.length} clientes{" "}
                {attendance &&
                  " · Escribí el CI completo y pulsá Enter para marcar."}
                {(q || filter || plan) && (
                  <button
                    onClick={() => {
                      search("");
                      filterBy("");
                      byPlan("");
                    }}
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
              <div className="record headings">
                <span>Cliente</span>
                <span>Plan</span>
                <span>Vencimiento</span>
                <span>Estado</span>
                <span>Último ingreso</span>
                <span>Hoy</span>
              </div>
              {!results.length && (
                <div className="empty">
                  <ContactRound />
                  Sin coincidencias. Revisá el nombre, el carnet o los filtros.
                </div>
              )}
              {results.map(({ m, p, v, state, last }) => (
                <div className="record" key={m.id}>
                  <button className="identity" onClick={() => profile(m)}>
                    <span>
                      {m.name
                        .split(" ")
                        .slice(0, 2)
                        .map((s) => s[0])
                        .join("")}
                    </span>
                    <div>
                      {m.name}
                      <small>CI {m.ci}</small>
                    </div>
                  </button>
                  <div>
                    {plans[p.plan].name}
                    <small>{p.visits.length} visitas</small>
                  </div>
                  <div>
                    <small className="mobile">Vence</small>
                    {pretty(p.end)}
                  </div>
                  <span className={"badge " + state.split(" ")[0]}>
                    {state}
                  </span>
                  <div className="last">
                    {last ? (
                      <>
                        {last.day === day ? "Hoy" : pretty(last.day)}
                        <small>{last.time}</small>
                      </>
                    ) : (
                      "Sin visitas"
                    )}
                  </div>
                  {state === "Vencida" || state === "Agotada" ? (
                    <button
                      className="primary renew"
                      onClick={() => {
                        message("");
                        select(m.id);
                        open("renew");
                      }}
                    >
                      <RefreshCw />
                      Renovar
                    </button>
                  ) : v ? (
                    <button className="done" onClick={() => profile(m)}>
                      <Check />
                      {v.time}
                    </button>
                  ) : eligible(p, day) ? (
                    <button className="mark" onClick={() => mark(m)}>
                      <LogIn />
                      Marcar
                    </button>
                  ) : (
                    <button onClick={() => profile(m)}>Ver ficha</button>
                  )}
                  <button
                    className="more"
                    aria-label={"Ficha de " + m.name}
                    onClick={() => profile(m)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              ))}
            </section>
            <p className="hint">
              Demo local · Usá datos ficticios. Los registros se guardan solo en
              este navegador. Horario de Bolivia.
            </p>
            {!mode && (
              <>
                {error && <p role="alert">{error}</p>}
                {toast}
              </>
            )}
          </main>
          <dialog
            ref={dialog}
            aria-labelledby="modal-title"
            onCancel={() => open("")}
          >
            {mode && (
              <>
                <div className="modalTitle">
                  <h2 id="modal-title">{titles[mode]}</h2>
                  <button aria-label="Cerrar" onClick={() => open("")}>
                    <X />
                  </button>
                </div>
                <div className="body" key={mode}>
                  {error && <p role="alert">{error}</p>}
                  {toast}
                  {mode === "scan" ? (
                    <Suspense fallback="Preparando lector…">
                      <Scanner
                        onRead={(value, continuous) => {
                          const m = members.find(
                            (x) => "HAVEN:" + x.id === value,
                          );
                          if (m) mark(m, "QR", continuous);
                          else
                            message(
                              "QR desconocido. Usá una tarjeta de esta demo.",
                              true,
                            );
                        }}
                      />
                    </Suspense>
                  ) : mode === "profile" && current ? (
                    <Profile
                      member={current}
                      day={day}
                      action={(next) => {
                        message("");
                        open(next);
                      }}
                      enter={() => mark(current)}
                    />
                  ) : (
                    <Enrollment
                      member={current}
                      members={members}
                      editing={mode === "edit"}
                      day={day}
                      save={(m) => {
                        if (save(m)) {
                          profile(m);
                          message(
                            mode === "new"
                              ? "Cliente registrado"
                              : mode === "renew"
                                ? "Membresía renovada"
                                : "Datos actualizados",
                          );
                        }
                      }}
                    />
                  )}
                </div>
              </>
            )}
          </dialog>
        </>
      )}
    </div>
  );
}
