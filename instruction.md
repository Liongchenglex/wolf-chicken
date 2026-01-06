# How to run the Expo Go prototype

Prereqs
- Node 18+ and npm installed.
- Latest Expo Go app (supports SDK 54) on your phone (App Store / Play Store).

Setup (first time)
1) In a terminal at `chicken_wolf/`, install deps:
   ```bash
   npm install
   ```
2) Start Metro with a tunnel so your phone can connect:
   ```bash
   npx expo start --tunnel
   ```
   - If tunnel is blocked, try `npx expo start --lan` while on the same Wi‑Fi as your phone.

Open on your phone
- With Expo Go open, scan the QR code printed in the terminal (or shown in the browser UI that `expo start` opens).
- The app will load automatically; no further config needed.

Controls and rules
- The board is a 3×3 directed graph; nodes are circles labeled A–I, coop outlined in green (node C by default).
- Chicken starts at A (gold circle). Wolf starts at I (red square).
- Tap any adjacent (connected) node to move the chicken along a legal directed edge; non-adjacent taps are ignored.
- After your move, the wolf auto-moves one step along a shortest path toward you, but it is not allowed to enter the coop node.
- Win by landing on the coop. Lose if the wolf lands on your node. Tap Reset to restart.

Level progression
- Levels are defined in `levels.json` and loaded in order; current level index is shown on screen.
- Winning auto-advances to the next level (through 5 levels). Reset restarts the current level at any time.

Wolf speed toggle
- Tap “Toggle Wolf Speed” to cycle the wolf’s deterministic speed: every turn → every other turn → twice per turn. Behavior remains greedy shortest-path in all modes.

Procedural levels
- Run `node generator.js` to produce `generated-levels.json` (50 seeded levels from templates with validation).
- Copy/replace into `levels.json` when you want to play the generated set. See `generator.md` for the generator/validator rules.

Files to edit
- `App.js` — all game logic and UI.
- `package.json` — Expo dependencies and scripts.
