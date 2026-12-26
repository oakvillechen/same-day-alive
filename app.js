import { languages } from "./languages.js";
import {
  population,
  calculate,
  validate,
  pad,
  ymd,
  monthDays,
  survival,
} from "./model.js";
const $ = (id) => document.getElementById(id),
  put = (id, v) => ($(id).textContent = v),
  el = (tag) => document.createElement(tag);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
let r, lang, L, num, compact, pct, dec, frame, selectedAge;
const site = "https://same-day-alive.vercel.app/";
const lifeKeys = ["days", "hours", "secs", "watch", "heart", "breath"];
for (const key of lifeKeys) {
  const item = el("div"),
    label = el("span"),
    value = el("b");
  label.dataset.t = key;
  value.id = key;
  item.append(label, value);
  $("life").append(item);
}
for (const [k, v] of Object.entries(languages)) {
  const b = el("button");
  b.lang = k;
  b.dir = "auto";
  b.textContent = v.name;
  b.onclick = () => {
    try {
      localStorage.setItem("locale", k);
    } catch {}
    choose(k);
  };
  $("lang").append(b);
}
function choose(k) {
  lang = k;
  L = languages[k];
  const fmt = (opts) => new Intl.NumberFormat(k, opts).format;
  num = fmt({ maximumFractionDigits: 0 });
  compact = fmt({ notation: "compact", maximumFractionDigits: 2 });
  pct = fmt({
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  dec = fmt({ maximumFractionDigits: 2 });
  document.documentElement.lang = k;
  document.documentElement.dir = ["ar", "ur"].includes(k) ? "rtl" : "ltr";
  const [first, second] = L.title.split("~"),
    em = el("em");
  em.textContent = second;
  $("title").replaceChildren(first, em);
  document.title = $("title").textContent + " · Same Day Alive";
  for (const node of document.querySelectorAll("[data-t]"))
    node.textContent = L[node.dataset.t];
  for (const b of $("lang").children) {
    b.setAttribute("aria-pressed", String(b.lang === k));
    if (b.lang === k)
      $("lang").scrollLeft = b.offsetLeft - $("lang").offsetLeft - 12;
  }
  put("error", L.error);
  $("copied").hidden = true;
  if (r) render(false);
  tick();
}
function options(id, n, v) {
  const node = $(id);
  if (node.length !== n)
    node.replaceChildren(
      ...Array.from({ length: n }, (_, i) => new Option(pad(i + 1), i + 1)),
    );
  node.value = Math.min(n, v || 1);
}
function setDate(value) {
  const [y, m, d] = value.split("-").map(Number);
  $("year").value = y || "";
  options("month", 12, m);
  options("date", y && m ? monthDays(y, m) : 31, d);
  $("calendar").value = value;
}
function limits() {
  const now = new Date();
  $("year").max = now.getFullYear();
  $("calendar").max = ymd(now);
}
const inputs = () => ["year", "month", "date"].map((k) => Number($(k).value));
function clearReport() {
  r = null;
  cancelAnimationFrame(frame);
  $("error").hidden = $("report").hidden = $("copied").hidden = true;
}
$("entry").oninput = (e) => {
  clearReport();
  limits();
  if (e.target.id === "calendar") return setDate(e.target.value);
  const [y, m, d] = inputs();
  options("date", y >= 1920 && y <= 9999 ? monthDays(y, m) : 31, d);
  $("calendar").value = validate(...inputs())
    ? [y, pad(m), pad($("date").value)].join("-")
    : "";
};
function generate() {
  clearReport();
  if (!validate(...inputs())) {
    $("error").hidden = false;
    return;
  }
  r = calculate(...inputs());
  $("report").hidden = false;
  render(true);
  tick();
  $("report").focus({ preventScroll: true });
  $("report").scrollIntoView({
    behavior: reduced.matches ? "instant" : "smooth",
    block: "start",
  });
}
$("entry").onsubmit = (e) => {
  e.preventDefault();
  generate();
};
for (const b of document.querySelectorAll(".samples button"))
  b.onclick = () => {
    setDate(b.textContent.trim());
    generate();
  };
const names = {
  zh: [
    "摩羯 水瓶 双鱼 白羊 金牛 双子 巨蟹 狮子 处女 天秤 天蝎 射手"
      .split(" ")
      .map((x) => x + "座"),
    Array.from("鼠牛虎兔龙蛇马羊猴鸡狗猪"),
  ],
  ja: [
    "山羊 水瓶 魚 牡羊 牡牛 双子 蟹 獅子 乙女 天秤 蠍 射手"
      .split(" ")
      .map((x) => x + "座"),
    Array.from("子丑寅卯辰巳午未申酉戌亥"),
  ],
  en: [
    "Capricorn Aquarius Pisces Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius".split(
      " ",
    ),
    "Rat Ox Tiger Rabbit Dragon Snake Horse Goat Monkey Rooster Dog Pig".split(
      " ",
    ),
  ],
};
function render(animate) {
  const tier = [6, 18, 35, 55, 85, Infinity].findIndex((n) => r.whole < n);
  put(
    "who",
    new Intl.DateTimeFormat(lang, {
      dateStyle: "full",
      calendar: "gregory",
    }).format(r.birth),
  );
  put(
    "award",
    ["🌱", "🌟", "🧭", "⛵", "🌍", "🌌"][tier] +
      " " +
      L.badges.split("·")[tier],
  );
  put(
    "nickname",
    ["zh", "ja", "ko"].includes(lang)
      ? num(r.whole) + " " + L.age
      : L.age + " · " + num(r.whole),
  );
  const [signs, animals] = names[lang] || [[], []];
  $("traits").replaceChildren(
    ...[
      Array.from("♑♒♓♈♉♊♋♌♍♎♏♐")[r.sign] +
        " " +
        (signs[r.sign] || ""),
      Array.from("🐀🐂🐅🐇🐉🐍🐎🐐🐒🐓🐕🐖")[r.animal] +
        " " +
        (animals[r.animal] || ""),
    ].map((t) => {
      const s = el("span");
      s.textContent = t;
      return s;
    }),
  );
  const same = Math.round(r.initial * r.s);
  cancelAnimationFrame(frame);
  if (animate && !reduced.matches) {
    const start = performance.now();
    const draw = (t) => {
      const q = Math.max(0, 1 - (t - start) / 760);
      put("same", num(same * (1 - q ** 3)));
      if (q > 0) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
  } else put("same", num(same));
  put("initial", num(r.initial));
  put("lost", num(Math.round(r.initial) - same));
  put("loss", dec(r.dayLoss));
  put("mo", num(r.monthAlive));
  for (const [id, count] of [
    ["sameMini", same],
    ["moMini", r.monthAlive],
    ["yearMini", r.annualAlive],
  ])
    put(id, "≈ " + compact(count));
  put("percent", pct(r.s));
  put("livepct", pct(r.s));
  put("lostpct", pct(1 - r.s));
  $("livebar").style.width = r.s * 100 + "%";
  put("rank", pct(r.younger));
  put("older", pct(1 - r.younger));
  put("younger", pct(r.younger));
  $("rankbar").style.width = (1 - r.younger) * 100 + "%";
  put("last", String(r.y + 122));
  put("median", dec(r.median));
  selectedAge = r.age;
  chart();
  $("share").href =
    "https://twitter.com/intent/tweet?text=" + encodeURIComponent(summary());
}
function tick() {
  const now = Date.now(),
    [p, b, d, net] = population(now);
  put("total", num(p));
  put("births", num(b));
  put("deaths", num(d));
  put("net", (net > 0 ? "+" : "") + dec(net));
  if (!r) return;
  const elapsed = Math.max(0, Math.floor((now - r.start) / 1000)),
    seconds = Math.max(0, Math.floor((now - r.birth) / 1000));
  put("yr", num(Math.max(0, r.annualAlive - r.loss * elapsed)));
  put("change", dec(r.loss * elapsed));
  put("watch", pad(Math.floor(elapsed / 60)) + ":" + pad(elapsed % 60));
  [86400, 3600, 1, 0, 60 / 72, 60 / 15].forEach((factor, i) => {
    if (factor) put(lifeKeys[i], num(Math.floor(seconds / factor)));
  });
}
const graph = $("plot");
function chart() {
  if (!r) return;
  const w = graph.clientWidth || 500,
    h = graph.clientHeight || 200;
  const x = (a) => 36 + ((w - 50) * a) / 122,
    y = (s) => 12 + (h - 40) * (1 - s);
  graph.setAttribute("viewBox", [0, 0, w, h].join(" "));
  const line = Array.from(
    { length: 123 },
    (_, a) => x(a) + "," + y(survival(a, r.y)),
  ).join(" ");
  let markup =
    '<defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#47e6c7" stop-opacity=".27"/><stop offset="1" stop-color="#47e6c7" stop-opacity="0"/></linearGradient></defs>';
  for (const n of [0, 0.5, 1])
    markup +=
      '<path stroke="#273c5e" d="M36 ' +
      y(n) +
      "H" +
      (w - 14) +
      '"/><text x="0" y="' +
      (y(n) + 4) +
      '">' +
      n * 100 +
      "%</text>";
  for (const a of [0, 30, 60, 90, 122])
    markup +=
      '<text text-anchor="middle" x="' +
      x(a) +
      '" y="' +
      (h - 6) +
      '">' +
      a +
      "</text>";
  markup +=
    '<polygon fill="url(#fill)" points="' +
    line +
    " " +
    x(122) +
    "," +
    y(0) +
    " 36," +
    y(0) +
    '"/><polyline stroke="#47e6c7" fill="none" stroke-width="2.5" points="' +
    line +
    '"/>';
  const s = survival(selectedAge, r.y),
    cx = x(selectedAge),
    cy = y(s);
  graph.innerHTML =
    '<g fill="#a0b2d2" font-size="11">' +
    markup +
    '<path d="M' +
    cx +
    " 12V" +
    y(0) +
    '" stroke="#ffcb65" stroke-dasharray="4 4"/><circle fill="#ffcb65" cx="' +
    cx +
    '" cy="' +
    cy +
    '" r="5" stroke="#080e1d" stroke-width="2"/></g>';
  put("point", L.age + " " + num(Math.floor(selectedAge)) + " · " + pct(s));
  graph.setAttribute("aria-valuenow", Math.floor(selectedAge));
  graph.setAttribute("aria-valuetext", $("point").textContent);
}
function inspect(a) {
  selectedAge = Math.max(0, Math.min(122, Math.round(a)));
  chart();
}
graph.onpointerdown = graph.onpointermove = (e) => {
  const rect = graph.getBoundingClientRect();
  inspect(((e.clientX - rect.left - 36) * 122) / (rect.width - 50));
};
graph.onpointerleave = (e) => {
  if (r && e.pointerType === "mouse") {
    selectedAge = r.age;
    chart();
  }
};
graph.onkeydown = (e) => {
  const keys = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: 1,
    ArrowDown: -1,
    Home: -122,
    End: 122,
  };
  if (Object.hasOwn(keys, e.key)) {
    e.preventDefault();
    inspect(Math.floor(selectedAge) + keys[e.key]);
  }
};
window.addEventListener("resize", chart);
function summary() {
  return [
    $("title").textContent,
    L.same + " ≈ " + num(r.initial * r.s),
    L.survival + " ≈ " + pct(r.s),
    site + "?lang=" + lang,
  ].join("\n");
}
$("copy").onclick = async () => {
  const s = summary();
  try {
    await navigator.clipboard.writeText(s);
    put("copied", L.done);
    $("copied").hidden = false;
  } catch {
    window.prompt(L.copy, s);
  }
};
$("save").onclick = () => {
  const canvas = el("canvas");
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext("2d"),
    bg = ctx.createLinearGradient(0, 675, 1200, 0);
  bg.addColorStop(0, "#080e1d");
  bg.addColorStop(1, "#134144");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 675);
  ctx.strokeStyle = "#385766";
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, 1140, 615);
  ctx.textAlign = "center";
  const line = (s, y, px, color = "#eff4ff") => {
    ctx.fillStyle = color;
    ctx.font = "bold " + px + "px system-ui,sans-serif";
    ctx.fillText(s, 600, y, 1060);
  };
  line("◉   SAME DAY ALIVE", 103, 28, "#47e6c7");
  line($("title").textContent, 202, 62);
  line(L.same, 287, 34, "#b3c9e0");
  line("≈ " + num(r.initial * r.s), 423, 126, "#ffcb65");
  line(L.survival + " ≈ " + pct(r.s), 515, 40, "#47e6c7");
  line("same-day-alive.vercel.app", 598, 27, "#b3c9e0");
  const a = el("a");
  a.download = "same-day-alive.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
};
limits();
setDate("1998-06-15");
let preferred;
try {
  preferred = localStorage.getItem("locale");
} catch {}
choose(
  [
    new URL(location.href).searchParams.get("lang"),
    preferred,
    navigator.language.split("-")[0],
    "en",
  ].find((k) => Object.hasOwn(languages, k)),
);
setInterval(tick, 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    limits();
    tick();
  }
});
