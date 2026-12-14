import { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  key,
  monday,
  template,
  weekdays,
  sortSessions,
  type Session,
} from "./schedule";
import { now, shift, pretty } from "./club";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  MapPin,
  Menu,
  X,
  LayoutGrid,
  UserRoundPlus,
  ScanLine,
  CalendarCheck2,
  Plus,
  Minus,
  MessageCircle,
  Play,
  ArrowUp,
} from "lucide-react";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./style.css";

const whatsapp = "https://wa.me/59162445928";
const links = [
  ["inicio", "Inicio"],
  ["club", "El club"],
  ["disciplinas", "Disciplinas"],
  ["horarios", "Horarios"],
  ["ubicacion", "Ubicación"],
];
const videos = [
  ["instalaciones", "Recorré el gimnasio", "7660511912853097746"],
  ["gluty-zone", "Conocé la Gluty Zone", "7612129932596071698"],
  ["clases", "Descubrí FIGHT-DO", "7630973937635052808"],
];
const slides = [
  [
    "cardio",
    "Forjá tu",
    "leyenda.",
    "Musculación, cardio y clases grupales en un solo lugar. Entrená en Haven Gym, frente al Parque Lincoln.",
  ],
  [
    "hero",
    "Ganá",
    "fuerza.",
    "Entrená con barras, discos y máquinas. Construí tu rutina de musculación a tu ritmo.",
  ],
  [
    "clases",
    "Sumate al",
    "equipo.",
    "Del ritmo del spinning a la calma del yoga. Encontrá una clase para compartir tu entrenamiento.",
  ],
];
const access = [
  {
    icon: UserRoundPlus,
    title: "Clientes",
    desc: "Registrar y consultar socios",
  },
  {
    icon: ScanLine,
    title: "Ingreso al gym",
    desc: "Marcar la asistencia de socios",
  },
  {
    icon: CalendarCheck2,
    title: "Clases y reservas",
    desc: "Gestionar horarios, cupos y asistencia",
  },
];
const disciplines = [
  [
    "Musculación y cardio",
    "Combiná el trabajo de fuerza con pesas y máquinas con sesiones de resistencia en cinta.",
  ],
  [
    "Spinning",
    "Pedaleá en grupo al ritmo de la música, alternando subidas y tramos de velocidad.",
  ],
  [
    "Yoga y Pilates MAT",
    "Elegí yoga para trabajar posturas y respiración o Pilates en colchoneta para practicar estabilidad y control.",
  ],
  [
    "Funcional y Gluty Zone",
    "Entrená todo el cuerpo en circuitos de funcional o concentrá tu sesión en glúteos y piernas.",
  ],
  [
    "Baile fitness, UBOUND y FIGHT-DO",
    "Elegí entre coreografías, saltos en minitrampolín y secuencias de golpes y patadas sin contacto.",
  ],
];
function Header() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("inicio");
  useEffect(() => {
    const sections = [
      ...document.querySelectorAll<HTMLElement>("main section"),
    ];
    function update() {
      const end =
        window.innerHeight + scrollY >=
        document.documentElement.scrollHeight - 2;
      setActive(
        end
          ? "ubicacion"
          : sections.filter((s) => s.getBoundingClientRect().top <= 120).pop()
              ?.id || "inicio",
      );
    }
    update();
    window.addEventListener("scroll", update);
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div
        className="wrap bar"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
      >
        <a href="#inicio">
          <img className="logo" src="./assets/logo.png" alt="Haven Gym" />
        </a>
        <nav className={open ? "open" : ""} id="menu">
          {links.map(([id, name]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
            >
              {name}
            </a>
          ))}
        </nav>
        <a className="desk" href="#clientes">
          <LayoutGrid size={18} />
          Recepción
        </a>
        <button
          className="toggle"
          aria-label="Menú"
          aria-controls="menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Hero() {
  const [index, setIndex] = useState(0);
  const [photo, first, last, desc] = slides[index];
  return (
    <section id="inicio">
      <div className={"art " + photo} key={photo}>
        <img
          src={
            index === 0 ? "./assets/olimpo.png" : "./assets/" + photo + ".jpg"
          }
          alt=""
          fetchPriority="high"
        />
      </div>
      <div className="wrap stage">
        <div className="copy">
          <div className="label">
            <MapPin size={17} /> Cochabamba, Bolivia
          </div>
          <div aria-live="polite">
            <h1>
              {first}
              <br />
              <em>{last}</em>
            </h1>
            <p>{desc}</p>
          </div>
          <div className="actions">
            <a className="btn" href={whatsapp} target="_blank" rel="noopener">
              Quiero entrenar <ArrowUpRight />
            </a>
            <a className="btn line" href="#disciplinas">
              Ver disciplinas <ArrowDown />
            </a>
          </div>
        </div>
        <div className="controls">
          <b>0{index + 1}</b>
          <span>
            <i style={{ width: ((index + 1) * 100) / slides.length + "%" }} />
          </span>
          03
          {[-1, 1].map((d) => (
            <button
              key={d}
              aria-label={d === 1 ? "Siguiente" : "Anterior"}
              onClick={() =>
                setIndex((index + d + slides.length) % slides.length)
              }
            >
              {d === 1 ? <ArrowRight /> : <ArrowLeft />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
function Activities() {
  const [current, set] = useState(0);
  return (
    <section className="wrap split" id="disciplinas">
      <div>
        <div className="label">Entrená en Haven</div>
        <h2>
          Disciplinas<em>.</em>
        </h2>
        <a
          className="link"
          href={
            whatsapp +
            "?text=Hola%20Haven%2C%20quisiera%20consultar%20los%20horarios%20de%20clases."
          }
          target="_blank"
          rel="noopener"
        >
          Consultar horarios por WhatsApp <ArrowUpRight />
        </a>
      </div>
      <div>
        {disciplines.map(([name, desc], i) => (
          <div className="row" key={name}>
            <button
              aria-expanded={current === i}
              onClick={() => set(current === i ? -1 : i)}
            >
              {name}
              {current === i ? <Minus /> : <Plus />}
            </button>
            {current === i && <p>{desc}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
function Club() {
  return (
    <section id="club" className="wrap">
      <div className="label">Videos del club</div>
      <h2>
        Haven por <em>dentro.</em>
      </h2>
      <div className="films">
        {videos.map(([image, title, id]) => (
          <a
            key={id}
            href={"https://www.tiktok.com/@haven.gym/video/" + id}
            target="_blank"
            rel="noopener"
          >
            <img src={"./assets/" + image + ".jpg"} alt="" loading="lazy" />
            <span>
              <Play size={20} fill="currentColor" />
            </span>
            <div>
              <small>
                Ver en TikTok <ArrowUpRight size={14} />
              </small>
              <strong>{title}</strong>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
function Schedule() {
  const today = now().day;
  const [week, setWeek] = useState(monday(today));
  const [day, select] = useState((new Date(today).getUTCDay() + 6) % 7);
  const [saved, setSaved] = useState(() => localStorage.getItem(key));
  useEffect(() => {
    function change(e: StorageEvent) {
      if (e.key === key) setSaved(e.newValue);
    }
    window.addEventListener("storage", change);
    return () => window.removeEventListener("storage", change);
  }, []);
  const date = shift(week, day);
  const list: Session[] = saved ? JSON.parse(saved) : template(week);
  const classes = list
    .filter((s) => s.day === date && !s.cancelled)
    .sort(sortSessions);
  return (
    <section id="horarios">
      <div className="wrap">
        <div className="label">Agenda semanal</div>
        <h2>
          Horarios de <em>clases.</em>
        </h2>
        <p>
          Horarios de demostración. Consultá la disponibilidad por WhatsApp.
        </p>
        <div className="weekSwitch">
          {[0, 1].map((n) => (
            <button
              key={n}
              aria-pressed={week === shift(monday(today), 7 * n)}
              onClick={() => {
                setWeek(shift(monday(today), 7 * n));
                select(n ? 0 : (new Date(today).getUTCDay() + 6) % 7);
              }}
            >
              {n ? "Próxima semana" : "Esta semana"}
            </button>
          ))}
        </div>
        <div className="days" role="group" aria-label="Día de la semana">
          {weekdays.map((name, i) => (
            <button
              key={name}
              aria-label={name}
              aria-pressed={day === i}
              onClick={() => select(i)}
            >
              <span>
                {name.slice(0, 3)} {Number(shift(week, i).slice(-2))}
              </span>
            </button>
          ))}
        </div>
        <div className="sessions" aria-live="polite">
          {!classes.length && <p>Sin clases programadas para este día.</p>}
          {classes.map(({ start: time, name, end, id, ...s }) => (
            <a
              key={id}
              target="_blank"
              rel="noopener"
              href={
                whatsapp +
                "?text=" +
                encodeURIComponent(
                  "Hola, Haven. ¿Sigue disponible la clase de " +
                    name +
                    " del " +
                    pretty(date) +
                    " a las " +
                    time +
                    "? ¿Hay cupos?",
                )
              }
              aria-label={
                "Consultar " +
                name +
                " del " +
                weekdays[day] +
                " a las " +
                time +
                " por WhatsApp"
              }
            >
              <time>
                {time} – {end}
              </time>
              <strong>{name}</strong>
              <small>
                {s.closed
                  ? "Finalizada"
                  : saved
                    ? s.limit === s.booked.length
                      ? "Sin cupos"
                      : s.limit - s.booked.length === 1
                        ? "1 libre"
                        : s.limit - s.booked.length + " libres"
                    : "Consultar"}{" "}
                <ArrowUpRight size={18} />
              </small>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="columns">
          <div>
            <a href="#inicio">
              <img className="logo" src="./assets/logo.png" alt="Haven Gym" />
            </a>
            <p>
              Bodybuilding & Fitness Club
              <br />
              Cochabamba, Bolivia
            </p>
          </div>
          <div>
            <h3>Gimnasio</h3>
            {links.slice(1).map(([id, name]) => (
              <a key={id} href={"#" + id}>
                {name}
              </a>
            ))}
          </div>
          <div>
            <h3>Contacto</h3>
            <a href="#ubicacion">Parque Lincoln, esquina Illapa</a>
            <a href="tel:+59162445928">+591 62445928</a>
            <a
              target="_blank"
              rel="noopener"
              href={
                whatsapp +
                "?text=" +
                encodeURIComponent(
                  "Hola, Haven. Quisiera conocer los planes, precios y requisitos para inscribirme.",
                )
              }
            >
              Planes y precios
            </a>
            <a href={whatsapp} target="_blank" rel="noopener">
              WhatsApp
            </a>
          </div>
          <div>
            <h3>Redes sociales</h3>
            {[
              ["Instagram", "https://www.instagram.com/haven_gym_fitness/"],
              ["TikTok", "https://www.tiktok.com/@haven.gym"],
              [
                "Facebook",
                "https://www.facebook.com/people/HAVEN-GYM/61569837011099/",
              ],
            ].map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener">
                {name}
              </a>
            ))}
          </div>
        </div>
        <div className="bottom">
          <span>© 2026 Haven Gym. Todos los derechos reservados.</span>
          <a href="#clientes">Administración</a>
          <a href="#inicio">
            Volver arriba <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
const Admin = lazy(() => import("./Admin"));
function App() {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    function navigate() {
      setRoute(location.hash);
      if (
        ["#clientes", "#ingresos", "#clases", "#inicio"].includes(location.hash)
      )
        window.scrollTo({ top: 0, behavior: "instant" });
      else
        requestAnimationFrame(() =>
          document.getElementById(location.hash.slice(1))?.scrollIntoView(),
        );
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  if (route === "#clientes" || route === "#ingresos" || route === "#clases")
    return (
      <Suspense fallback="Abriendo recepción…">
        <Admin
          key={route}
          attendance={route === "#ingresos"}
          classes={route === "#clases"}
        />
      </Suspense>
    );
  return (
    <>
      <Header />
      <main>
        <Hero />
        <section id="recepcion" aria-label="Recepción">
          <div className="wrap shortcuts">
            {access.map(({ icon: Icon, title, desc }, i) => (
              <button
                key={title}
                onClick={() =>
                  (location.hash = ["clientes", "ingresos", "clases"][i])
                }
              >
                <Icon className="symbol" strokeWidth={1.65} />
                <span>
                  <strong>{title}</strong>
                  {desc}
                </span>
                <small>
                  Abrir <ArrowRight size={15} />
                </small>
              </button>
            ))}
          </div>
        </section>
        <Club />
        <Activities />
        <Schedule />
        <section id="ubicacion">
          <div className="wrap split">
            <img
              src="./assets/fachada.jpg"
              alt="Fachada de Haven Gym frente al Parque Lincoln"
              loading="lazy"
            />
            <div>
              <div className="label">
                <MapPin size={18} />
                Cochabamba, Bolivia
              </div>
              <h2>
                Parque Lincoln<em>.</em>
              </h2>
              <p>Acera norte, esquina Illapa.</p>
              <div className="actions">
                <a
                  className="btn"
                  href="https://www.google.com/maps/search/?api=1&query=Haven+Gym+Parque+Lincoln+Cochabamba+Bolivia"
                  target="_blank"
                  rel="noopener"
                >
                  Cómo llegar <ArrowUpRight />
                </a>
                <a
                  className="btn line"
                  href={whatsapp}
                  target="_blank"
                  rel="noopener"
                >
                  <MessageCircle />
                  62445928
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
