# My Daily Life Dashboard

My Daily Life Dashboard is a game‑style life dashboard I built for students (and self) who want to manage tasks, habits, focus time and goals in one place.

The goal was to make something that doesn’t feel like a boring todo app. The dashboard works more like a small control panel where your daily actions give XP, levels, streaks and visible progress.

---

## Why This Project Exists

Most of us know what we are supposed to do, but we still don’t follow it every day. I wanted a simple tool that makes daily discipline feel a bit more fun and rewarding instead of stressful.

This dashboard tries to help with that by combining:

- Quest‑style task tracking  
- Habit streak system  
- Focus timer  
- Weekly review view  
- Goal hierarchy with milestone progress  
- XP + level system for motivation  

All data is saved in the browser using `localStorage`, so everything stays on the device and there is no backend required.

---

## Main Highlights

- Single‑page dashboard with multiple productivity widgets  
- Gamified XP and leveling with level‑up animation  
- Daily Quest target (3 important completed tasks per day)  
- Smart “Today Focus Queue” that ranks the top 3 tasks  
- Habit schedules: daily, weekdays, Mon/Wed/Fri, or custom days  
- Streak freeze logic to protect streaks on missed days  
- Goal hierarchy with linkable quests and milestone XP  
- Pomodoro‑style focus mode (25‑minute timer)  
- Distraction blocker list for focus sessions  
- Weekly review summary for the last 7 days  
- Notes + reflection journaling area  
- Quick links panel (“Warp Portals”) for important sites  
- Compact layout toggle  
- JSON export option for backup  
- Local “cloud snapshot” placeholder for save/restore  
- Drag‑and‑drop sorting for quests, habits and goals  
- Schema‑style versioning so old saved data doesn’t break the app  

---

## What You Can Do Inside

### 1) Quest Log (Todo System)

- Add a task by typing and pressing Enter  
- Set priority: Low / Med / High  
- Set due date  
- Set effort level (1–5)  
- Mark complete with a checkbox  
- Edit or delete tasks  
- Completed tasks move into an archive area  
- Drag and reorder active tasks  

Special behavior:

- Completing quests gives XP  
- Due labels show urgency: overdue, today, soon, later  
- Completing linked quests can update goal progress automatically  

---

### 2) Daily Quest Progress Card

- Fixed target of 3 important completed tasks per day  
- Shows a percentage bar and count (for example: `2 / 3`)  
- Status pill switches between `In Progress` and `Complete`  

---

### 3) Player Stats

Live stats section:

- Quest Progress (how many of the 3 daily tasks are done)  
- Habit Streak (best current streak)  
- Lore Notes (count of non‑empty note lines)  

---

### 4) Journal (Quick Notes)

- Free writing space for ideas, plans or study notes  
- Auto‑saves while typing  
- Separate box for weekly reflection notes  

---

### 5) Habits & Streaks

- Add your own custom habits  
- Choose schedule:
  - Daily  
  - Mon/Wed/Fri  
  - Weekdays  
  - Custom pattern like `mon,tue,sat`  
- Mark habit as Done  
- See current streak and best streak  
- Edit or delete habits  
- Drag and reorder habits  

Streak logic:

- Optional strict mode so you can’t mark the same habit multiple times in one day  
- Basic maintenance when a new day starts  
- Simple “freeze” idea to protect streaks on some missed days  

---

### 6) Warp Portals (Quick Links)

- Save useful links (YouTube, docs, tools, classes, etc.)  
- Automatically adds `https://` if you forget it  
- Edit or remove links any time  
- Links open in a new tab  

---

### 7) Today Focus Queue

Automatically picks and ranks the top 3 active quests using:

- Priority  
- Due date urgency  
- Effort value  
- How old the task is  

Helpful when you don’t know what to start with.

---

### 8) Weekly Review

Shows a simple 7‑day summary:

- Completion percentage (completed vs added tasks)  
- Best Day (highest activity score)  
- Risk Day (lowest activity score)  
- Number of active streaks  

Also includes a reflection text box for:

- What worked this week  
- What to improve next week  

---

### 9) Goal Hierarchy

- Add goals under different life areas (Study, Health, Skills, etc.)  
- Set how many milestones a goal has  
- Track progress manually (`+1 Milestone`)  
- Link active quests to a goal  
- Linked quest completion can increase goal progress  
- Goal completion gives a one‑time XP reward  
- Remove linked quests quickly  
- Delete goals and reorder them with drag‑and‑drop  

---

### 10) Focus Mode

- 25‑minute default focus timer (`25:00`)  
- Start / Pause / Reset controls  
- Optional blockers list (things to avoid during a session)  
- On session finish, XP bonus is given  

---

### 11) Settings Modal

General settings:

- Focus the quest input automatically on load  
- Compact layout toggle  
- Strict daily streak mode  
- Deadline notifications switch  
- Simple auto‑freeze option for streaks  

Data settings:

- Export all data as JSON  
- Save snapshot (local placeholder for “cloud” save)  
- Restore snapshot  
- Full reset of the dashboard  

---

## XP and Level System (Game Layer)

XP is earned from actions like:

- Adding quests  
- Completing quests  
- Completing habits  
- Completing goals  
- Finishing focus sessions  

Levels are derived from total XP. When a new level is reached, the app shows a level‑up overlay with a short animation and confetti. The idea is to keep daily work slightly more satisfying without turning it into a full game.

---

## Notifications

Deadline reminders can be turned on in Settings.

Behavior:

- Works only if the browser supports the Notification API  
- Asks for permission once when you enable it  
- Sends reminders for overdue, today and tomorrow tasks  
- Attempts to avoid sending duplicate reminders for the same task on the same day  

---

## Data Storage and Safety

- All main data is stored in `localStorage`  
- Main key: `my_life_dashboard_v2`  
- Basic schema version flag so older saved data can be upgraded or reset safely  
- If invalid data is found, the app falls back to default state  
- Export function gives a readable JSON backup  
- A separate key is used for the “snapshot” feature  

---

## Tech Stack

- HTML5  
- CSS3  
- Vanilla JavaScript (no frameworks)  
- Google Fonts (Inter)  

---

## Project Structure

```txt
lifedashboard/
  index.html
  style.css
  app.js
  README.md


 



