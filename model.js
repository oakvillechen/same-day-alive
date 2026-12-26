import { world } from "./world.js";
export const day = 86400000,
  year = 365.2425 * day;
export const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export const monthDays = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const daysIn = (y) => (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / day;
const annual = (y) => world[Math.max(0, Math.min(y - 1950, world.length - 1))];
const births = (y) =>
  y >= 1950
    ? annual(y)[0]
    : interp(
        [
          [1890, 57],
          [1920, 69],
          [1940, 82],
          [1950, annual(1950)[0] / 1e6],
        ],
        y,
      ) * 1e6;
// Adapted from the existing Same Day Alive survival function.
function interp(table, y) {
  for (let i = 1; i < table.length; i++) {
    const [x, v] = table[i],
      [p, q] = table[i - 1];
    if (y <= x) return q + (v - q) * Math.max(0, (y - p) / (x - p));
  }
  return table.at(-1)[1];
}
export function survival(a, y) {
  const infant = interp(
    [
      [1920, 0.72],
      [1940, 0.81],
      [1950, 0.85],
      [1990, 0.94],
      [2005, 0.96],
      [2026, 0.975],
    ],
    y,
  );
  const mid = interp(
    [
      [1920, 56],
      [1940, 63],
      [1950, 70],
      [1990, 76],
      [2005, 80],
      [2026, 83],
    ],
    y,
  );
  const base = (t) => -Math.log(infant) * -Math.expm1(-5 * t) + 0.0007 * t;
  return Math.exp(
    -base(a) -
      ((Math.LN2 - base(mid)) * Math.expm1(0.09 * a)) / Math.expm1(0.09 * mid),
  );
}
export function population(t) {
  const d = new Date(t),
    y = d.getUTCFullYear(),
    from = t < Date.UTC(y, 6, 1) ? y - 1 : y;
  const [b, loss] = annual(d.getFullYear()),
    pop = annual(from)[2],
    change = annual(from + 1)[2] - pop;
  const fraction =
    (t - Date.UTC(from, 6, 1)) /
    (Date.UTC(from + 1, 6, 1) - Date.UTC(from, 6, 1));
  const dt =
    (t - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
    day /
    daysIn(d.getFullYear());
  return [
    pop + fraction * change,
    b * dt,
    loss * dt,
    change / ((Date.UTC(from + 1, 6, 1) - Date.UTC(from, 6, 1)) / 1000),
  ];
}
export function validate(y, m, d, t = Date.now()) {
  if (
    ![y, m, d].every(Number.isInteger) ||
    y < 1920 ||
    y > new Date(t).getFullYear() ||
    m < 1 ||
    m > 12 ||
    d < 1 ||
    d > monthDays(y, m)
  )
    return false;
  const v = new Date(y, m - 1, d);
  return v.getTime() <= t && v.getDate() === d;
}
function youngerShare(birth, t) {
  let younger = 0,
    all = 0;
  const today = new Date(t).getFullYear();
  for (let y = today; y >= today - 122; y--) {
    const start = new Date(y, 0, 1).getTime(),
      end = Math.min(new Date(y + 1, 0, 1).getTime(), t);
    const live =
      ((((end - start) / day) * births(y)) / daysIn(y)) *
      survival((t - (start + end) / 2) / year, y);
    all += live;
    if (birth < end)
      younger +=
        (live * (end - Math.max(start, birth))) / Math.max(1, end - start);
  }
  return younger / all;
}
export function calculate(y, m, d, t = Date.now()) {
  if (!validate(y, m, d, t)) throw new RangeError("date");
  const dob = new Date(y, m - 1, d),
    birth = dob.getTime(),
    now = new Date(t);
  const age = (t - birth) / year,
    whole =
      now.getFullYear() -
      y -
      Number(now < new Date(now.getFullYear(), m - 1, d)),
    s = survival(age, y);
  const initial = births(y) / daysIn(y);
  const mass = (lo, hi, when) => {
    let count = 0;
    for (let k = lo; k <= hi; k++) {
      const start = new Date(y, k - 1, 1).getTime();
      if (start > when) break;
      const days = Math.min(
        monthDays(y, k),
        Math.ceil(
          (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
            Date.UTC(y, k - 1, 1)) /
            day,
        ) + 1,
      );
      const mid = start + Math.min(((days - 1) * day) / 2, when - start);
      count += initial * days * survival((when - mid) / year, y);
    }
    return count;
  };
  const annualAlive = mass(1, 12, t),
    monthAlive = mass(m, m, t),
    loss = Math.max(0, annualAlive - mass(1, 12, t + 60000)) / 60;
  let lo = age,
    hi = age + 120;
  for (let j = 0; j < 35; j++) {
    const mid = (lo + hi) / 2;
    if (survival(mid, y) > s / 2) lo = mid;
    else hi = mid;
  }
  const offset = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
  const sign = (m - 1 + Number(d >= offset[m - 1])) % 12;
  let animalYear = y;
  try {
    const c = new Intl.DateTimeFormat("en-u-ca-chinese", {
      year: "numeric",
    }).formatToParts(new Date(y, m - 1, d, 12));
    animalYear = Number(c.find((x) => x.type === "relatedYear")?.value) || y;
  } catch {}
  const younger = youngerShare(birth, t);
  return {
    y,
    m,
    d,
    birth,
    age,
    whole,
    s,
    initial,
    annualAlive,
    monthAlive,
    loss,
    sign,
    animal: (animalYear - 1900) % 12,
    younger,
    start: t,
    median: hi - age,
    dayLoss: initial * (s - survival(age + day / year, y)),
  };
}
