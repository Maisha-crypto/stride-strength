const days = [
  {title: "Interval walk", type: "Walk", focus: "Alternate brisk and easy walking"},
  {title: "Full body A", type: "Strength", focus: "Squat, horizontal push and pull", exercises: [
    ["Squat", "3 × 5–8"], ["Bench press", "3 × 5–8"], ["Barbell row", "3 × 6–10"],
    ["Calf raise", "2 × 10–15"], ["Plank", "2 × 20–45 sec"]
  ]},
  {title: "Full body B", type: "Strength", focus: "Hip hinge, vertical push and pull", exercises: [
    ["Romanian deadlift", "3 × 6–10"], ["Overhead press", "3 × 6–10"], ["Pull-up or assisted pull-up", "3 × 5–8"],
    ["Leg press", "2 × 8–12"], ["Face pull", "2 × 12–15"], ["Hammer curl", "2 × 10–15"]
  ]},
  {title: "Interval walk", type: "Walk", focus: "Use an easy pace if Friday's lift needs fresher legs"},
  {title: "Full body C", type: "Strength", focus: "Deadlift, single-leg work and upper-body volume", exercises: [
    ["Deadlift", "2 × 4–6"], ["Bulgarian split squat", "2 × 8–10 per side"], ["Incline dumbbell press", "3 × 8–12"],
    ["Seated cable row", "3 × 8–12"], ["Triceps pushdown", "2 × 10–15"], ["Hanging leg raise", "2 × 8–12"]
  ]},
  {title: "Optional walk", type: "Walk", focus: "Take an easy walk, or do intervals if you feel recovered"},
  {title: "Rest and reset", type: "Recovery", focus: "Rest, stretch gently if you like, and plan the week ahead"}
];
const previousDays = [days[1], days[0], ...days.slice(2)];
const scheduleStart = "2026-12-07";
const habits = [
  ["water", "Keep water available and drink regularly"],
  ["food", "Include a protein source and fibre-rich foods in meals"],
  ["movement", "Follow today’s plan, including recovery when scheduled"],
  ["sleep", "Keep a consistent bedtime and allow time for sleep"]
];
const sessionLabels = {
  Strength: {label: "Lift"},
  Walk: {symbol: "◒", label: "Walk"},
  Recovery: {symbol: "☾", label: "Rest"}
};
const $ = (id) => document.getElementById(id);
const key = "stride-strength-v1";
const empty = {training: {}, meals: {}, habits: {}, supplements: [], taken: {}, measures: {}};
let persistence = true;
let state;
try {
  state = {...empty, ...JSON.parse(localStorage.getItem(key) || "{}")};
} catch {
  state = {...empty};
  persistence = false;
}
let noticeTimeout;
function notify(message) {
  $("status").textContent = message;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => {$("status").textContent = "";}, 3500);
}
function save(message) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    persistence = true;
  } catch {
    persistence = false;
  }
  notify(persistence ? message : "Saved for this page only. Browser storage is unavailable.");
  renderOverview();
}
const zone = "Africa/Johannesburg";
const dateKey = () => new Intl.DateTimeFormat("sv-SE", {timeZone: zone}).format(new Date());
const parseDate = (value) => new Date(value + "T12:00:00Z");
const formatDate = (value, options) => new Intl.DateTimeFormat("en-ZA", {...options, timeZone: zone}).format(parseDate(value));
const shortDate = (value) => formatDate(value, {day: "numeric", month: "short"});
const dayIndex = (value) => (parseDate(value).getUTCDay() + 6) % 7;
function sessionFor(date) {
  const schedule = date < scheduleStart ? previousDays : days;
  return schedule[dayIndex(date)];
}
function offsetDate(value, offset) {
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
function weekOf(value) {
  const monday = offsetDate(value, -dayIndex(value));
  return days.map((_, index) => offsetDate(monday, index));
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function activityIcon(type) {
  const icon = type === "Strength" ? element("span", undefined, "dumbbell") : element("span", sessionLabels[type].symbol);
  icon.setAttribute("aria-hidden", "true");
  return icon;
}
const liftVariant = "Pull-up or assisted pull-up";
const guideByName = new Map(exerciseGroups.flatMap(({exercises}) => exercises.map((guide) => [guide.name, guide])));
const exerciseDialog = $("exercise-dialog");
const exerciseVideo = $("exercise-video");
const exerciseEmbed = $("exercise-video-embed");
let demoRequest = null;
let demoUrl = null;

function exerciseFrame(guide, index) {
  const [left, right] = guide.x[index];
  const [top, bottom] = guide.y;
  const width = right - left;
  const height = bottom - top;
  const frame = element("div", undefined, "exercise-frame");
  frame.style.aspectRatio = width + " / " + height;
  frame.style.backgroundSize = (1024 / width * 100) + "% " + (1536 / height * 100) + "%";
  frame.style.backgroundPosition = (left / (1024 - width) * 100) + "% " + (top / (1536 - height) * 100) + "%";
  return frame;
}

function openExerciseGuide(name) {
  const guide = guideByName.get(name === liftVariant ? "Pull-up" : name);
  $("exercise-dialog-title").textContent = name;
  const variant = $("exercise-variant");
  variant.hidden = name !== liftVariant;
  variant.textContent = "The photos show an unassisted pull-up.";
  $("exercise-demo-variant").hidden = name !== liftVariant;
  $("exercise-demo-select").value = "Pull-up";
  const frames = ["Start", "Middle", "Finish"].map((position, index) => {
    const figure = element("figure");
    const frame = exerciseFrame(guide, index);
    frame.setAttribute("role", "img");
    frame.setAttribute("aria-label", guide.name + " · " + position + " position from the original gym guide");
    figure.append(frame, element("figcaption", position));
    return figure;
  });
  $("exercise-frames").replaceChildren(...frames);
  exerciseDialog.showModal();
  loadExerciseDemo(guide.name);
}

function releaseExerciseDemo() {
  demoRequest?.abort();
  demoRequest = null;
  exerciseVideo.pause();
  exerciseVideo.removeAttribute("src");
  exerciseVideo.load();
  exerciseEmbed.removeAttribute("src");
  if (demoUrl) URL.revokeObjectURL(demoUrl);
  demoUrl = null;
}

async function loadExerciseDemo(name) {
  const slug = exerciseDemos[name];
  releaseExerciseDemo();
  const stem = "exercise-demos/" + slug;
  const status = $("exercise-video-status");
  const source = $("exercise-video-source");
  const credit = exerciseDemoCredits[slug];
  source.href = credit?.url || "https://www.strengthlog.com/" + slug + "/";
  source.textContent = credit?.label || "StrengthLog source and instructions";
  exerciseVideo.hidden = Boolean(credit?.youtube);
  exerciseEmbed.hidden = !credit?.youtube;
  if (credit?.youtube) {
    status.hidden = true;
    exerciseEmbed.title = name + " form demonstration";
    exerciseEmbed.src = "https://www.youtube-nocookie.com/embed/" + credit.youtube + "?playsinline=1";
    return;
  }
  const request = new AbortController();
  demoRequest = request;
  exerciseVideo.poster = stem + ".jpg";
  exerciseVideo.setAttribute("aria-label", name + " form demonstration");
  status.textContent = "Loading video…";
  status.hidden = false;
  try {
    const response = await fetch(stem + ".mp4", {signal: request.signal});
    if (!response.ok) throw Error("Video unavailable");
    const bytes = await response.arrayBuffer();
    if (request !== demoRequest) return;
    demoUrl = URL.createObjectURL(new Blob([bytes], {type: "video/mp4"}));
    exerciseVideo.src = demoUrl;
    status.hidden = true;
  } catch (error) {
    if (request === demoRequest && error.name !== "AbortError") status.textContent = "Open the source link to view the demonstration.";
  }
}
exerciseVideo.addEventListener("error", () => {
  if (!demoUrl) return;
  $("exercise-video-status").textContent = "Open the source link to view the demonstration.";
  $("exercise-video-status").hidden = false;
});
exerciseDialog.addEventListener("close", () => {
  if (!exerciseDialog.open) releaseExerciseDemo();
});
$("exercise-demo-select").addEventListener("change", (event) => loadExerciseDemo(event.target.value));

function renderExerciseCatalog() {
  const query = $("exercise-search").value.trim().toLowerCase().replace(/[-\s]+/g, " ");
  const sections = [];
  for (const {title, exercises} of exerciseGroups) {
    const matches = exercises.filter(({name}) => name.toLowerCase().replace(/[-\s]+/g, " ").includes(query));
    if (!matches.length) continue;
    const section = element("section", undefined, "card exercise-section");
    const list = element("div", undefined, "exercise-grid");
    for (const guide of matches) {
      const button = element("button", undefined, "exercise-card");
      button.type = "button";
      button.setAttribute("aria-haspopup", "dialog");
      const thumb = exerciseFrame(guide, 1);
      thumb.setAttribute("aria-hidden", "true");
      button.append(thumb, element("span", guide.name));
      button.addEventListener("click", () => openExerciseGuide(guide.name));
      list.append(button);
    }
    section.append(element("h2", title), list);
    sections.push(section);
  }
  $("exercise-catalog").replaceChildren(...sections);
  $("exercise-empty").hidden = Boolean(sections.length);
}
$("exercise-search").addEventListener("input", renderExerciseCatalog);
renderExerciseCatalog();
function checkbox(label, checked, change) {
  const wrapper = element("label", undefined, "check");
  const input = element("input");
  input.type = "checkbox";
  input.checked = Boolean(checked);
  input.addEventListener("change", () => change(input.checked));
  wrapper.append(input, element("span", label));
  return wrapper;
}
function renderOverview() {
  const today = dateKey();
  const week = weekOf(today);
  const current = sessionFor(today);
  $("today").dateTime = today;
  $("today").textContent = formatDate(today, {weekday: "short", day: "numeric", month: "long", year: "numeric"});
  $("week-range").textContent = shortDate(week[0]) + " – " + shortDate(week[6]);
  $("today-title").textContent = current.title;
  $("today-detail").textContent = current.focus;
  $("today-card").dataset.activity = current.type;
  const lifts = new Set();
  let walks = 0;
  for (const date of week) {
    const entry = state.training[date];
    if (!entry?.done) continue;
    const session = entry.session || previousDays[dayIndex(date)];
    if (session.type === "Strength") lifts.add(session.title);
    if (session.type === "Walk") walks += 1;
  }
  const habitDays = week.filter((date) => habits.every(([id]) => state.habits[date]?.[id])).length;
  const metrics = [
    [lifts.size, 3, "Lifts completed", "Strength"],
    [walks, 3, "Walks completed", "Walk"],
    [habitDays, 7, "Checklist days", "Recovery"]
  ];
  $("stats").replaceChildren(...metrics.map(([value, total, label, type]) => {
    const card = element("div", undefined, "stat");
    card.dataset.activity = type;
    const copy = element("div");
    const displayValue = type === "Walk" ? value : value + "/" + total;
    copy.append(element("strong", displayValue), element("span", label));
    const ring = element("span", undefined, "stat-ring");
    ring.setAttribute("aria-hidden", "true");
    ring.append(activityIcon(type));
    ring.style.setProperty("--fill", Math.min(value / total, 1) * 100 + "%");
    card.append(copy, ring);
    return card;
  }));
  $("week-strip").replaceChildren(...week.map((date) => {
    const day = sessionFor(date);
    const link = element("a", undefined, "week-cell");
    link.href = "#training";
    link.setAttribute("aria-label", formatDate(date, {weekday: "long", day: "numeric", month: "short"}) + ", " + day.title);
    if (date === today) link.setAttribute("aria-current", "date");
    link.dataset.activity = day.type;
    link.append(element("span", formatDate(date, {weekday: "short"})), activityLabel(day));
    link.addEventListener("click", () => selectTrainingDate(date));
    return link;
  }));
}
function activityLabel(day) {
  const {label} = sessionLabels[day.type];
  const badge = element("span", label, "activity-label");
  const icon = activityIcon(day.type);
  icon.classList.add("activity-symbol");
  badge.prepend(icon);
  return badge;
}
function selectTrainingDate(date) {
  $("training-date").value = date;
  renderTraining();
}
$("today-session").addEventListener("click", () => selectTrainingDate(dateKey()));
function renderTraining() {
  const value = $("training-date").value;
  if (!value) return;
  const day = sessionFor(value);
  const entry = state.training[value] || {};
  $("days").replaceChildren(...weekOf(value).map((date) => {
    const button = element("button");
    const planned = sessionFor(date);
    button.type = "button";
    button.dataset.activity = planned.type;
    button.setAttribute("aria-pressed", String(date === value));
    const done = state.training[date]?.done ? ", completed" : "";
    button.setAttribute("aria-label", formatDate(date, {weekday: "long", day: "numeric", month: "short"}) + ", " + planned.title + done);
    button.append(element("span", formatDate(date, {weekday: "short"})), activityLabel(planned), element("small", state.training[date]?.done ? "✓ " + parseDate(date).getUTCDate() : parseDate(date).getUTCDate()));
    button.addEventListener("click", () => {
      selectTrainingDate(date);
      $("days").querySelector('[aria-pressed="true"]').focus();
    });
    return button;
  }));
  const session = $("session");
  session.dataset.activity = day.type;
  session.replaceChildren(element("p", day.type, "eyebrow"), element("h2", day.title), element("p", day.focus));
  const loggedSession = entry.session || previousDays[dayIndex(value)];
  if (entry.done && loggedSession.title !== day.title) {
    session.append(element("p", "Previously logged for this date: " + loggedSession.title + "."));
  }
  if (day.exercises) {
    const wrap = element("div", undefined, "table-wrap");
    const table = element("table");
    const headings = table.createTHead().insertRow();
    headings.append(element("th", "Exercise"), element("th", "Working sets × reps"));
    const body = table.createTBody();
    for (const [name, target] of day.exercises) {
      const row = body.insertRow();
      const nameCell = element("td");
      const trigger = element("button", name, "exercise-link");
      trigger.type = "button";
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-label", "View positions for " + name);
      trigger.addEventListener("click", () => openExerciseGuide(name));
      nameCell.append(trigger);
      row.append(nameCell, element("td", target));
    }
    wrap.append(table);
    session.append(wrap);
  }
  if (day.type === "Walk") session.append(element("p", "Walk at a time that suits you. Steady walking is also an option."));
  const form = element("form");
  let completion = entry.done;
  const notes = element("textarea");
  notes.rows = 3;
  notes.maxLength = 1500;
  notes.placeholder = day.exercises ? "Loads, reps or how the session felt" : "Minutes, rounds or how it felt";
  notes.value = entry.notes || "";
  const notesLabel = element("label", "Session notes");
  notesLabel.append(notes);
  form.append(checkbox("Session completed", completion, (checked) => {completion = checked;}), notesLabel, element("button", "Save session", "accent"));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const logged = state.training[value];
    const {title, type} = logged?.done ? logged.session || previousDays[dayIndex(value)] : day;
    state.training[value] = {done: Boolean(completion), notes: notes.value.trim(), session: {title, type}};
    save("Session saved.");
    const selected = $("days").querySelector('[aria-pressed="true"]');
    selected.setAttribute("aria-label", formatDate(value, {weekday: "long", day: "numeric", month: "short"}) + ", " + day.title + (completion ? ", completed" : ""));
    selected.lastElementChild.textContent = (completion ? "✓ " : "") + parseDate(value).getUTCDate();
  });
  session.append(form);
  $("walk-timer").hidden = day.type !== "Walk";
  $("lifting-guide").hidden = day.type !== "Strength";
  prepareWalkAudio();
}
const mealForm = $("meal-form");
const mealSuggestions = $("meal-suggestions");
const nutritionTabs = [...$("nutrition").querySelectorAll('[role="tab"]')];
function showNutritionTab(tab) {
  for (const item of nutritionTabs) {
    const selected = item === tab;
    item.setAttribute("aria-selected", String(selected));
    item.tabIndex = selected ? 0 : -1;
    $(item.getAttribute("aria-controls")).hidden = !selected;
  }
}
for (const [index, tab] of nutritionTabs.entries()) {
  tab.addEventListener("click", () => showNutritionTab(tab));
  tab.addEventListener("keydown", (event) => {
    const last = nutritionTabs.length - 1;
    const nextIndex = {ArrowLeft: (index + last) % nutritionTabs.length, ArrowRight: (index + 1) % nutritionTabs.length, Home: 0, End: last}[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const next = nutritionTabs[nextIndex];
    showNutritionTab(next);
    next.focus();
  });
}
for (const button of $("nutrition-smoothies").querySelectorAll(".log-smoothie")) {
  button.addEventListener("click", () => {
    const recipe = button.closest(".smoothie-recipe").querySelector("h3").textContent + " smoothie";
    const snack = mealForm.elements.snack;
    const notes = snack.value.trim();
    const updated = notes ? notes + " · " + recipe : recipe;
    showNutritionTab($("nutrition-tab-log"));
    snack.focus();
    if (notes.split(" · ").includes(recipe)) return;
    if (updated.length > snack.maxLength) {
      notify("Your snack notes are full. Edit them to make room for the smoothie.");
      return;
    }
    snack.value = updated;
    notify("Smoothie added to the draft. Save meals to keep it.");
  });
}
function renderMeals() {
  const date = $("food-date").value;
  const record = state.meals[date] || {};
  for (const name of ["breakfast", "lunch", "dinner", "snack"]) mealForm.elements[name].value = record[name] || "";
  const weekday = dayIndex(date);
  const planId = ["monday-24", "regular-16", "regular-16", "regular-16", "regular-16", "regular-16", "sunday-meals"][weekday];
  for (const button of mealSuggestions.querySelectorAll("button")) {
    button.hidden = button.dataset.mealsFrom !== planId;
  }
}
for (const button of mealSuggestions.querySelectorAll("button")) {
  button.addEventListener("click", () => {
    const plan = $(button.dataset.mealsFrom);
    const isTuesday = dayIndex($("food-date").value) === 1;
    let added = 0;
    for (const meal of plan.querySelectorAll("[data-meal]")) {
      const field = mealForm.elements[meal.dataset.meal];
      if (field.value.trim()) continue;
      const time = meal.parentElement.querySelector("time");
      field.value = time && !isTuesday ? time.textContent + " · " + meal.textContent : meal.textContent;
      added += 1;
    }
    notify(added ? "Suggestions added to empty fields. Save meals to keep them." : "Meal fields already have entries. Edit them directly to change the plan.");
  });
}
mealForm.addEventListener("submit", (event) => {
  event.preventDefault();
  state.meals[$("food-date").value] = Object.fromEntries(new FormData(mealForm));
  save("Meals saved.");
});
function renderHabits() {
  const date = $("routine-date").value;
  if (!date) return;
  const record = state.habits[date] ||= {};
  $("habits").replaceChildren(...habits.map(([id, label]) => {
    const row = checkbox(label, record[id], (checked) => {
      record[id] = checked;
      save("Routine updated.");
    });
    row.classList.add("habit-row");
    return row;
  }));
}
function renderSupplements() {
  const date = $("supp-date").value;
  if (!date) return;
  const list = $("supp-list");
  const archived = $("supp-archived");
  list.replaceChildren();
  archived.replaceChildren();
  const taken = state.taken[date] ||= {};
  for (const item of state.supplements) {
    const row = element("li", undefined, "supp-row");
    const label = checkbox(item.name, taken[item.id], (checked) => {
      taken[item.id] = checked;
      save("Supplement log updated.");
    });
    if (item.directions) label.lastElementChild.append(element("small", item.directions));
    const action = element("button", item.archived ? "Restore" : "Archive");
    action.type = "button";
    action.setAttribute("aria-label", action.textContent + " " + item.name);
    action.addEventListener("click", () => {
      item.archived = !item.archived;
      save(item.archived ? "Supplement archived." : "Supplement restored.");
      renderSupplements();
    });
    row.append(label, action);
    (item.archived ? archived : list).append(row);
  }
  if (!list.children.length) list.append(element("li", "No active supplements."));
  if (!archived.children.length) archived.append(element("li", "No archived supplements."));
}
$("supp-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = form.elements.name.value.trim();
  if (!name) {
    notify("Enter a supplement name.");
    return;
  }
  state.supplements.push({id: Date.now() + "-" + Math.random().toString(36).slice(2), name, directions: form.elements.directions.value.trim()});
  form.reset();
  save("Supplement added.");
  renderSupplements();
});
const measureForm = $("measure-form");
const number = new Intl.NumberFormat("en-ZA", {maximumFractionDigits: 1});
const measurementFields = [
  {name: "weight", unit: "kg"},
  {name: "waist", unit: "cm"}
];
const chartPoints = {};
function drawTrend(field) {
  const canvas = $(field.name + "-chart");
  const points = chartPoints[field.name];
  const {width, height} = canvas.getBoundingClientRect();
  if (!points?.length || width < 100 || height < 50) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  ctx.font = "12px system-ui, sans-serif";
  const accent = getComputedStyle(canvas).getPropertyValue("--metric").trim();
  const range = points.reduce(({min, max}, point) => ({min: Math.min(min, point.value), max: Math.max(max, point.value)}), {min: Infinity, max: -Infinity});
  const padding = Math.max(0.6, (range.max - range.min) * 0.15);
  const low = Math.max(0, range.min - padding);
  const high = range.max + padding;
  const ticks = [high, (high + low) / 2, low];
  const left = Math.max(...ticks.map((tick) => ctx.measureText(number.format(tick)).width)) + 12;
  const right = width - 12;
  const top = 14;
  const bottom = height - 32;
  const first = points[0];
  const last = points.at(-1);
  const timeline = last.time - first.time;
  const x = (point) => timeline ? left + (right - left) * (point.time - first.time) / timeline : (left + right) / 2;
  const y = (value) => bottom - (bottom - top) * (value - low) / (high - low);
  ctx.fillStyle = "#bdc2bc";
  ctx.strokeStyle = "rgba(189, 194, 188, 0.21)";
  ctx.textBaseline = "middle";
  for (const value of ticks) {
    ctx.beginPath();
    ctx.moveTo(left, y(value));
    ctx.lineTo(right, y(value));
    ctx.stroke();
    ctx.fillText(number.format(value), 0, y(value));
  }
  if (timeline) {
    ctx.fillText(shortDate(first.date), left, height - 13);
    ctx.textAlign = "right";
    ctx.fillText(shortDate(last.date), right, height - 13);
  } else {
    ctx.textAlign = "center";
    ctx.fillText(shortDate(first.date), x(first), height - 13);
  }
  const trace = () => {
    ctx.moveTo(x(first), y(first.value));
    for (const point of points.slice(1)) ctx.lineTo(x(point), y(point.value));
  };
  if (timeline) {
    const wash = ctx.createLinearGradient(0, top, 0, bottom);
    wash.addColorStop(0, accent + "47");
    wash.addColorStop(1, accent + "00");
    ctx.beginPath();
    trace();
    ctx.lineTo(x(last), bottom);
    ctx.lineTo(x(first), bottom);
    ctx.closePath();
    ctx.fillStyle = wash;
    ctx.fill();
    ctx.beginPath();
    trace();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.fillStyle = accent;
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(x(point), y(point.value), point === last ? 4 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
const chartObserver = new ResizeObserver((entries) => {
  for (const {target} of entries) drawTrend(measurementFields.find((field) => target.id === field.name + "-chart"));
});
for (const {name} of measurementFields) chartObserver.observe($(name + "-chart"));
function renderMeasurements() {
  const entries = Object.entries(state.measures).sort(([a], [b]) => a.localeCompare(b));
  for (const field of measurementFields) {
    const {name, unit} = field;
    const points = entries.filter(([, record]) => Number.isFinite(record[name]))
      .map(([date, record]) => ({date, time: parseDate(date).getTime(), value: record[name]}));
    chartPoints[name] = points;
    const last = points.at(-1);
    $(name + "-value").textContent = last ? number.format(last.value) + " " + unit : "—";
    let message = "Your trend appears after your first check-in.";
    if (points.length === 1) message = "First check-in · " + shortDate(last.date);
    if (points.length > 1) {
      const change = Number((last.value - points[0].value).toFixed(1));
      message = change === 0 ? "Steady since first check-in" : number.format(Math.abs(change)) + " " + unit + (change < 0 ? " lower" : " higher") + " since first check-in";
    }
    $(name + "-trend").textContent = message;
    $(name + "-chart").hidden = !points.length;
    drawTrend(field);
  }
  const body = $("measurements");
  body.replaceChildren();
  $("measure-empty").hidden = Boolean(entries.length);
  $("measure-history").hidden = !entries.length;
  for (const [date, {weight, waist, height}] of entries.reverse()) {
    const label = formatDate(date, {day: "numeric", month: "short", year: "numeric"});
    const dateButton = element("button", label, "table-date");
    dateButton.type = "button";
    dateButton.setAttribute("aria-label", "Edit check-in for " + label);
    dateButton.addEventListener("click", () => {
      measureForm.elements.date.value = date;
      loadMeasurementsForDate();
      measureForm.elements.weight.focus();
    });
    const dateCell = element("th");
    dateCell.scope = "row";
    dateCell.append(dateButton);
    body.insertRow().append(dateCell,
      element("td", weight == null ? "—" : number.format(weight) + " kg"),
      element("td", waist == null ? "—" : number.format(waist) + " cm"),
      element("td", waist && height ? (waist / height).toFixed(2) : "—"));
  }
}
function loadMeasurementsForDate() {
  const date = measureForm.elements.date.value;
  const entry = state.measures[date];
  const lastHeight = Object.keys(state.measures).sort().reverse().find((day) => state.measures[day].height);
  const {weight, waist, height} = measureForm.elements;
  weight.value = entry?.weight ?? "";
  waist.value = entry?.waist ?? "";
  height.value = entry?.height ?? state.measures[lastHeight]?.height ?? "";
  height.required = Boolean(waist.value);
}
measureForm.elements.date.addEventListener("change", loadMeasurementsForDate);
measureForm.elements.waist.addEventListener("input", () => {
  measureForm.elements.height.required = Boolean(measureForm.elements.waist.value);
});
measureForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const {date, weight, waist, height} = measureForm.elements;
  if (!weight.value && !waist.value) {
    notify("Enter a weight or waist measurement.");
    weight.focus();
    return;
  }
  const record = {...state.measures[date.value]};
  if (weight.value) record.weight = weight.valueAsNumber;
  if (waist.value) {
    record.waist = waist.valueAsNumber;
    record.height = height.valueAsNumber;
  }
  state.measures[date.value] = record;
  save("Check-in saved.");
  loadMeasurementsForDate();
  renderMeasurements();
});
const phaseSeconds = 180;
let walk = null;
let silentTicker = null;
let preparedAudio = null;
const walkAudio = $("walk-timer-audio");
const previewAudio = $("walk-preview-audio");
const walkAudioMode = $("timer-audio-mode");
const walkAudioTest = $("timer-audio-test");
walkAudioMode.value = state.walkAudioMode || "voice";

function walkAudioPath() {
  return "timer-audio/walk-" + walkAudioMode.value + "-" + $("rounds").value + ".mp3";
}

function previewAudioPath() {
  return "timer-audio/" + (walkAudioMode.value === "chime" ? "chime" : "brisk-2") + ".wav";
}

async function loadWalkAudio(preparation, slot, path, type) {
  try {
    const response = await fetch(path, {signal: preparation.controller.signal});
    if (!response.ok) return;
    const bytes = await response.arrayBuffer();
    if (preparedAudio === preparation) preparation[slot] = URL.createObjectURL(new Blob([bytes], {type}));
  } catch {
    // The media player can still try the original URL if preloading fails.
  } finally {
    if (slot === "track" && preparedAudio === preparation) {
      preparation.pending = false;
      tick();
    }
  }
}

function prepareWalkAudio() {
  if (walk) return;
  const shouldLoad = location.hash === "#training" && !$("walk-timer").hidden && walkAudioMode.value !== "off";
  const source = shouldLoad ? walkAudioPath() : "";
  if (preparedAudio?.source === source) return;
  if (preparedAudio) {
    preparedAudio.controller.abort();
    if (preparedAudio.track) URL.revokeObjectURL(preparedAudio.track);
    if (preparedAudio.preview) URL.revokeObjectURL(preparedAudio.preview);
  }
  preparedAudio = source ? {source, pending: true, controller: new AbortController()} : null;
  if (preparedAudio) {
    loadWalkAudio(preparedAudio, "track", source, "audio/mpeg");
    loadWalkAudio(preparedAudio, "preview", previewAudioPath(), "audio/wav");
  }
  tick();
}

function walkSeconds() {
  if (!walk) return 0;
  // The phone's media player advances the audible timer while the page is suspended.
  if (walk.mode !== "off") return Math.min(walk.total, walkAudio.currentTime);
  const runningSeconds = walk.startedAt === null ? 0 : (Date.now() - walk.startedAt) / 1000;
  return Math.min(walk.total, walk.elapsed + runningSeconds);
}

function isWalkPlaying() {
  return walk && (walk.mode === "off" ? walk.startedAt !== null : !walkAudio.paused && !walkAudio.ended);
}

function tick() {
  const seconds = walkSeconds();
  const finished = walk && (seconds >= walk.total || (walk.mode !== "off" && walkAudio.ended));
  if (finished && walk.mode === "off") {
    clearInterval(silentTicker);
    walk.startedAt = null;
    walk.elapsed = walk.total;
  }
  const phase = Math.floor(seconds / phaseSeconds);
  const remaining = finished ? 0 : Math.ceil(phaseSeconds - seconds % phaseSeconds);
  const round = Math.floor(phase / 2) + 1;
  const active = isWalkPlaying();
  const label = finished ? "Walk complete. Cool down at an easy pace." :
    (active ? "" : walk ? "Paused · " : "Ready for ") + "Round " + round + " · " + (phase % 2 ? "Easy" : "Brisk");
  const display = String(Math.floor(remaining / 60)).padStart(2, "0") + ":" + String(remaining % 60).padStart(2, "0");
  if ($("clock").textContent !== display) $("clock").textContent = display;
  if ($("phase").textContent !== label) $("phase").textContent = label;
  const start = $("timer-start");
  const preparing = !walk && preparedAudio?.pending;
  start.textContent = finished ? "Timer complete" : active ? "Pause timer" : walk ? "Resume timer" : preparing ? "Preparing audio…" : "Start timer";
  start.disabled = Boolean(finished || preparing);
  $("rounds").disabled = walkAudioMode.disabled = Boolean(walk);
  walkAudioTest.disabled = Boolean(walk) || walkAudioMode.value === "off";
}

$("timer-start").addEventListener("click", () => {
  if (isWalkPlaying()) {
    if (walk.mode === "off") {
      walk.elapsed = walkSeconds();
      walk.startedAt = null;
      clearInterval(silentTicker);
    } else walkAudio.pause();
    tick();
    return;
  }
  if (!walk) {
    const rounds = Number($("rounds").value);
    const mode = walkAudioMode.value;
    walk = {mode, total: rounds * phaseSeconds * 2, elapsed: 0, startedAt: null};
    previewAudio.pause();
    $("timer-log").textContent = "Timer for " + shortDate($("training-date").value) + ". Save the session above when you finish.";
    if (mode !== "off") {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      walkAudio.src = preparedAudio?.track || walkAudioPath();
      if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
        navigator.mediaSession.metadata = new MediaMetadata({title: "Interval walk · " + rounds + " rounds", artist: "Stride & Strength"});
      }
    }
  }
  if (walk.mode === "off") {
    walk.startedAt = Date.now();
    silentTicker = setInterval(tick, 250);
  } else {
    walkAudio.play().catch((error) => {
      if (error.name !== "AbortError") notify("Walk audio could not play. Try resuming or reset the timer.");
      tick();
    });
  }
  tick();
});
$("timer-reset").addEventListener("click", () => {
  walk = null;
  clearInterval(silentTicker);
  walkAudio.pause();
  walkAudio.removeAttribute("src");
  walkAudio.load();
  previewAudio.pause();
  if (navigator.audioSession) navigator.audioSession.type = "auto";
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
  $("timer-log").textContent = "";
  prepareWalkAudio();
  tick();
});
$("rounds").addEventListener("change", prepareWalkAudio);
for (const name of ["play", "pause", "timeupdate", "seeked", "ended", "error"]) walkAudio.addEventListener(name, tick);
document.addEventListener("visibilitychange", tick);
walkAudioTest.addEventListener("click", () => {
  previewAudio.src = preparedAudio?.preview || previewAudioPath();
  previewAudio.play().catch((error) => {
    if (error.name !== "AbortError") notify("Timer audio could not play. Check your audio settings and try Test sound.");
  });
});
walkAudioMode.addEventListener("change", () => {
  previewAudio.pause();
  state.walkAudioMode = walkAudioMode.value;
  save("Timer audio preference saved.");
  prepareWalkAudio();
  tick();
});
const dateInputs = [["training-date", renderTraining], ["food-date", renderMeals], ["routine-date", renderHabits], ["supp-date", renderSupplements]];
for (const [id, render] of dateInputs) {
  const input = $(id);
  input.value = dateKey();
  input.addEventListener("change", () => {
    if (!input.value) input.value = dateKey();
    render();
  });
  render();
}
measureForm.elements.date.value = dateKey();
loadMeasurementsForDate();
renderMeasurements();
renderOverview();
tick();
function route() {
  const pages = [...document.querySelectorAll(".page")];
  const active = pages.find((page) => "#" + page.id === location.hash) || $("overview");
  for (const page of pages) page.hidden = page !== active;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + active.id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  prepareWalkAudio();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();
