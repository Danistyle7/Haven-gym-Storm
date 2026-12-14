import { eligible, shift, normalize, sampleNumbers, type Member } from "./club";
export type Session = {
  id: string;
  day: string;
  start: string;
  end: string;
  name: string;
  coach: string;
  room: string;
  limit: number;
  booked: string[];
  waiting: string[];
  present: string[];
  closed: boolean;
  cancelled: boolean;
};
export const key = "haven.clases.v1";
export const weekdays = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export const monday = (day: string) =>
  shift(day, -((new Date(day).getUTCDay() + 6) % 7));
export const sortSessions = (a: Session, b: Session) =>
  (a.day + a.start).localeCompare(b.day + b.start);
export const available = (s: Session) => s.limit - s.booked.length;
export const overlap = (a: Session, b: Session) =>
  !b.cancelled &&
  a.id !== b.id &&
  a.day === b.day &&
  a.start < b.end &&
  b.start < a.end;
export function reason(m: Member, s: Session, all: Session[]) {
  if (
    !m.periods.some(
      (p) => eligible(p, s.day) || p.visits.some((v) => v.day === s.day),
    )
  )
    return "Sin vigencia en esa fecha";
  if (
    all.some(
      (b) =>
        overlap(s, b) && (b.booked.includes(m.id) || b.waiting.includes(m.id)),
    )
  )
    return "Otro turno a esa hora";
  return "";
}
export function template(week: string, members: Member[] = [], today = week) {
  const result: Session[] = [];
  for (let d = 0; d < 5; d++) {
    const day = shift(week, d);
    const names = [
      "Pilates",
      "Yoga",
      ["UBOUND", "FIGHT-DO", "UBOUND", "Funcional", "UBOUND"][d],
      "Baile fitness",
      "Spinning",
    ];
    names.forEach((name, i) => {
      const hour = [9, 10, 17, 18, 19][i];
      const limit = [6, 5, 6, 8, 5][i];
      const count = [4 + (d % 3), 5, 2 + (d % 3), 3 + (d % 2), 6][i];
      const closed = day < today;
      const pool = members.filter((m) =>
        m.periods.some((p) => eligible(p, day)),
      );
      const people = pool
        .slice(d + i)
        .concat(pool.slice(0, d + i))
        .slice(0, count)
        .map((m) => m.id);
      const booked = people.slice(0, limit);
      result.push({
        id: day + "-" + hour,
        day,
        name,
        coach: [
          "Ana Suárez",
          "Luz Romero",
          "Jorge Ríos",
          "Carla Soto",
          "Diego Flores",
        ][i],
        room: i === 4 ? "Sala de spinning" : "Sala de aeróbicos",
        start: String(hour).padStart(2, "0") + ":00",
        end: hour + 1 + ":00",
        limit,
        booked,
        waiting: people.slice(limit),
        present: closed
          ? booked.slice(
              0,
              Math.max(0, booked.length - ((d + i) % 3 === 0 ? 1 : 0)),
            )
          : [],
        closed,
        cancelled: false,
      });
    });
  }
  return result;
}
export function initial(members: Member[], today: string): Session[] {
  const saved = localStorage.getItem(key);
  if (saved) return JSON.parse(saved);
  const examples = members.filter((m) => sampleNumbers.includes(m.ci));
  const all = [-2, -1, 0, 1, 2, 3].flatMap((n) =>
    template(shift(monday(today), 7 * n), examples, today),
  );
  localStorage.setItem(key, JSON.stringify(all));
  return all;
}
export function conflict(s: Session, all: Session[], members: Member[]) {
  if (!normalize(s.name) || !normalize(s.coach) || !normalize(s.room))
    return "Completá la actividad, la sala y el instructor.";
  if (s.end <= s.start)
    return "La clase debe terminar después de la hora de inicio.";
  if (s.limit < s.booked.length)
    return (
      "Ya hay " +
      s.booked.length +
      " reservas. Liberá cupos antes de reducir el límite."
    );
  const crossing = all.filter((o) => overlap(s, o));
  if (crossing.some((o) => normalize(o.room) === normalize(s.room)))
    return "La sala está ocupada en ese horario.";
  if (crossing.some((o) => normalize(o.coach) === normalize(s.coach)))
    return "El instructor ya tiene otra clase en ese horario.";
  for (const id of [...s.booked, ...s.waiting]) {
    const m = members.find((m) => m.id === id);
    if (m) {
      const problem = reason(m, s, all);
      if (problem) return m.name + " · " + problem;
    }
  }
  return "";
}
export function promote(s: Session) {
  const moved = s.waiting.slice(0, available(s));
  return {
    ...s,
    booked: s.booked.concat(moved),
    waiting: s.waiting.slice(moved.length),
  };
}
export const percent = (n: number, d: number) =>
  d ? Math.round((100 * n) / d) + "%" : "—";
export function totals(rows: Session[]) {
  const finished = rows.filter((s) => s.closed);
  const count = (classes: Session[], field: "present" | "booked" | "waiting") =>
    classes.reduce((n, s) => n + s[field].length, 0);
  const capacity = rows.reduce((n, s) => n + s.limit, 0);
  const booked = count(rows, "booked");
  return {
    capacity,
    booked,
    free: capacity - booked,
    waiting: count(rows, "waiting"),
    full: rows.filter((s) => !available(s)).length,
    attended: count(finished, "present"),
    expected: count(finished, "booked"),
    completed: finished.length,
  };
}
