export const plans = [
  { name: "Full Access", months: 1, amount: 189 },
  { name: "Ilimitado", months: 1, amount: 189 },
  { name: "Tarjeta Flex", months: 3, amount: 299 },
];
export type Visit = { day: string; time: string; source: string };
export type Period = {
  plan: number;
  start: string;
  end: string;
  method: string;
  amount: number;
  visits: Visit[];
};
export type Member = {
  id: string;
  name: string;
  ci: string;
  periods: Period[];
};
export const storageKey = "haven.recepcion.v1";
export const sampleNumbers = [
  "7348261",
  "8914502",
  "10273648",
  "6453819",
  "9812674",
  "5241968",
  "11358072",
  "8264137",
  "7163025",
  "9531476",
];

// Solo reemplazamos los carnets ficticios de la primera versión de la demo.
export function upgradeSamples(members: Member[]) {
  const used = new Set(members.map((m) => m.ci));
  for (const m of members) {
    if (!/^DEMO-10(0[1-9]|10)$/.test(m.ci)) continue;
    let number = sampleNumbers[Number(m.ci.slice(5)) - 1001];
    while (used.has(number)) number = String(Number(number) + 1);
    m.ci = number;
    used.add(number);
  }
}
export const normalize = (s: string) =>
  s
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9]/g, "");
export function now() {
  const local = new Date(Date.now() - 4 * 3600000).toISOString();
  return { day: local.slice(0, 10), time: local.slice(11, 16) };
}
const iso = (date: Date) => date.toISOString().slice(0, 10);
export function plusMonths(start: string, n: number) {
  const date = new Date(start + "T00:00:00Z");
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + n + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return iso(date);
}
export function shift(day: string, n: number) {
  return iso(new Date(Date.parse(day) + n * 86400000));
}
export const pretty = (date: string) =>
  new Date(date + "T12:00:00Z").toLocaleDateString("es-BO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export const status = (p: Period, day: string) =>
  day < p.start
    ? "Pendiente"
    : day >= p.end
      ? "Vencida"
      : p.plan === 2 && p.visits.length >= 30
        ? "Agotada"
        : p.end <= shift(day, 5)
          ? "Por vencer"
          : "Activa";
export const eligible = (p: Period, day: string) =>
  ["Activa", "Por vencer"].includes(status(p, day));
export const todayVisit = (m: Member, day: string) =>
  m.periods.flatMap((p) => p.visits).find((v) => v.day === day);
export function samples(day: string): Member[] {
  return [
    "Valeria Rojas",
    "Andrés López",
    "Camila Sánchez",
    "Gabriel Flores",
    "Daniela Vargas",
    "Luis Mendoza",
    "Nicole García",
    "Martín Silva",
    "María Pérez",
    "Santiago Rivera",
  ].map((name, i) => {
    const plan = [0, 1, 2, 0, 1, 0, 2, 1, 0, 2][i];
    const start = shift(day, -[16, 27, 40, 35, 7, 4, 58, 29, 42, 12][i]);
    const end = plusMonths(start, plans[plan].months);
    const visits = Array.from({ length: 16 }, (_, j) => ({
      day: shift(day, -((i % 4) + j * 2)),
      time: "0" + (7 + (i % 3)) + ":15",
      source: i % 2 ? "Recepción" : "QR",
    })).filter(
      (v) =>
        v.day >= start &&
        v.day < end &&
        (v.day !== day || v.time <= now().time),
    );
    return {
      id: crypto.randomUUID(),
      name,
      ci: sampleNumbers[i],
      periods: [
        {
          plan,
          start,
          end,
          method: i % 2 ? "QR" : "Efectivo",
          amount: plans[plan].amount,
          visits,
        },
      ],
    };
  });
}
