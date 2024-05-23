# js-pomodoro-board

Vanilla JS study timer and 3-column task board with localStorage persistence.

## Pomodoro Timer
- Default 25-minute focus, 5-minute short break, and 15-minute long break every 4 focus sessions.
- Supports custom phase durations (1-120 minutes) and linking an active board task.

## 3-Column Task Board
- Columns: `To Do` (`backlog`), `In Progress` (`doing`), and `Done` (`done`).
- Tracks low/medium/high priority, Pomodoro estimates, and completed session count per task.

## Persistence and Backup
- Saves timer preferences and task state under `localStorage` key `pomodoro_board_v1`.
- Exports and imports validated JSON snapshots cleanly.

## Shortcuts and Testing
- `Space`: Start or Pause timer when no input field is focused.
- `R`: Reset the current timer phase.

```bash
node --test tests/board.test.js
```
