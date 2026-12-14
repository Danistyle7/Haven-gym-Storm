import { useState, useEffect, useRef } from "react";
import { Check, PenLine, Search, Trash2, UserPlus, X } from "lucide-react";
import { type Member, normalize, pretty, shift } from "./club";
import { type Session, available, reason, conflict, promote } from "./schedule";

type Data = { all: Session[]; members: Member[]; today: string };
export function ClassForm({
  session: s,
  all,
  members,
  today,
  save,
  back,
}: {
  session: Session;
  save: (batch: Session[]) => void;
  back: () => void;
} & Data) {
  const [error, setError] = useState("");
  const editing = !!s.id;
  return (
    <form
      className="enroll"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const value = (k: string) =>
          String(form.get(k)).trim().replace(/\s+/g, " ");
        const batch: Session[] = [];
        for (let i = 0; i < Number(value("weeks")); i++) {
          const event = {
            ...s,
            id: s.id || crypto.randomUUID(),
            day: shift(value("day"), 7 * i),
            start: value("start"),
            end: value("end"),
            name: value("name"),
            room: value("room"),
            coach: value("coach"),
            limit: Number(value("limit")),
          };
          const problem = conflict(event, all, members);
          if (problem) return setError(pretty(event.day) + " · " + problem);
          batch.push(promote(event));
        }
        save(batch);
      }}
    >
      <label>
        Actividad
        <input
          name="name"
          list="activities"
          maxLength={45}
          required
          defaultValue={s.name}
          placeholder="Ej. Yoga"
        />
      </label>
      <div className="pair">
        <label>
          Instructor
          <input
            name="coach"
            list="coaches"
            maxLength={50}
            required
            defaultValue={s.coach}
            placeholder="Nombre y apellido"
          />
        </label>
        <label>
          Sala
          <input
            name="room"
            list="rooms"
            maxLength={40}
            required
            defaultValue={s.room}
            placeholder="Ej. Sala 1"
          />
        </label>
      </div>
      {(["name", "coach", "room"] as const).map((k, i) => (
        <datalist key={k} id={["activities", "coaches", "rooms"][i]}>
          {[...new Set(all.map((t) => t[k]))].sort().map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      ))}
      <div className="pair">
        <label>
          Fecha
          <input
            name="day"
            type="date"
            min={editing && s.day < today ? s.day : today}
            max="2099-12-31"
            required
            defaultValue={s.day}
          />
        </label>
        <label>
          Cupos
          <input
            type="number"
            min={1}
            max={999}
            required
            name="limit"
            defaultValue={s.limit}
          />
        </label>
      </div>
      <div className="pair">
        <label>
          Hora de inicio
          <input name="start" type="time" required defaultValue={s.start} />
        </label>
        <label>
          Hora de fin
          <input name="end" type="time" required defaultValue={s.end} />
        </label>
      </div>
      {editing ? (
        <>
          <input type="hidden" name="weeks" value="1" />
          <p>
            Solo cambia esta clase. Si ampliás los cupos, entran las primeras
            personas en espera.
          </p>
        </>
      ) : (
        <label>
          Repetición
          <select name="weeks">
            {[1, 2, 4, 8, 12].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? "Una sola vez" : "Cada semana · " + n + " clases"}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="profileActions">
        <button type="button" onClick={back}>
          Volver
        </button>
        <button className="primary">
          <Check />
          {editing ? "Guardar cambios" : "Crear clase"}
        </button>
      </div>
    </form>
  );
}

export function Roster({
  session: s,
  all,
  members,
  today,
  save,
  edit,
}: {
  session: Session;
  save: (updated: Session, message: string) => void;
  edit: () => void;
} & Data) {
  const [q, search] = useState("");
  const [confirm, setConfirm] = useState("");
  const confirmBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (confirm) confirmBox.current?.scrollIntoView({ block: "nearest" });
  }, [confirm]);
  const readOnly = s.closed || s.cancelled;
  const person = (id: string) => members.find((m) => m.id === id);
  const candidates = members.filter(
    (m) =>
      !s.booked.includes(m.id) &&
      !s.waiting.includes(m.id) &&
      normalize(m.name + m.ci).includes(normalize(q)),
  );
  const free = available(s);
  function remove(id: string) {
    const updated = promote({
      ...s,
      booked: s.booked.filter((x) => x !== id),
      waiting: s.waiting.filter((x) => x !== id),
      present: s.present.filter((x) => x !== id),
    });
    const moved = updated.booked.find((x) => !s.booked.includes(x));
    save(
      updated,
      moved
        ? person(moved)?.name + " pasó de espera a reserva."
        : "Reserva retirada.",
    );
  }
  return (
    <>
      <div className="classBrief">
        <div>
          <h3>{s.name}</h3>
          <p>
            {pretty(s.day)} · {s.start} – {s.end}
          </p>
          <p>
            {s.coach} · {s.room}
          </p>
        </div>
        {!readOnly && (
          <button onClick={edit}>
            <PenLine />
            Editar
          </button>
        )}
      </div>
      <div className="counters">
        <span>
          {s.booked.length}/{s.limit} reservas
        </span>
        <span>{s.waiting.length} en espera</span>
        <span>{s.present.length} presentes</span>
      </div>
      {!readOnly && s.day >= today && (
        <>
          <label className="find">
            <Search />
            <input
              type="search"
              aria-label="Buscar para reservar"
              value={q}
              placeholder={
                free
                  ? "Reservar por nombre o CI"
                  : "Sumar a espera por nombre o CI"
              }
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {q.trim() && (
            <div className="candidates">
              {!candidates.length && (
                <p>Sin coincidencias nuevas. Revisá si ya está en la lista.</p>
              )}
              {candidates.slice(0, 6).map((m) => {
                const problem = reason(m, s, all);
                return (
                  <div className="participant" key={m.id}>
                    <div>
                      {m.name}
                      <small>CI {m.ci}</small>
                    </div>
                    {problem ? (
                      <small>{problem}</small>
                    ) : (
                      <button
                        onClick={() => {
                          const list = free ? "booked" : "waiting";
                          save(
                            { ...s, [list]: [...s[list], m.id] },
                            m.name +
                              (free
                                ? " · Reserva confirmada"
                                : " · En lista de espera"),
                          );
                          search("");
                        }}
                      >
                        <UserPlus />
                        {free ? "Reservar" : "A espera"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
      {[s.booked, s.waiting].map((list, i) => (
        <div className="roster" key={i}>
          <h4>
            {i ? "Lista de espera" : "Reservas"} · {list.length}
          </h4>
          {!list.length && (
            <p>{i ? "Nadie en espera." : "Todavía no hay reservas."}</p>
          )}
          {list.map((id, index) => {
            const m = person(id),
              present = s.present.includes(id);
            return (
              <div className="participant" key={id}>
                <div>
                  {i ? index + 1 + ". " : ""}
                  {m?.name}
                  <small>CI {m?.ci}</small>
                </div>
                {!i &&
                  (readOnly ? (
                    <small>
                      {s.cancelled
                        ? "Cancelada"
                        : present
                          ? "Asistió"
                          : "Ausente"}
                    </small>
                  ) : s.day <= today ? (
                    <button
                      aria-pressed={present}
                      onClick={() =>
                        save(
                          {
                            ...s,
                            present: present
                              ? s.present.filter((x) => x !== id)
                              : [...s.present, id],
                          },
                          present ? "Marca retirada" : "Asistencia registrada",
                        )
                      }
                    >
                      <Check />
                      {present ? "Presente" : "Asistió"}
                    </button>
                  ) : (
                    <small>Confirmada</small>
                  ))}
                {!readOnly && !present && (
                  <button
                    aria-label={"Retirar a " + m?.name}
                    onClick={() => setConfirm(id)}
                  >
                    <X />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {confirm ? (
        <div className="confirmClass" ref={confirmBox}>
          <p>
            {confirm === "close"
              ? "¿Cerrar la lista? Quienes no tienen marca quedarán como ausentes."
              : confirm === "cancel"
                ? "¿Cancelar esta clase y sus reservas? Dejará de aparecer en la web."
                : "¿Retirar a " + person(confirm)?.name + " de la lista?"}
          </p>
          <button onClick={() => setConfirm("")}>Volver</button>
          <button
            className="primary"
            onClick={() => {
              if (confirm === "close")
                save({ ...s, closed: true }, "Asistencia cerrada");
              else if (confirm === "cancel")
                save({ ...s, cancelled: true }, "Clase cancelada");
              else remove(confirm);
              setConfirm("");
            }}
          >
            Confirmar
          </button>
        </div>
      ) : (
        <div className="classFoot">
          {s.cancelled ? (
            <p>Clase cancelada</p>
          ) : s.closed ? (
            <button
              onClick={() =>
                save({ ...s, closed: false }, "Lista abierta para correcciones")
              }
            >
              Reabrir lista
            </button>
          ) : (
            <>
              {!s.present.length && (
                <button onClick={() => setConfirm("cancel")}>
                  <Trash2 />
                  Cancelar clase
                </button>
              )}
              {s.day <= today && (
                <button className="primary" onClick={() => setConfirm("close")}>
                  Cerrar asistencia
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
