/* Study Go redesign samples - shared behaviour.
   Renders the three screens (Home, Library, Lecture) for every sample file.
   Data is the real 402 schedule from the live site (schedule-data.js).
   Lecture text and the question are placeholder copy for the design, not study content. */

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const SHORT = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const LIBRARY = [
  { tag: "Neurology", title: "Dr.Hassan Elwan Neurology", meta: "Medicine 402-2 · 34 blocks" },
  { tag: "Psychiatry", title: "Psychiatric history taking and MSE", meta: "Medicine 402-2 · 18 blocks" },
  { tag: "Geriatrics", title: "All Geriatric + Revision", meta: "Medicine 402-1 · 22 blocks" },
  { tag: "Pediatrics", title: "Growth and development 1", meta: "Pediatrics 402 · 12 blocks" },
  { tag: "Obstetrics", title: "Bleeding in early pregnancy", meta: "Gynecology & Obstetrics 402 · 16 blocks" },
  { tag: "Surgery", title: "Clinical positive findings", meta: "Surgery 402-1 · 9 blocks" },
  { tag: "Radiology", title: "Chest imaging basics", meta: "Radiology 402 · 14 blocks" }
];

const SUBJECT_PILLS = ["All", "Medicine 402-1", "Medicine 402-2", "Surgery", "Pediatrics", "Gynecology", "Radiology"];

const LECTURE = {
  title: "Dr.Hassan Elwan Neurology",
  subject: "Medicine 402-2 · Neurology",
  source: "Department book, chapter 4"
};

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
  library: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h6v16H4z"/><path d="M14 4h6v16h-6z"/></svg>',
  lecture: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/></svg>'
};

const PRESETS = [
  { label: "now" },
  { label: "sat 11:20", at: { day: "Saturday", h: 11, m: 20 } },
  { label: "sun 09:30", at: { day: "Sunday", h: 9, m: 30 } }
];

let presetIndex = 0;

const mins = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (total) => `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function weekDates() {
  const now = new Date();
  const out = [];
  const start = new Date(now);
  start.setDate(now.getDate() - ((now.getDay() + 1) % 7)); // week starts Saturday
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    out.push(d);
  }
  return out;
}

function currentMoment() {
  const preset = PRESETS[presetIndex];
  const dates = weekDates();
  if (!preset.at) {
    const now = new Date();
    const idx = (now.getDay() + 1) % 7;
    return { dayIndex: idx, minutes: now.getHours() * 60 + now.getMinutes(), label: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` };
  }
  return {
    dayIndex: DAYS.indexOf(preset.at.day),
    minutes: preset.at.h * 60 + preset.at.m,
    label: hhmm(preset.at.h * 60 + preset.at.m)
  };
}

function stateFor(entry, moment) {
  const dayIdx = DAYS.indexOf(entry.day);
  const start = mins(entry.start);
  const end = mins(entry.end);
  if (dayIdx < moment.dayIndex) return "past";
  if (dayIdx > moment.dayIndex) return "future";
  if (moment.minutes >= end) return "past";
  if (moment.minutes >= start) return "live";
  return "future";
}

function renderHome(root) {
  const entries = window.SAMPLE_SCHEDULE.entries;
  const moment = currentMoment();
  const dates = weekDates();
  const scored = entries.map((e) => ({ ...e, state: stateFor(e, moment) }));
  const live = scored.find((e) => e.state === "live");
  const next = scored.find((e) => e.state === "future");

  let focusHTML;
  if (live) {
    const pct = clamp(Math.round(((moment.minutes - mins(live.start)) / (mins(live.end) - mins(live.start))) * 100), 2, 100);
    focusHTML = `
      <div class="focus">
        <div class="focus-top">
          <span class="eyebrow live"><span class="pulse"></span>Live now</span>
          <span class="clock">${moment.label}</span>
        </div>
        <h1>${live.subject}</h1>
        <div class="meta"><span>${live.start} – ${live.end}</span><span><b>${live.location}</b></span></div>
        <div class="bar">
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <div class="bar-foot"><span><b>${pct}%</b> done</span><span>ends in <b>${mins(live.end) - moment.minutes} min</b></span></div>
        </div>
      </div>`;
  } else {
    const dayLabel = next ? next.day : "Nothing scheduled";
    focusHTML = `
      <div class="focus idle">
        <div class="focus-top">
          <span class="eyebrow"><span class="pulse"></span>Next up</span>
          <span class="clock">${moment.label}</span>
        </div>
        <h1>${next ? next.subject : "No classes left this week"}</h1>
        <div class="meta">
          <span>${next ? `${next.start} – ${next.end}` : ""}</span>
          <span><b>${next ? next.location : ""}</b></span>
          <span>${dayLabel}</span>
        </div>
        <div class="bar">
          <div class="bar-track"><div class="bar-fill" style="width:0%"></div></div>
          <div class="bar-foot"><span>starts in <b>${next ? mins(next.start) - moment.minutes + (DAYS.indexOf(next.day) - moment.dayIndex) * 1440 + " min" : "-"}</b></span><span>${next ? next.start : ""}</span></div>
        </div>
      </div>`;
  }

  const stripHTML = DAYS.map((day, i) => {
    const count = entries.filter((e) => e.day === day).length;
    const cls = ["day", i === moment.dayIndex ? "today" : "", count ? "" : "empty"].filter(Boolean).join(" ");
    return `<div class="${cls}"><div class="d">${SHORT[i]}</div><div class="n">${dates[i].getDate()}</div><div class="c">${count ? `${count}` : "—"}</div></div>`;
  }).join("");

  const gridStart = 8 * 60;
  const gridEnd = 18 * 60;
  const hourh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hourh")) || 62;
  const pxPerMin = hourh / 60;
  const bodyH = (gridEnd - gridStart) * pxPerMin;

  const headHTML = `<div class="gh spacer"></div>` + DAYS.map((day, i) => `<div class="gh ${i === moment.dayIndex ? "today" : ""}">${SHORT[i]} ${dates[i].getDate()}</div>`).join("");
  const ticks = [];
  for (let t = gridStart; t < gridEnd; t += 60) ticks.push(`<div class="tick">${hhmm(t)}</div>`);

  const colsHTML = DAYS.map((day, i) => {
    const blocks = scored.filter((e) => e.day === day).map((e) => {
      const top = (mins(e.start) - gridStart) * pxPerMin;
      const h = (mins(e.end) - mins(e.start)) * pxPerMin;
      return `<div class="blk ${e.state}" style="top:${top}px;height:${h - 3}px"><b>${e.subject}</b><span>${e.start}–${e.end} · ${e.location}</span></div>`;
    }).join("");
    const now = i === moment.dayIndex && moment.minutes > gridStart && moment.minutes < gridEnd
      ? `<div class="nowline" style="top:${(moment.minutes - gridStart) * pxPerMin}px"></div>`
      : "";
    return `<div class="daycol ${i === moment.dayIndex ? "today" : ""}" style="height:${bodyH}px">${blocks}${now}</div>`;
  }).join("");

  root.innerHTML = `
    <div class="screen" data-screen="home">
      <div class="top">
        <div class="brand"><span class="dot"></span>study go</div>
        <div class="top-right">
          <span class="chip on">402</span>
          <button class="demo" id="demo">preview: <b>${PRESETS[presetIndex].label}</b></button>
        </div>
      </div>
      ${focusHTML}
      <div class="strip">${stripHTML}</div>
      <div class="sec-head"><h2>Week</h2><span>${entries.length} classes this week</span></div>
      <div class="gridwrap">
        <div class="wgrid">${headHTML}<div class="axis">${ticks.join("")}</div>${colsHTML}</div>
      </div>
      <p class="swipe-hint">Swipe the grid sideways for the rest of the week.</p>
    </div>`;
  const demoButton = root.querySelector("#demo");
  if (demoButton) demoButton.onclick = () => {
    presetIndex = (presetIndex + 1) % PRESETS.length;
    render();
  };
}

function renderLibrary(root) {
  root.innerHTML = `
    <div class="screen" data-screen="library" hidden>
      <div class="top">
        <div class="brand"><span class="dot"></span>study go</div>
        <div class="top-right"><span class="chip on">402</span><span class="chip">Library</span></div>
      </div>
      <div class="search">Search lectures, subjects, doctors</div>
      <div class="chips">${SUBJECT_PILLS.map((s, i) => `<span class="pill ${i === 0 ? "on" : ""}">${s}</span>`).join("")}</div>
      <div class="sec-head"><h2>Lectures</h2><span>${LIBRARY.length} shown</span></div>
      <div class="lec-list">
        ${LIBRARY.map((l) => `
          <div class="lec-row">
            <div><span class="tag">${l.tag}</span><h3>${l.title}</h3><p>${l.meta}</p></div>
            <span class="chev">›</span>
          </div>`).join("")}
      </div>
      <p class="foot">Sample screen: the search box and subject pills are part of the mockup and do not filter.</p>
    </div>`;
}

function renderLecture(root) {
  root.innerHTML = `
    <div class="screen" data-screen="lecture" hidden>
      <div class="top">
        <div class="brand"><span class="dot"></span>study go</div>
        <div class="top-right"><span class="chip on">402</span><span class="chip">Lecture</span></div>
      </div>
      <div class="crumb">Library › Medicine 402-2 › Neurology</div>
      <div class="lec-head">
        <h1>${LECTURE.title}</h1>
        <div class="meta"><span>${LECTURE.subject}</span><span>${LECTURE.source}</span></div>
      </div>
      <div class="prose">
        <h2>1. Heading of the first block</h2>
        <p>Lecture text sits here, set at a size you can read on a phone without zooming. This paragraph stands in for the real content so the design can be judged on type, spacing and colour.</p>
        <p class="mock">Placeholder copy. The real lecture text is untouched.</p>
        <h2>2. Second block</h2>
        <p>A citation chip under a block opens the source passage without leaving the page.</p>
        <span class="cite">Source: department book, chapter 4</span>
      </div>
      <div class="qcard">
        <div class="qno">Question 1</div>
        <h3>Placeholder question text so the practice card can be judged on layout.</h3>
        <div class="opt"><span class="key">A</span><span>First option</span></div>
        <div class="opt right"><span class="key">B</span><span>Second option, marked correct</span></div>
        <div class="opt"><span class="key">C</span><span>Third option</span></div>
        <p class="feedback">Correct. Explanation text goes here.</p>
      </div>
      <p class="foot">Sample screen: lecture text and the question are placeholders, not study content.</p>
    </div>`;
}

function render() {
  const root = document.getElementById("app");
  const home = document.createElement("div");
  const library = document.createElement("div");
  const lecture = document.createElement("div");
  renderHome(home);
  renderLibrary(library);
  renderLecture(lecture);
  root.replaceChildren(home, library, lecture);
  const screens = [...root.querySelectorAll(".screen")];
  const nav = document.getElementById("nav");
  const show = (name) => {
    screens.forEach((s) => { s.hidden = s.dataset.screen !== name; });
    [...nav.querySelectorAll("button")].forEach((b) => b.classList.toggle("on", b.dataset.go === name));
    window.scrollTo(0, 0);
  };
  nav.querySelectorAll("button").forEach((b) => { b.onclick = () => show(b.dataset.go); });
  show("home");
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("nav").innerHTML = `
    <button data-go="home">${ICONS.home}Home</button>
    <button data-go="library">${ICONS.library}Library</button>
    <button data-go="lecture">${ICONS.lecture}Lecture</button>`;
  render();
});
