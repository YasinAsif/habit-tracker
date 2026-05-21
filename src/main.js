import "./styles.css";

const STORAGE_KEY = "habit-tracker-data-v1";
const app = document.querySelector("#app");
const statusRegion = document.querySelector("#status");

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

const monthDayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const shortDayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
});

const state = loadState();
let weekOffset = 0;

function loadState() {
  const fallback = { habits: [], completions: {} };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw);
    return {
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      completions:
        parsed.completions && typeof parsed.completions === "object"
          ? parsed.completions
          : {},
    };
  } catch {
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function todayAtMidnight() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function createDate(year, month, day) {
  return new Date(year, month, day, 0, 0, 0, 0);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return createDate(year, month - 1, day);
}

function startOfWeek(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay();
  const mondayIndex = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + mondayIndex);
  return start;
}

function addDays(date, amount) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function isSameDay(left, right) {
  return toDateKey(left) === toDateKey(right);
}

function isFutureDate(date) {
  return date > todayAtMidnight();
}

function getWeekDates(offset) {
  const base = addDays(startOfWeek(todayAtMidnight()), offset * 7);
  return Array.from({ length: 7 }, (_, index) => addDays(base, index));
}

function getWeekLabel(weekDates) {
  const first = weekDates[0];
  const last = weekDates[weekDates.length - 1];

  if (first.getFullYear() === last.getFullYear()) {
    return `${monthDayFormatter.format(first)} - ${monthDayFormatter.format(last)}, ${first.getFullYear()}`;
  }

  return `${monthDayFormatter.format(first)}, ${first.getFullYear()} - ${monthDayFormatter.format(last)}, ${last.getFullYear()}`;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getHabitCompletions(habitId) {
  if (!state.completions[habitId]) {
    state.completions[habitId] = {};
  }

  return state.completions[habitId];
}

function isChecked(habitId, dateKey) {
  return Boolean(state.completions[habitId]?.[dateKey]);
}

function getCurrentStreak(habitId) {
  const completions = state.completions[habitId] || {};
  const today = todayAtMidnight();
  const endDate = isChecked(habitId, toDateKey(today)) ? today : addDays(today, -1);

  let streak = 0;
  let cursor = new Date(endDate);

  while (true) {
    const key = toDateKey(cursor);
    if (!completions[key]) {
      break;
    }

    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function getWeekStats(weekDates) {
  let checked = 0;

  for (const habit of state.habits) {
    for (const date of weekDates) {
      if (isChecked(habit.id, toDateKey(date))) {
        checked += 1;
      }
    }
  }

  return checked;
}

function getTotalChecked() {
  return Object.values(state.completions).reduce((count, habitMap) => {
    return count + Object.keys(habitMap).length;
  }, 0);
}

function getCompletionRate(weekDates) {
  const totalCells = state.habits.length * weekDates.length;
  if (!totalCells) {
    return 0;
  }

  return Math.round((getWeekStats(weekDates) / totalCells) * 100);
}

function createHabitId() {
  return `habit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function setStatus(message) {
  statusRegion.textContent = message;
}

function addHabit(name) {
  const trimmed = name.trim();
  if (!trimmed) {
    setStatus("Type a habit name before adding it.");
    return;
  }

  state.habits.push({
    id: createHabitId(),
    name: trimmed,
    createdAt: new Date().toISOString(),
  });

  saveState();
  render();
  setStatus(`${trimmed} added.`);
}

function updateHabitName(habitId, name) {
  const habit = state.habits.find((entry) => entry.id === habitId);
  if (!habit) {
    return;
  }

  habit.name = name;
  saveState();
}

function deleteHabit(habitId) {
  const habit = state.habits.find((entry) => entry.id === habitId);
  if (!habit) {
    return;
  }

  const confirmed = window.confirm(`Delete "${habit.name}"? This removes its checkmarks too.`);
  if (!confirmed) {
    return;
  }

  state.habits = state.habits.filter((entry) => entry.id !== habitId);
  delete state.completions[habitId];
  saveState();
  render();
  setStatus(`${habit.name} deleted.`);
}

function toggleHabit(habitId, dateKey) {
  const date = fromDateKey(dateKey);
  if (isFutureDate(date)) {
    return;
  }

  const completions = getHabitCompletions(habitId);

  if (completions[dateKey]) {
    delete completions[dateKey];
  } else {
    completions[dateKey] = true;
  }

  saveState();
  render();
  setStatus(`Updated ${date.toLocaleDateString("en-US", { weekday: "long" })}.`);
}

function renderEmptyState() {
  return `
    <div class="empty-state">
      <div class="empty-art" aria-hidden="true">○</div>
      <h2>No habits yet</h2>
      <p>Add one habit above to start a weekly grid. Keep it simple: read, walk, stretch, water plants, anything you want to repeat.</p>
      <ul>
        <li>Type a habit name in the add box.</li>
        <li>Use the weekly grid to tick each day.</li>
        <li>Watch the streak counter grow on the left.</li>
      </ul>
    </div>
  `;
}

function renderGrid(weekDates) {
  const weekStats = getWeekStats(weekDates);
  const completionRate = getCompletionRate(weekDates);

  const headerCells = [
    `
      <div class="grid-cell grid-head sticky-corner" style="grid-column: span 1;">
        Habit
      </div>
    `,
    ...weekDates.map((date) => {
      const isToday = isSameDay(date, todayAtMidnight());
      return `
        <div class="grid-cell grid-head ${isToday ? "today" : ""}" data-date="${toDateKey(date)}">
          <span>${shortDayFormatter.format(date)}</span>
          <strong>${monthDayFormatter.format(date)}</strong>
        </div>
      `;
    }),
  ];

  const bodyCells = state.habits.flatMap((habit) => {
    const currentStreak = getCurrentStreak(habit.id);

    const habitCells = [
      `
        <div class="grid-cell habit-cell sticky-left">
          <div class="habit-row">
            <label class="sr-only" for="habit-${habit.id}">Rename habit</label>
            <input
              id="habit-${habit.id}"
              class="habit-input"
              data-action="rename-habit"
              data-habit-id="${habit.id}"
              value="${escapeHtml(habit.name)}"
              spellcheck="false"
            />
            <button class="icon-button" type="button" data-action="delete-habit" data-habit-id="${habit.id}" aria-label="Delete ${escapeHtml(habit.name)}">
              Delete
            </button>
          </div>
          <div class="habit-meta">
            <span class="streak-badge">${currentStreak} day${currentStreak === 1 ? "" : "s"}</span>
            <span class="muted">streak</span>
          </div>
        </div>
      `,
      ...weekDates.map((date) => {
        const dateKey = toDateKey(date);
        const checked = isChecked(habit.id, dateKey);
        const disabled = isFutureDate(date);
        const isToday = isSameDay(date, todayAtMidnight());
        return `
          <button
            class="grid-cell day-toggle ${checked ? "checked" : ""} ${isToday ? "today" : ""}"
            type="button"
            data-action="toggle-day"
            data-habit-id="${habit.id}"
            data-date-key="${dateKey}"
            ${disabled ? "disabled" : ""}
            aria-pressed="${checked}"
            aria-label="${escapeHtml(habit.name)} on ${dayFormatter.format(date)}${disabled ? " is in the future" : checked ? " is complete" : " is not complete"}"
          >
            <span class="check-mark" aria-hidden="true">${checked ? "✓" : ""}</span>
          </button>
        `;
      }),
    ];

    return habitCells;
  });

  const gridMinWidth = `calc(18rem + ${weekDates.length} * 5.75rem)`;

  return `
    <div class="grid-shell">
      <div class="grid-toolbar">
        <div>
          <p class="section-label">Weekly grid</p>
          <p class="muted">${state.habits.length} habit${state.habits.length === 1 ? "" : "s"} · ${weekStats} check${weekStats === 1 ? "" : "s"} logged</p>
        </div>
        <div class="rate-pill" aria-label="Weekly completion rate">${completionRate}% this week</div>
      </div>
      <div class="grid-scroll" role="region" aria-label="Habit tracker grid" tabindex="0">
        <div class="tracker-grid" style="grid-template-columns: minmax(14rem, 1.35fr) repeat(${weekDates.length}, minmax(4.9rem, 1fr)); min-width: ${gridMinWidth};">
          ${headerCells.join("")}
          ${bodyCells.join("")}
        </div>
      </div>
    </div>
  `;
}

function render() {
  const weekDates = getWeekDates(weekOffset);
  const weekLabel = getWeekLabel(weekDates);
  const todayWeekOffset = 0;
  const totalChecked = getTotalChecked();
  const completionRate = getCompletionRate(weekDates);
  const checkedToday = state.habits.filter((habit) => isChecked(habit.id, toDateKey(todayAtMidnight()))).length;

  app.innerHTML = `
    <section class="hero card">
      <div class="hero-copy">
        <p class="eyebrow">Weekly habit tracker</p>
        <h1>Build streaks one day at a time.</h1>
        <p class="lead">Add a habit, tick the days off in the grid, and keep your progress saved through a full reload.</p>
        <div class="hero-chips" aria-label="Current progress summary">
          <div class="summary-chip">
            <span class="summary-label">Habits</span>
            <strong>${state.habits.length}</strong>
          </div>
          <div class="summary-chip">
            <span class="summary-label">Checked today</span>
            <strong>${checkedToday}</strong>
          </div>
          <div class="summary-chip">
            <span class="summary-label">Total logs</span>
            <strong>${totalChecked}</strong>
          </div>
        </div>
      </div>
      <form class="add-form" id="add-form">
        <div class="add-copy">
          <p class="section-label">New habit</p>
          <p class="muted">Keep it short, specific, and repeatable.</p>
        </div>
        <label class="sr-only" for="habit-name">New habit</label>
        <input id="habit-name" name="habitName" type="text" placeholder="Read 30 min" autocomplete="off" />
        <button type="submit" class="primary-button">Add habit</button>
      </form>
    </section>

    <section class="card controls-card" aria-label="Week navigation">
      <div class="controls-row">
        <div>
          <p class="section-label">${weekOffset === 0 ? "This week" : "Week view"}</p>
          <h2>${weekLabel}</h2>
        </div>
        <div class="nav-buttons">
          <button type="button" class="secondary-button" data-action="prev-week">Previous week</button>
          <button type="button" class="secondary-button" data-action="back-week" ${weekOffset === todayWeekOffset ? "disabled" : ""}>Back to this week</button>
          <button type="button" class="secondary-button" data-action="next-week">Next week</button>
        </div>
      </div>
      <div class="nav-footer">
        <p class="muted">Monday starts the week so the grid lines up with the workweek and most planning tools.</p>
        <div class="week-meter" aria-hidden="true">
          <span style="width: ${completionRate}%"></span>
        </div>
      </div>
    </section>

    <section class="card tracker-card">
      ${state.habits.length ? renderGrid(weekDates) : renderEmptyState()}
    </section>
  `;
}

app.addEventListener("submit", (event) => {
  if (event.target.id !== "add-form") {
    return;
  }

  event.preventDefault();
  const input = event.target.elements.habitName;
  addHabit(input.value);
  input.value = "";
  input.focus();
});

app.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const action = button.dataset.action;

  if (action === "toggle-day") {
    toggleHabit(button.dataset.habitId, button.dataset.dateKey);
  }

  if (action === "delete-habit") {
    deleteHabit(button.dataset.habitId);
  }

  if (action === "prev-week") {
    weekOffset -= 1;
    render();
  }

  if (action === "next-week") {
    weekOffset += 1;
    render();
  }

  if (action === "back-week") {
    weekOffset = 0;
    render();
  }
});

app.addEventListener("input", (event) => {
  const input = event.target.closest('input[data-action="rename-habit"]');
  if (!input) {
    return;
  }

  updateHabitName(input.dataset.habitId, input.value);
});

render();