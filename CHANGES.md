# OxygenLeak — Development Phases & Changes

This document summarizes the complete **OxygenLeak** single-screen 2D HTML5 Canvas space game organized into development phases and the files changed in each phase.

---

## Phase 1 — Core Game Setup (`index.html`, `style.css`, `game.js`)
- Built the single-screen HTML5 Canvas game shell (`960 × 580`) with a dark sci-fi HUD and mission overlay.
- Added the main `requestAnimationFrame` loop, starfield background, zero-G astronaut movement with thruster exhaust puffs, and Web Audio API sound effects (seal chime, bump, low-oxygen beep, sector clear fanfare, mute toggle `M`).

## Phase 2 — Connected Space Station Interior (`game.js`)
- Designed a cohesive single-screen floorplan with **6 connected rooms**: `MEDBAY`, `COMMAND`, `COMMS`, `CARGO BAY`, `REACTOR`, and `ENGINE ROOM`.
- Added corridor floor strips, dashed guide lines, internal bulkheads, wide doorways, and a glowing circular **`START`** airlock spawn pad in the central hub.

## Phase 3 — Environment Art & Leak Gas Particles (`game.js`)
- Upgraded the outer hull and internal bulkheads to **metallic beveled walls** with specular highlights, shadows, and corner rivets.
- Added **industrial pipes** with flange joints, **control panels** with animated LEDs, pulsing **warning lights** near doorways, and recessed **space view windows** showing stars, a nebula glow, and a distant planet.
- Upgraded active hull breaches with layered **animated gas particles** (expanding frost/O2 mist puffs and high-speed venting streaks).

## Phase 4 — Movement, Collisions & Bulkhead Doors (`game.js`)
- Implemented `WASD` and Arrow key movement with zero-G damping and bounce response.
- Added `resolveCircleRect` collision detection for the outer hull, internal bulkheads, **control panels**, and **closed doors**.
- Added sliding bulkhead blast doors (`MEDBAY`, `COMMS`, `COMMAND`, `REACTOR`) that physically block movement when closed.

## Phase 5 — Interactive Controls, Leaks & Prompts (`game.js`)
- Allowed players to interact using **`E` / `SPACE`** or **mouse clicks** on leaks, control panels (`+12% O2` boost with 14s cooldown), doors, and switches.
- Added floating in-world prompts (`[E] / CLICK SEAL`, `[E] / CLICK O2+`, `RECHARGE Xs`, `E / SPACE`) when the astronaut is within range.
- Added **line-of-sight checking** (`segmentIntersectsRect` / `hasLineOfSight`) so repairs cannot start when a leak is out of reach or behind a wall/closed door.

## Phase 6 — Oxygen Meter & Low-O2 Warnings (`index.html`, `style.css`, `game.js`)
- Added a draining oxygen meter on the HUD with percentage readout and color-coded states (`> 50%` blue-green, `31%–50%` amber, `≤ 30%` pulsing red).
- Added a blinking `LOW!` / `CRITICAL!` badge on the HUD plus a pulsing red canvas vignette and flashing warning banner when oxygen drops to `30%` or below.

## Phase 7 — Distinct Leaks, Active/Sealed States & Scanner (`index.html`, `game.js`)
- Assigned every leak candidate a distinct room name and spread leaks across distinct rooms first.
- Tracked each leak's explicit `state` (`"active"` or `"sealed"`). Sealing stops gas particles permanently, plays a chime, awards `+200` score and `+6%` O2, and shows a green checkmark patch.
- Added a proximity **leak scanner** with a HUD `SIGNAL` percentage pill, an expanding sonar pulse ring around the astronaut, and a directional arc pointing toward the nearest active leak.
- Enabled **tap/click-once auto-repair** with a `72px` reach and `0.85s` base welding time.

## Phase 8 — Guided Level 1 & Challenging Level 2 (`game.js`)
- **Level 1 (Guided Starter Stage)**: Starts at `100%` O2 with all doors open, zero drifting debris, and 3 guided leaks (`Command` → `Medbay` → `Reactor`).
- Added live, step-by-step on-screen instructions (`STEP 1` → `STEP 2` → `STEP 3` → remaining leaks) that advance as the player completes each action.
- **Level 2+**: Starts at a strict `85%` O2 limit with faster drain (`1.15% / s + 0.72% / s` per active leak), closed side doors (`Medbay` & `Comms`), randomized distinct-room leaks, and drifting debris hazards.

## Phase 9 — Environment Switches (`game.js`)
- Added 4 central corridor **switches** mapped to the `MEDBAY`, `COMMS`, `COMMAND`, and `REACTOR` doors.
- Each switch displays a dashed conduit line to its target door, a color-coded LED, and a live state label (`OPEN` / `LOCK`).

## Phase 10 — HUD Stats, End Screens & Restart (`index.html`, `game.js`)
- Displayed **`LEVEL`**, **`OXYGEN`**, **`SIGNAL`**, **`LEAKS` sealed (`X / Y`)**, **`TIME` (`M:SS`)**, and **`SCORE`** on the HUD.
- Updated the **Win screen** to show **`Oxygen Remaining`**, **`Time`**, bonus points, total score, and unlock the next level (`PLAY LEVEL X`).
- Updated the **Lose screen** to show **`Level`**, **`Leaks Sealed`**, **`Time`**, and final score.
- Added a **`RESTART`** HUD button and **`R`** keyboard shortcut to reset the astronaut, leaks, switches/doors, control panel cooldowns, oxygen supply, and timer for the **current level**.

## Verification
- Verified `game.js` syntax with `node --check game.js` (exit code `0`).
- Verified all 14 HUD/overlay DOM IDs in `index.html` match `game.js`.
- Created empty git commit `9c11964` (`final`).
