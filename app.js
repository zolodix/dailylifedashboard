const { jsx, jsxs } = require("react/jsx-runtime");

const STORAGE_KEY = "my_life_dashboard_v2";
const SCHEMA_VERSION = 2;
const DAILY_QUEST_TARGET = 3;
const FOCUS_DEFAULT_SECONDS = 25 * 60;
const CLOUD_SNAPSHOT_KEY = "my_life_dashboard_cloud_snapshot";
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

let focusIntervalId = null;
let dragContext = null;

function dateKeyFromDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function todayKey() {
  return dateKeyFromDate(new Date());
}

function parseDateKey(key) {
  const parts = key.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function weekKeyFromDate(dateObj) {
  const copy = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const day = copy.getDay() || 7;
  copy.setDate(copy.getDate() + 4 - day);
  const yearStart = new Date(copy.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((copy - yearStart) / 86400000) + 1) / 7);
  return copy.getFullYear() + "-W" + String(weekNo).padStart(2, "0");
}

function daysDiff(a, b) {
  const left = parseDateKey(a);
  const right = parseDateKey(b);
  left.setHours(0, 0, 0, 0);
  right.setHours(0, 0, 0, 0);
  return Math.round((right - left) / 86400000);
}

function isSameDay(a, b) {
  return a && b && a === b;
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return String(Date.now()) + "-" + String(Math.floor(Math.random() * 100000));
}

function getDefaultState() {
  return {
    meta: {
      schemaVersion: SCHEMA_VERSION,
      lastOpened: todayKey(),
      xpLedger: {},
      actionCounts: {}
    },
    xp: 0,
    level: 1,
    todos: [],
    notes: "",
    reviewReflection: "",
    habits: [
      {
        id: createId(),
        name: "Drink water",
        streak: 0,
        bestStreak: 0,
        lastDone: null,
        frequency: "daily",
        customDays: [],
        freezes: 1,
        graceWeek: null
      },
      {
        id: createId(),
        name: "Walk 20 min",
        streak: 0,
        bestStreak: 0,
        lastDone: null,
        frequency: "weekdays",
        customDays: [],
        freezes: 1,
        graceWeek: null
      }
    ],
    links: [
      { id: createId(), name: "YouTube", url: "https://youtube.com" },
      { id: createId(), name: "Gmail", url: "https://mail.google.com" }
    ],
    goals: [],
    blockers: ["Phone in another room"],
    focus: {
      secondsLeft: FOCUS_DEFAULT_SECONDS,
      isRunning: false,
      lastTickAt: null
    },
    history: {
      daily: {}
    },
    settings: {
      theme: "light",
      focusOnLoad: true,
      compact: false,
      strictDailyStreak: true,
      notificationsEnabled: false,
      autoFreeze: true
    }
  };
}

function normalizeTodo(todo) {
  return {
    id: todo.id || createId(),
    text: String(todo.text || "").trim(),
    priority: todo.priority || "medium",
    effort: Number(todo.effort || 3),
    dueDate: todo.dueDate || null,
    createdAt: todo.createdAt || todayKey(),
    done: !!todo.done,
    doneAt: todo.doneAt || null,
    xpGranted: !!todo.xpGranted,
    reminderSentAt: todo.reminderSentAt || null
  };
}

function normalizeHabit(habit) {
  return {
    id: habit.id || createId(),
    name: String(habit.name || "").trim(),
    streak: Number(habit.streak || 0),
    bestStreak: Number(habit.bestStreak || habit.streak || 0),
    lastDone: habit.lastDone || null,
    frequency: habit.frequency || "daily",
    customDays: Array.isArray(habit.customDays) ? habit.customDays : [],
    freezes: typeof habit.freezes === "number" ? habit.freezes : 1,
    graceWeek: habit.graceWeek || null
  };
}

function normalizeGoal(goal) {
  return {
    id: goal.id || createId(),
    area: String(goal.area || "General").trim(),
    name: String(goal.name || "").trim(),
    milestone: Math.max(1, Number(goal.milestone || 3)),
    progress: Math.max(0, Number(goal.progress || 0)),
    completed: !!goal.completed,
    xpGranted: !!goal.xpGranted,
    linkedTodoIds: Array.isArray(goal.linkedTodoIds) ? goal.linkedTodoIds : [],
    autoLinkedCompletedTodoIds: Array.isArray(goal.autoLinkedCompletedTodoIds)
      ? goal.autoLinkedCompletedTodoIds
      : []
  };
}

function migrateState(rawState) {
  const defaults = getDefaultState();
  const merged = Object.assign({}, defaults, rawState || {});

  merged.meta = Object.assign({}, defaults.meta, rawState && rawState.meta ? rawState.meta : {});
  merged.settings = Object.assign({}, defaults.settings, rawState && rawState.settings ? rawState.settings : {});
  merged.meta.schemaVersion = SCHEMA_VERSION;

  merged.todos = Array.isArray(rawState && rawState.todos)
    ? rawState.todos.map(normalizeTodo).filter((t) => !!t.text)
    : defaults.todos;

  merged.habits = Array.isArray(rawState && rawState.habits)
    ? rawState.habits.map(normalizeHabit).filter((h) => !!h.name)
    : defaults.habits;

  merged.links = Array.isArray(rawState && rawState.links)
    ? rawState.links.map((l) => ({
        id: l.id || createId(),
        name: String(l.name || "").trim(),
        url: String(l.url || "").trim()
      })).filter((l) => l.name && l.url)
    : defaults.links;

  merged.goals = Array.isArray(rawState && rawState.goals)
    ? rawState.goals.map(normalizeGoal).filter((g) => !!g.name)
    : [];

  merged.blockers = Array.isArray(rawState && rawState.blockers)
    ? rawState.blockers.map((b) => String(b).trim()).filter(Boolean)
    : defaults.blockers;

  merged.focus = Object.assign({}, defaults.focus, rawState && rawState.focus ? rawState.focus : {});
  merged.history = Object.assign({}, defaults.history, rawState && rawState.history ? rawState.history : {});
  merged.history.daily = Object.assign({}, defaults.history.daily, merged.history.daily || {});

  merged.notes = String(rawState && rawState.notes ? rawState.notes : "");
  merged.reviewReflection = String(rawState && rawState.reviewReflection ? rawState.reviewReflection : "");
  merged.xp = Number(rawState && rawState.xp ? rawState.xp : defaults.xp);
  merged.level = Math.max(1, Math.floor(merged.xp / 100) + 1);

  if (!merged.meta.lastOpened) merged.meta.lastOpened = todayKey();
  if (!merged.meta.xpLedger) merged.meta.xpLedger = {};
  if (!merged.meta.actionCounts) merged.meta.actionCounts = {};

  return merged;
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return getDefaultState();

  try {
    const parsed = JSON.parse(saved);
    return migrateState(parsed);
  } catch (e) {
    console.log("state parse error", e);
    return getDefaultState();
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function ensureDayHistory(key) {
  if (!state.history.daily[key]) {
    state.history.daily[key] = {
      todosAdded: 0,
      todosCompleted: 0,
      habitsCompleted: 0,
      focusSessions: 0,
      xpEarned: 0
    };
  }
  return state.history.daily[key];
}

function logDayMetric(metric, amount) {
  const bucket = ensureDayHistory(todayKey());
  bucket[metric] = Number(bucket[metric] || 0) + Number(amount || 0);
}

function moveItemById(items, fromId, toId) {
  const fromIndex = items.findIndex((i) => i.id === fromId);
  const toIndex = items.findIndex((i) => i.id === toId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return false;

  const copy = items.slice();
  const moved = copy.splice(fromIndex, 1)[0];
  copy.splice(toIndex, 0, moved);

  items.length = 0;
  copy.forEach((item) => items.push(item));
  return true;
}

function progressGoalByLinkedQuest(goal, todo) {
  if (goal.completed) return;
  if (!goal.linkedTodoIds.includes(todo.id)) return;
  if (goal.autoLinkedCompletedTodoIds.includes(todo.id)) return;

  goal.autoLinkedCompletedTodoIds.push(todo.id);
  goal.progress += 1;

  if (goal.progress >= goal.milestone) {
    goal.completed = true;
    if (!goal.xpGranted) {
      awardXP("goal_complete", 20 + goal.milestone * 4, "goal_complete:" + goal.id, "Linked goal milestone complete");
      goal.xpGranted = true;
    }
  }
}

function applyLinkedGoalsFromTodo(todo) {
  state.goals.forEach((goal) => progressGoalByLinkedQuest(goal, todo));
}

function showToast(text) {
  let box = document.getElementById("xp-toast");
  if (!box) {
    box = document.createElement("div");
    box.id = "xp-toast";
    box.style.position = "fixed";
    box.style.right = "18px";
    box.style.bottom = "18px";
    box.style.background = "rgba(15,23,42,0.92)";
    box.style.color = "#e5e7eb";
    box.style.padding = "8px 12px";
    box.style.borderRadius = "999px";
    box.style.fontSize = "12px";
    box.style.boxShadow = "0 14px 35px rgba(0,0,0,0.5)";
    box.style.zIndex = "120";
    box.style.opacity = "0";
    box.style.transition = "opacity 0.2s ease-out, transform 0.2s ease-out";
    document.body.appendChild(box);
  }
  box.textContent = text;
  box.style.opacity = "1";
  box.style.transform = "translateY(0)";
  setTimeout(() => {
    box.style.opacity = "0";
    box.style.transform = "translateY(6px)";
  }, 1400);
}

function awardXP(action, basePoints, uniqueKey, reasonText) {
  const day = todayKey();
  const dailyCaps = {
    todo_add: 20,
    todo_complete: 60,
    habit_complete: 35,
    goal_complete: 50,
    focus_session: 70
  };

  if (!state.meta.xpLedger[day]) state.meta.xpLedger[day] = {};
  if (!state.meta.actionCounts[day]) state.meta.actionCounts[day] = {};

  const ledger = state.meta.xpLedger[day];
  const counts = state.meta.actionCounts[day];

  if (uniqueKey && ledger[uniqueKey]) {
    return 0;
  }

  const currentCount = Number(counts[action] || 0);
  const diminishingFactor = Math.max(0.35, 1 - currentCount * 0.08);
  let points = Math.round(basePoints * diminishingFactor);
  if (points < 1) points = 1;

  const actionEarned = Object.keys(ledger)
    .filter((k) => k.startsWith(action + ":"))
    .map((k) => Number(ledger[k] || 0))
    .reduce((acc, n) => acc + n, 0);

  const cap = dailyCaps[action] || 999;
  if (actionEarned >= cap) return 0;

  if (actionEarned + points > cap) {
    points = cap - actionEarned;
  }
  if (points <= 0) return 0;

  const oldLevel = state.level;
  state.xp += points;
  if (state.xp < 0) state.xp = 0;
  state.level = Math.floor(state.xp / 100) + 1;

  counts[action] = currentCount + 1;
  if (uniqueKey) {
    ledger[uniqueKey] = points;
  } else {
    ledger[action + ":" + Date.now()] = points;
  }

  logDayMetric("xpEarned", points);
  updateHeader();

  if (reasonText) {
    showToast("+" + points + " XP - " + reasonText);
  }

  if (state.level > oldLevel) {
    showLevelOverlay(state.level);
  }

  return points;
}

function updateHeader() {
  const levelLabel = document.getElementById("level-label");
  const xpText = document.getElementById("xp-text");
  const xpFill = document.getElementById("xp-fill");

  if (levelLabel) levelLabel.textContent = "Level " + state.level;
  if (xpText) xpText.textContent = state.xp + " / " + (state.level * 100) + " XP";

  const percent = state.xp % 100;
  if (xpFill) xpFill.style.width = percent + "%";
}

function showLevelOverlay(levelNumber) {
  const overlay = document.getElementById("level-overlay");
  const levelText = document.getElementById("overlay-level");
  const subText = document.getElementById("overlay-sub");
  const particlesContainer = document.getElementById("level-particles");

  if (!overlay) return;

  if (levelText) levelText.textContent = "Level " + levelNumber;
  if (subText) subText.textContent = levelNumber >= 10 ? "Elite focus mode unlocked." : "Strong momentum.";

  particlesContainer.innerHTML = "";
  for (let i = 0; i < 50; i++) {
    const piece = document.createElement("div");
    piece.className = "level-confetti";
    const size = 6 + Math.random() * 6;
    piece.style.width = size + "px";
    piece.style.height = size * 1.2 + "px";
    piece.style.left = Math.random() * 100 + "%";
    piece.style.top = Math.random() * -30 + "%";
    piece.style.background = Math.random() > 0.5 ? "#22c55e" : "#93c5fd";
    piece.style.animationDelay = (Math.random() * 0.5).toFixed(2) + "s";
    particlesContainer.appendChild(piece);
  }

  overlay.classList.add("visible");
  setTimeout(() => {
    overlay.classList.remove("visible");
    particlesContainer.innerHTML = "";
  }, 2000);
}

function isHabitDueOnDate(habit, key) {
  const d = parseDateKey(key);
  const dayName = DAY_KEYS[d.getDay()];

  if (habit.frequency === "daily") return true;
  if (habit.frequency === "mwf") return ["mon", "wed", "fri"].includes(dayName);
  if (habit.frequency === "weekdays") return ["mon", "tue", "wed", "thu", "fri"].includes(dayName);
  if (habit.frequency === "custom") return (habit.customDays || []).includes(dayName);
  return true;
}

function applyStreakMaintenance() {
  const currentDay = todayKey();
  const prevOpened = state.meta.lastOpened || currentDay;

  if (prevOpened === currentDay) return;

  state.habits.forEach((habit) => {
    const gap = daysDiff(prevOpened, currentDay);
    if (gap <= 0) return;

    for (let i = 1; i <= gap; i++) {
      const day = new Date(parseDateKey(prevOpened));
      day.setDate(day.getDate() + i);
      const dayKey = dateKeyFromDate(day);
      if (dayKey === currentDay) continue;

      if (!isHabitDueOnDate(habit, dayKey)) continue;
      if (isSameDay(habit.lastDone, dayKey)) continue;

      const wk = weekKeyFromDate(day);
      if (habit.graceWeek !== wk) {
        habit.graceWeek = wk;
        continue;
      }

      if (state.settings.autoFreeze && habit.freezes > 0) {
        habit.freezes -= 1;
        continue;
      }

      habit.streak = 0;
    }
  });

  state.meta.lastOpened = currentDay;
}

function relativeDueText(todo) {
  if (!todo.dueDate) return "No deadline";
  const diff = daysDiff(todayKey(), todo.dueDate);
  if (diff < 0) return "Overdue " + Math.abs(diff) + "d";
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  return "Due in " + diff + "d";
}

function dueClass(todo) {
  if (!todo.dueDate) return "due-none";
  const diff = daysDiff(todayKey(), todo.dueDate);
  if (diff < 0) return "due-overdue";
  if (diff === 0) return "due-today";
  if (diff <= 2) return "due-soon";
  return "due-later";
}

function todoPriorityScore(priority) {
  if (priority === "high") return 3;
  if (priority === "medium") return 2;
  return 1;
}

function getTopFocusQueue(limit) {
  return state.todos
    .filter((t) => !t.done)
    .map((todo) => {
      const dueDays = todo.dueDate ? daysDiff(todayKey(), todo.dueDate) : 7;
      const dueUrgency = dueDays < 0 ? 5 : dueDays === 0 ? 4 : dueDays === 1 ? 3 : dueDays <= 3 ? 2 : 1;
      const effortWeight = 6 - Number(todo.effort || 3);
      const age = Math.max(0, daysDiff(todo.createdAt || todayKey(), todayKey()));
      const score = (todoPriorityScore(todo.priority) * 2.2) + (dueUrgency * 1.8) + (effortWeight * 0.8) + Math.min(age * 0.2, 2);
      return { todo: todo, score: score.toFixed(2) };
    })
    .sort((a, b) => Number(b.score) - Number(a.score))
    .slice(0, limit);
}

function renderFocusQueue() {
  const list = document.getElementById("focus-queue-list");
  if (!list) return;

  list.innerHTML = "";
  const queue = getTopFocusQueue(3);

  if (!queue.length) {
    const li = document.createElement("li");
    li.className = "focus-queue-item muted";
    li.textContent = "No active quests to prioritize.";
    list.appendChild(li);
    return;
  }

  queue.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "focus-queue-item";
    li.innerHTML =
      "<span class=\"queue-rank\">#" + (index + 1) + "</span>" +
      "<span class=\"queue-title\">" + item.todo.text + "</span>" +
      "<span class=\"queue-meta " + dueClass(item.todo) + "\">" + relativeDueText(item.todo) + "</span>";
    list.appendChild(li);
  });
}

function renderTodos() {
  const list = document.getElementById("todo-list");
  const archive = document.getElementById("todo-archive");
  list.innerHTML = "";
  archive.innerHTML = "";

  state.todos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item";
    li.dataset.todoId = todo.id;
    li.draggable = !todo.done;

    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = !!todo.done;

    const titleWrap = document.createElement("div");
    titleWrap.className = "todo-main";

    const title = document.createElement("span");
    title.className = "todo-title";
    title.textContent = todo.text;
    if (todo.done) title.classList.add("done");

    const due = document.createElement("span");
    due.className = "todo-due " + dueClass(todo);
    due.textContent = relativeDueText(todo) + " - Effort " + todo.effort;

    titleWrap.appendChild(title);
    titleWrap.appendChild(due);

    const tag = document.createElement("span");
    tag.className = "todo-priority-tag " + todo.priority;
    tag.textContent = todo.priority;

    const editBtn = document.createElement("button");
    editBtn.className = "todo-remove";
    editBtn.textContent = "Edit";

    const del = document.createElement("button");
    del.className = "todo-remove";
    del.textContent = "X";

    editBtn.addEventListener("click", function () {
      const nextText = prompt("Edit quest", todo.text);
      if (nextText === null) return;
      const cleaned = nextText.trim();
      if (!cleaned) return;
      todo.text = cleaned;
      saveState();
      renderTodos();
      renderFocusQueue();
    });

    chk.addEventListener("change", function () {
      todo.done = chk.checked;
      todo.doneAt = todo.done ? todayKey() : null;

      if (todo.done && !todo.xpGranted) {
        const xp = awardXP("todo_complete", 10, "todo_complete:" + todo.id, "Quest completed");
        todo.xpGranted = xp > 0;
        logDayMetric("todosCompleted", 1);
        applyLinkedGoalsFromTodo(todo);
      }

      saveState();
      renderTodos();
      updateStats();
      updateGoal();
      renderFocusQueue();
      renderGoals();
      renderWeeklyReview();
    });

    del.addEventListener("click", function () {
      state.todos = state.todos.filter((t) => t.id !== todo.id);
      saveState();
      renderTodos();
      updateStats();
      updateGoal();
      renderFocusQueue();
    });

    li.appendChild(chk);
    li.appendChild(titleWrap);
    li.appendChild(tag);
    li.appendChild(editBtn);
    li.appendChild(del);

    li.addEventListener("dragstart", function () {
      dragContext = { type: "todo", id: todo.id };
      li.classList.add("dragging");
    });

    li.addEventListener("dragend", function () {
      li.classList.remove("dragging");
      dragContext = null;
    });

    li.addEventListener("dragover", function (e) {
      if (!dragContext || dragContext.type !== "todo" || todo.done) return;
      e.preventDefault();
      li.classList.add("drop-target");
    });

    li.addEventListener("dragleave", function () {
      li.classList.remove("drop-target");
    });

    li.addEventListener("drop", function (e) {
      if (!dragContext || dragContext.type !== "todo" || todo.done) return;
      e.preventDefault();
      li.classList.remove("drop-target");
      if (moveItemById(state.todos, dragContext.id, todo.id)) {
        saveState();
        renderTodos();
        renderFocusQueue();
      }
    });

    if (todo.done) {
      const arc = document.createElement("li");
      arc.className = "archive-item";
      arc.textContent = todo.text + " (" + (todo.doneAt || "done") + ")";
      archive.appendChild(arc);
    } else {
      list.appendChild(li);
    }
  });

  if (!archive.children.length) {
    const emptyArc = document.createElement("li");
    emptyArc.className = "archive-item muted";
    emptyArc.textContent = "No completed quests yet.";
    archive.appendChild(emptyArc);
  }

  updateStats();
  updateGoal();
}

function setupTodoInput() {
  const input = document.getElementById("todo-input");
  const priority = document.getElementById("todo-priority");
  const dueInput = document.getElementById("todo-due");
  const effort = document.getElementById("todo-effort");

  input.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;

    const text = input.value.trim();
    if (!text) return;

    state.todos.unshift(normalizeTodo({
      id: createId(),
      text: text,
      priority: priority.value || "medium",
      effort: Number(effort.value || 3),
      dueDate: dueInput.value || null,
      createdAt: todayKey(),
      done: false
    }));

    input.value = "";
    dueInput.value = "";
    effort.value = "3";

    logDayMetric("todosAdded", 1);
    awardXP("todo_add", 4, "todo_add:" + state.todos[0].id, "New quest added");

    saveState();
    renderTodos();
    renderFocusQueue();
    renderWeeklyReview();
  });
}

function renderNotes() {
  const area = document.getElementById("notes-area");
  area.value = state.notes || "";

  const reflection = document.getElementById("review-reflection");
  if (reflection) reflection.value = state.reviewReflection || "";
}

function setupNotes() {
  const area = document.getElementById("notes-area");
  const reflection = document.getElementById("review-reflection");

  let timerA = null;
  let timerB = null;

  area.addEventListener("input", function () {
    state.notes = area.value;
    updateStats();
    if (timerA) clearTimeout(timerA);
    timerA = setTimeout(saveState, 200);
  });

  reflection.addEventListener("input", function () {
    state.reviewReflection = reflection.value;
    if (timerB) clearTimeout(timerB);
    timerB = setTimeout(saveState, 200);
  });
}

function habitScheduleText(habit) {
  if (habit.frequency === "daily") return "Daily";
  if (habit.frequency === "mwf") return "Mon/Wed/Fri";
  if (habit.frequency === "weekdays") return "Weekdays";
  if (habit.frequency === "custom") {
    return (habit.customDays || []).join(", ").toUpperCase() || "Custom";
  }
  return "Daily";
}

function renderHabits() {
  const list = document.getElementById("habit-list");
  list.innerHTML = "";

  const today = todayKey();

  state.habits.forEach((habit) => {
    const li = document.createElement("li");
    li.className = "habit-item";
    li.dataset.habitId = habit.id;
    li.draggable = true;

    const left = document.createElement("div");
    left.className = "habit-left";

    const name = document.createElement("span");
    name.textContent = habit.name;

    const meta = document.createElement("span");
    meta.className = "habit-meta";
    const dueToday = isHabitDueOnDate(habit, today);
    meta.textContent = habitScheduleText(habit) + " - " + (dueToday ? "Due today" : "Not due");

    left.appendChild(name);
    left.appendChild(meta);

    const right = document.createElement("div");
    right.className = "habit-right";

    const streak = document.createElement("span");
    streak.className = "habit-streak";
    streak.innerHTML = "<i class=\"fa-solid fa-fire habit-streak-icon\" aria-hidden=\"true\"></i>" + habit.streak;

    const doneBtn = document.createElement("button");
    doneBtn.className = "habit-done-btn";
    doneBtn.textContent = "Done";
    doneBtn.disabled = state.settings.strictDailyStreak && habit.lastDone === today;

    const editBtn = document.createElement("button");
    editBtn.className = "habit-done-btn";
    editBtn.textContent = "Edit";

    const delBtn = document.createElement("button");
    delBtn.className = "habit-done-btn";
    delBtn.textContent = "Del";

    doneBtn.addEventListener("click", function () {
      if (!isHabitDueOnDate(habit, today)) {
        showToast("Not due today for this schedule");
        return;
      }

      if (state.settings.strictDailyStreak && habit.lastDone === today) return;

      habit.streak += 1;
      if (habit.streak > habit.bestStreak) habit.bestStreak = habit.streak;
      habit.lastDone = today;
      if (habit.freezes < 1 && habit.streak > 6) habit.freezes = 1;

      awardXP("habit_complete", 6, "habit_complete:" + habit.id + ":" + today, "Habit streak maintained");
      logDayMetric("habitsCompleted", 1);

      saveState();
      renderHabits();
      updateStats();
      renderWeeklyReview();
    });

    editBtn.addEventListener("click", function () {
      const nextName = prompt("Edit habit name", habit.name);
      if (nextName === null) return;
      const n = nextName.trim();
      if (!n) return;
      habit.name = n;
      saveState();
      renderHabits();
    });

    delBtn.addEventListener("click", function () {
      state.habits = state.habits.filter((h) => h.id !== habit.id);
      saveState();
      renderHabits();
      updateStats();
    });

    right.appendChild(streak);
    right.appendChild(doneBtn);
    right.appendChild(editBtn);
    right.appendChild(delBtn);

    li.appendChild(left);
    li.appendChild(right);

    li.addEventListener("dragstart", function () {
      dragContext = { type: "habit", id: habit.id };
      li.classList.add("dragging");
    });

    li.addEventListener("dragend", function () {
      li.classList.remove("dragging");
      dragContext = null;
    });

    li.addEventListener("dragover", function (e) {
      if (!dragContext || dragContext.type !== "habit") return;
      e.preventDefault();
      li.classList.add("drop-target");
    });

    li.addEventListener("dragleave", function () {
      li.classList.remove("drop-target");
    });

    li.addEventListener("drop", function (e) {
      if (!dragContext || dragContext.type !== "habit") return;
      e.preventDefault();
      li.classList.remove("drop-target");
      if (moveItemById(state.habits, dragContext.id, habit.id)) {
        saveState();
        renderHabits();
      }
    });

    list.appendChild(li);
  });

  updateStats();
}

function parseCustomDays(text) {
  return String(text || "")
    .toLowerCase()
    .split(",")
    .map((d) => d.trim().slice(0, 3))
    .filter((d) => DAY_KEYS.includes(d));
}

function setupHabitInput() {
  const input = document.getElementById("habit-input");
  const frequency = document.getElementById("habit-frequency");
  const customDaysInput = document.getElementById("habit-custom-days");

  function toggleCustom() {
    customDaysInput.style.display = frequency.value === "custom" ? "block" : "none";
  }

  frequency.addEventListener("change", toggleCustom);
  toggleCustom();

  input.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;

    const name = input.value.trim();
    if (!name) return;

    state.habits.push(normalizeHabit({
      id: createId(),
      name: name,
      streak: 0,
      bestStreak: 0,
      lastDone: null,
      frequency: frequency.value || "daily",
      customDays: parseCustomDays(customDaysInput.value),
      freezes: 1,
      graceWeek: null
    }));

    input.value = "";
    if (frequency.value === "custom") customDaysInput.value = "";

    saveState();
    renderHabits();
  });
}

function renderLinks() {
  const list = document.getElementById("link-list");
  list.innerHTML = "";

  state.links.forEach((link) => {
    const wrap = document.createElement("div");
    wrap.className = "link-item";

    const a = document.createElement("a");
    a.className = "link-pill";
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = link.name;

    const editBtn = document.createElement("button");
    editBtn.className = "todo-remove";
    editBtn.textContent = "Edit";

    const delBtn = document.createElement("button");
    delBtn.className = "todo-remove";
    delBtn.textContent = "X";

    editBtn.addEventListener("click", function () {
      const nextName = prompt("Portal name", link.name);
      if (nextName === null) return;
      const nextUrl = prompt("Portal URL", link.url);
      if (nextUrl === null) return;
      const n = nextName.trim();
      let u = nextUrl.trim();
      if (!n || !u) return;
      if (!u.startsWith("http")) u = "https://" + u;
      link.name = n;
      link.url = u;
      saveState();
      renderLinks();
    });

    delBtn.addEventListener("click", function () {
      state.links = state.links.filter((l) => l.id !== link.id);
      saveState();
      renderLinks();
    });

    wrap.appendChild(a);
    wrap.appendChild(editBtn);
    wrap.appendChild(delBtn);
    list.appendChild(wrap);
  });
}

function setupLinks() {
  const nameInput = document.getElementById("link-name");
  const urlInput = document.getElementById("link-url");
  const addBtn = document.getElementById("link-add");

  addBtn.addEventListener("click", function () {
    const name = nameInput.value.trim();
    let url = urlInput.value.trim();
    if (!name || !url) return;
    if (!url.startsWith("http")) url = "https://" + url;

    state.links.push({ id: createId(), name: name, url: url });
    nameInput.value = "";
    urlInput.value = "";
    saveState();
    renderLinks();
  });
}

function renderGoals() {
  const list = document.getElementById("goal-list");
  list.innerHTML = "";

  const allTodos = state.todos.filter((t) => !t.done);

  if (!state.goals.length) {
    const empty = document.createElement("li");
    empty.className = "goal-item muted";
    empty.textContent = "No goals yet. Add your first life area goal.";
    list.appendChild(empty);
    return;
  }

  state.goals.forEach((goal) => {
    const li = document.createElement("li");
    li.className = "goal-item";
    li.dataset.goalId = goal.id;
    li.draggable = true;

    const left = document.createElement("div");
    left.className = "goal-main";
    left.innerHTML = "<strong>" + goal.area + "</strong> - " + goal.name +
      " <span class=\"goal-progress\">(" + goal.progress + "/" + goal.milestone + ")</span>";

    const linkedWrap = document.createElement("div");
    linkedWrap.className = "goal-linked-wrap";

    const linkedLabel = document.createElement("span");
    linkedLabel.className = "goal-linked-label";
    linkedLabel.textContent = "Linked Quests:";

    const linkedList = document.createElement("div");
    linkedList.className = "goal-linked-list";

    if (!goal.linkedTodoIds.length) {
      const empty = document.createElement("span");
      empty.className = "goal-link-chip muted";
      empty.textContent = "None";
      linkedList.appendChild(empty);
    } else {
      goal.linkedTodoIds.forEach((todoId) => {
        const todo = state.todos.find((t) => t.id === todoId);
        const chip = document.createElement("button");
        chip.className = "goal-link-chip";
        chip.textContent = (todo ? todo.text : "Missing Quest") + " x";
        chip.title = "Unlink this quest";
        chip.addEventListener("click", function () {
          goal.linkedTodoIds = goal.linkedTodoIds.filter((id) => id !== todoId);
          goal.autoLinkedCompletedTodoIds = goal.autoLinkedCompletedTodoIds.filter((id) => id !== todoId);
          saveState();
          renderGoals();
        });
        linkedList.appendChild(chip);
      });
    }

    const linkControls = document.createElement("div");
    linkControls.className = "goal-link-controls";

    const questSelect = document.createElement("select");
    questSelect.className = "goal-link-select";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select quest to link";
    questSelect.appendChild(placeholder);

    allTodos.forEach((todo) => {
      if (goal.linkedTodoIds.includes(todo.id)) return;
      const option = document.createElement("option");
      option.value = todo.id;
      option.textContent = todo.text;
      questSelect.appendChild(option);
    });

    const linkBtn = document.createElement("button");
    linkBtn.className = "btn small ghost";
    linkBtn.textContent = "Link Quest";
    linkBtn.addEventListener("click", function () {
      const selectedId = questSelect.value;
      if (!selectedId) return;
      if (!goal.linkedTodoIds.includes(selectedId)) {
        goal.linkedTodoIds.push(selectedId);
      }
      saveState();
      renderGoals();
    });

    linkControls.appendChild(questSelect);
    linkControls.appendChild(linkBtn);
    linkedWrap.appendChild(linkedLabel);
    linkedWrap.appendChild(linkedList);
    linkedWrap.appendChild(linkControls);
    left.appendChild(linkedWrap);

    const right = document.createElement("div");
    right.className = "goal-actions";

    const plusBtn = document.createElement("button");
    plusBtn.className = "btn small ghost";
    plusBtn.textContent = "+1 Milestone";

    const delBtn = document.createElement("button");
    delBtn.className = "btn small ghost";
    delBtn.textContent = "Delete";

    plusBtn.addEventListener("click", function () {
      if (goal.completed) return;
      goal.progress += 1;
      if (goal.progress >= goal.milestone) {
        goal.completed = true;
        if (!goal.xpGranted) {
          awardXP("goal_complete", 20 + goal.milestone * 4, "goal_complete:" + goal.id, "Goal milestone complete");
          goal.xpGranted = true;
        }
      }
      saveState();
      renderGoals();
      updateStats();
    });

    delBtn.addEventListener("click", function () {
      state.goals = state.goals.filter((g) => g.id !== goal.id);
      saveState();
      renderGoals();
    });

    right.appendChild(plusBtn);
    right.appendChild(delBtn);

    li.appendChild(left);
    li.appendChild(right);

    li.addEventListener("dragstart", function () {
      dragContext = { type: "goal", id: goal.id };
      li.classList.add("dragging");
    });

    li.addEventListener("dragend", function () {
      li.classList.remove("dragging");
      dragContext = null;
    });

    li.addEventListener("dragover", function (e) {
      if (!dragContext || dragContext.type !== "goal") return;
      e.preventDefault();
      li.classList.add("drop-target");
    });

    li.addEventListener("dragleave", function () {
      li.classList.remove("drop-target");
    });

    li.addEventListener("drop", function (e) {
      if (!dragContext || dragContext.type !== "goal") return;
      e.preventDefault();
      li.classList.remove("drop-target");
      if (moveItemById(state.goals, dragContext.id, goal.id)) {
        saveState();
        renderGoals();
      }
    });

    list.appendChild(li);
  });
}

function setupGoals() {
  const area = document.getElementById("goal-area");
  const name = document.getElementById("goal-name");
  const milestone = document.getElementById("goal-milestone");
  const addBtn = document.getElementById("goal-add");

  addBtn.addEventListener("click", function () {
    const a = area.value.trim() || "General";
    const n = name.value.trim();
    const m = Math.max(1, Number(milestone.value || 3));
    if (!n) return;

    state.goals.push(normalizeGoal({
      id: createId(),
      area: a,
      name: n,
      milestone: m,
      progress: 0,
      completed: false
    }));

    area.value = "";
    name.value = "";
    milestone.value = "3";

    saveState();
    renderGoals();
  });
}

function formatTimer(secondsLeft) {
  const min = Math.floor(secondsLeft / 60);
  const sec = secondsLeft % 60;
  return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
}

function renderFocusTimer() {
  const timer = document.getElementById("focus-timer");
  if (timer) timer.textContent = formatTimer(state.focus.secondsLeft);
}

function stepFocusTimer() {
  if (!state.focus.isRunning) return;

  state.focus.secondsLeft -= 1;
  if (state.focus.secondsLeft <= 0) {
    state.focus.secondsLeft = 0;
    state.focus.isRunning = false;
    clearInterval(focusIntervalId);
    focusIntervalId = null;

    const multiplier = 1 + Math.min(0.5, (state.blockers.length || 0) * 0.05);
    const base = Math.round(25 * multiplier);
    awardXP("focus_session", base, "focus_session:" + todayKey() + ":" + Date.now(), "Focus session complete");
    logDayMetric("focusSessions", 1);

    showToast("Focus session complete. Great discipline.");
  }

  renderFocusTimer();
  saveState();
}

function renderBlockers() {
  const list = document.getElementById("blocker-list");
  list.innerHTML = "";

  state.blockers.forEach((blocker, idx) => {
    const li = document.createElement("li");
    li.className = "blocker-item";

    const text = document.createElement("span");
    text.textContent = blocker;

    const del = document.createElement("button");
    del.className = "todo-remove";
    del.textContent = "X";

    del.addEventListener("click", function () {
      state.blockers.splice(idx, 1);
      saveState();
      renderBlockers();
    });

    li.appendChild(text);
    li.appendChild(del);
    list.appendChild(li);
  });
}

function setupFocusMode() {
  const startBtn = document.getElementById("focus-start");
  const pauseBtn = document.getElementById("focus-pause");
  const resetBtn = document.getElementById("focus-reset");
  const blockerInput = document.getElementById("blocker-input");

  startBtn.addEventListener("click", function () {
    if (state.focus.isRunning) return;
    state.focus.isRunning = true;
    if (!focusIntervalId) {
      focusIntervalId = setInterval(stepFocusTimer, 1000);
    }
    saveState();
  });

  pauseBtn.addEventListener("click", function () {
    state.focus.isRunning = false;
    if (focusIntervalId) {
      clearInterval(focusIntervalId);
      focusIntervalId = null;
    }
    saveState();
  });

  resetBtn.addEventListener("click", function () {
    state.focus.isRunning = false;
    state.focus.secondsLeft = FOCUS_DEFAULT_SECONDS;
    if (focusIntervalId) {
      clearInterval(focusIntervalId);
      focusIntervalId = null;
    }
    renderFocusTimer();
    saveState();
  });

  blockerInput.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    const text = blockerInput.value.trim();
    if (!text) return;
    state.blockers.push(text);
    blockerInput.value = "";
    saveState();
    renderBlockers();
  });
}

function checkDeadlineReminders() {
  if (!state.settings.notificationsEnabled) return;
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const now = todayKey();
  state.todos.forEach((todo) => {
    if (todo.done || !todo.dueDate) return;

    const diff = daysDiff(now, todo.dueDate);
    if (diff > 1) return;

    const reminderId = now + ":" + todo.id;
    if (todo.reminderSentAt === reminderId) return;

    const title = diff < 0 ? "Overdue Quest" : diff === 0 ? "Quest Due Today" : "Quest Due Tomorrow";
    new Notification(title, {
      body: todo.text + " (" + relativeDueText(todo) + ")"
    });

    todo.reminderSentAt = reminderId;
  });
}

function updateStats() {
  const tasksDone = state.todos.filter((t) => t.done).length;
  const questProgressDone = Math.min(tasksDone, DAILY_QUEST_TARGET);

  const bestStreak = state.habits.length
    ? Math.max.apply(null, state.habits.map((h) => h.streak))
    : 0;

  const notesLines = state.notes
    ? state.notes.split("\n").filter((line) => line.trim()).length
    : 0;

  document.getElementById("stat-tasks").textContent = questProgressDone + "/" + DAILY_QUEST_TARGET;
  document.getElementById("stat-streak").textContent = bestStreak;
  document.getElementById("stat-notes").textContent = notesLines;
}

function updateGoal() {
  const done = state.todos.filter((t) => t.done).length;
  const target = DAILY_QUEST_TARGET;
  let percent = Math.round((done / target) * 100);
  if (percent > 100) percent = 100;
  const displayDone = Math.min(done, target);

  const remaining = Math.max(target - done, 0);
  const subtitle = document.getElementById("daily-quest-subtitle");
  const pill = document.getElementById("daily-quest-pill");

  if (subtitle) {
    subtitle.textContent =
      remaining > 0
        ? "Complete " + remaining + " important task" + (remaining === 1 ? "" : "s") + "."
        : "Daily quest complete. Great work.";
  }

  if (pill) {
    if (remaining > 0) {
      pill.textContent = "Auto - In Progress";
      pill.classList.remove("pill-success");
      pill.classList.add("pill-soft");
    } else {
      pill.textContent = "Auto - Complete";
      pill.classList.remove("pill-soft");
      pill.classList.add("pill-success");
    }
  }

  const goalPercent = document.getElementById("goal-percent");
  const goalFill = document.getElementById("goal-fill");
  const goalCount = document.getElementById("goal-count");

  if (goalPercent) goalPercent.textContent = percent + "%";
  if (goalFill) goalFill.style.width = percent + "%";
  if (goalCount) goalCount.textContent = displayDone + "/" + target;
}

function last7DayKeys() {
  const out = [];
  const now = parseDateKey(todayKey());
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - i);
    out.push(dateKeyFromDate(d));
  }
  return out;
}

function renderWeeklyReview() {
  const completionNode = document.getElementById("review-completion");
  const bestDayNode = document.getElementById("review-best-day");
  const riskDayNode = document.getElementById("review-risk-day");
  const streakNode = document.getElementById("review-active-streaks");

  const keys = last7DayKeys();
  const points = keys.map((k) => {
    const day = state.history.daily[k] || {};
    return {
      key: k,
      added: Number(day.todosAdded || 0),
      completed: Number(day.todosCompleted || 0),
      habits: Number(day.habitsCompleted || 0),
      focus: Number(day.focusSessions || 0)
    };
  });

  const totalAdded = points.reduce((acc, d) => acc + d.added, 0);
  const totalCompleted = points.reduce((acc, d) => acc + d.completed, 0);
  const completionPct = totalAdded > 0 ? Math.round((totalCompleted / totalAdded) * 100) : 0;

  const scored = points.map((d) => ({
    key: d.key,
    score: d.completed + d.habits + d.focus
  }));

  const best = scored.slice().sort((a, b) => b.score - a.score)[0];
  const worst = scored.slice().sort((a, b) => a.score - b.score)[0];

  completionNode.textContent = completionPct + "%";
  bestDayNode.textContent = best && best.score > 0 ? best.key : "-";
  riskDayNode.textContent = worst && worst.score > 0 ? worst.key : "-";
  streakNode.textContent = String(state.habits.filter((h) => h.streak > 0).length);
}

function applyTheme() {
  document.body.classList.remove("theme-light", "theme-dark");
  const t = state.settings.theme || "light";
  document.body.classList.add("theme-" + t);

  const btn = document.getElementById("btn-theme");
  if (btn) btn.textContent = t === "dark" ? "Light Mode" : "Dark Mode";
}

function setupThemeButton() {
  const btn = document.getElementById("btn-theme");
  btn.addEventListener("click", function () {
    state.settings.theme = state.settings.theme === "light" ? "dark" : "light";
    applyTheme();
    saveState();
  });
}

function setupSettingsModal() {
  const modal = document.getElementById("settings-modal");
  const openBtn = document.getElementById("btn-settings");
  const closeBtn = document.getElementById("settings-close");
  const focusCheckbox = document.getElementById("setting-focus-input");
  const compactCheckbox = document.getElementById("setting-compact");
  const strictStreakCheckbox = document.getElementById("setting-strict-streak");
  const notificationCheckbox = document.getElementById("setting-notifications");
  const autoFreezeCheckbox = document.getElementById("setting-auto-freeze");
  const exportBtn = document.getElementById("btn-export");
  const cloudSaveBtn = document.getElementById("btn-cloud-save");
  const cloudRestoreBtn = document.getElementById("btn-cloud-restore");
  const resetBtn = document.getElementById("btn-reset");

  focusCheckbox.checked = !!state.settings.focusOnLoad;
  compactCheckbox.checked = !!state.settings.compact;
  strictStreakCheckbox.checked = !!state.settings.strictDailyStreak;
  notificationCheckbox.checked = !!state.settings.notificationsEnabled;
  autoFreezeCheckbox.checked = !!state.settings.autoFreeze;

  openBtn.addEventListener("click", function () {
    modal.classList.remove("hidden");
  });

  closeBtn.addEventListener("click", function () {
    modal.classList.add("hidden");
  });

  modal.addEventListener("click", function (e) {
    if (e.target === modal) modal.classList.add("hidden");
  });

  focusCheckbox.addEventListener("change", function () {
    state.settings.focusOnLoad = focusCheckbox.checked;
    saveState();
  });

  compactCheckbox.addEventListener("change", function () {
    state.settings.compact = compactCheckbox.checked;
    document.body.classList.toggle("layout-compact", compactCheckbox.checked);
    saveState();
  });

  strictStreakCheckbox.addEventListener("change", function () {
    state.settings.strictDailyStreak = strictStreakCheckbox.checked;
    saveState();
    renderHabits();
  });

  autoFreezeCheckbox.addEventListener("change", function () {
    state.settings.autoFreeze = autoFreezeCheckbox.checked;
    saveState();
  });

  notificationCheckbox.addEventListener("change", async function () {
    if (!("Notification" in window)) {
      showToast("Notifications not supported in this browser");
      notificationCheckbox.checked = false;
      return;
    }

    if (notificationCheckbox.checked && Notification.permission !== "granted") {
      const res = await Notification.requestPermission();
      state.settings.notificationsEnabled = res === "granted";
      notificationCheckbox.checked = state.settings.notificationsEnabled;
      saveState();
      return;
    }

    state.settings.notificationsEnabled = notificationCheckbox.checked;
    saveState();
  });

  exportBtn.addEventListener("click", function () {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-life-dashboard-data-v2.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  cloudSaveBtn.addEventListener("click", function () {
    localStorage.setItem(CLOUD_SNAPSHOT_KEY, JSON.stringify(state));
    showToast("Cloud snapshot saved");
  });

  cloudRestoreBtn.addEventListener("click", function () {
    const snapshot = localStorage.getItem(CLOUD_SNAPSHOT_KEY);
    if (!snapshot) {
      showToast("No cloud snapshot found");
      return;
    }

    try {
      state = migrateState(JSON.parse(snapshot));
      saveState();
      renderAll();
      showToast("Cloud snapshot restored");
    } catch (err) {
      console.log("cloud restore error", err);
      showToast("Restore failed");
    }
  });

  resetBtn.addEventListener("click", function () {
    if (!confirm("Reset everything?")) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });
}

function renderAll() {
  applyTheme();
  updateHeader();
  renderTodos();
  renderNotes();
  renderHabits();
  renderLinks();
  renderGoals();
  renderFocusQueue();
  renderFocusTimer();
  renderBlockers();
  renderWeeklyReview();
  updateGoal();
  checkDeadlineReminders();
}

function bootIntervals() {
  setInterval(function () {
    checkDeadlineReminders();
  }, 60000);
}

document.addEventListener("DOMContentLoaded", function () {
  applyStreakMaintenance();
  state.meta.lastOpened = todayKey();

  if (state.settings.compact) {
    document.body.classList.add("layout-compact");
  }

  setupTodoInput();
  setupNotes();
  setupHabitInput();
  setupLinks();
  setupGoals();
  setupFocusMode();
  setupThemeButton();
  setupSettingsModal();

  renderAll();
  bootIntervals();

  if (state.settings.focusOnLoad) {
    const todoInput = document.getElementById("todo-input");
    if (todoInput) todoInput.focus();
  }

  saveState();
});





