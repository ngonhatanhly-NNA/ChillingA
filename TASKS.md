# ChillingA — Ashes & Bond: Deep Gameplay & Anime Upgrade Roadmap

Transform `src/modules/rpg/` into a rich, tactile **Pokémon-style Top-Down Exploration RPG** with **Anime Shinkai aesthetics**, **Bio-Mech Pet catching & evolution**, and a **slow-burn Post-Apocalyptic Survival BL storyline** starring **Kaelen ("Kael") Vance**.

Strict rules:
- Execute Phases 1–5 sequentially and autonomously.
- Preserve existing Vitest tests and keep `npx vitest run` and `npm run build` green after each phase.
- Use modular files; do NOT dump everything into one component.

---

## Phase 1: Rich Exploration World, Collisions & Interaction Schema
- [x] Expand `src/modules/rpg/data/types.ts` with:
  - `TileType`: `'ground' | 'grass_tall' | 'wall' | 'water' | 'road' | 'door' | 'campfire' | 'vending' | 'chest' | 'npc'`
  - `Direction`: `'up' | 'down' | 'left' | 'right'`
  - `MapObject`: `{ id, x, y, type, label, dialogueId?, itemReward?, flagRequired?, leadsToMap?, spawnX?, spawnY? }`
  - `PartyMember`: player + Kaelen (unlocked by story flag `kael_joined`)
  - `BioMechCreature`: `{ id, speciesId, nickname, level, exp, hp, maxHp, element, skills, isWild? }`
  - `SaveData`: add `bondLevel: number`, `bondEventsSeen: string[]`, `inventory: Record<string, number>`, `capturedPets: BioMechCreature[]`, `activePetIndex: number`, `storyFlags: Record<string, boolean>`.
- [x] Create/upgrade `src/modules/rpg/data/maps/sector01_maps.ts` with **3 seamless connected maps** (tile size `48px`, crisp layout):
  1. `abandoned_bus_stop` (20x14): Starting safe zone, rusty bus shelter, flickering **Vending Machine** (restores HP/AP + gives `med_patch`), **Loot Chest** (contains `capture_core` x3), **Tall Anomaly Grass** patch on the right side (wild encounters: `Volt-Fox`, `Rust-Beetle`), and North path portal -> `ruined_highway`.
  2. `ruined_highway` (22x14): Broken overpass, dense anomaly grass + puddles, **Abandoned Supply Crate** (`ration_pack`), **Kaelen Ambush Trigger** (story event where Kaelen is cornered by two malfunctioning drones -> triggers forced co-op tutorial battle -> sets `kael_joined = true`), and East portal -> `greenhouse_camp`.
  3. `greenhouse_camp` (18x14): Overgrown glasshouse refuge, warm glowing **Campfire** (Save game + Full Heal + triggers **Campfire BL Bond Events**), Kaelen standing nearby for optional chat, Storage Terminal (swap captured Bio-Mech pets), and a blocked **North Gate** ("Mở khóa ở Chương 2 — Tuyến Tàu Điện Số 7").

## Phase 2: Tactile Top-Down Engine (`WorldView.tsx`)
- [x] Upgrade `src/modules/rpg/ui/WorldView.tsx` into a smooth 60fps HTML5 Canvas + React HUD explorer:
  - **Smooth Movement**: Hold `WASD` or `Arrow Keys` to glide smoothly between grid tiles (interpolated position, NOT jerky teleporting), with facing direction and simple walk-bobbing animation.
  - **Mobile/Mouse Fallback**: Optional subtle D-pad + `[E]` button in bottom corners for convenience.
  - **Follower Chain (Pokémon HGSS style)**: The player's **active Bio-Mech Pet** follows 1 tile behind on the exact path history; once `kael_joined` is true, **Kaelen** walks 1 tile behind the pet!
  - **Tall Grass Mechanics**: Walking on `grass_tall` spawns tiny rustling leaf/spark particles and plays a soft rustle step sound; every step has a step-counter cooldown (min 4 steps safe) before triggering a wild encounter with a crisp **screen flash / iris transition** into Battle.
  - **Interaction Prompt**: When facing an interactable object/NPC/chest/campfire/portal, draw a floating glowing `[E]` badge above it. Pressing `E` or `Space` interacts cleanly.
  - **Anime Atmospheric Layers**:
    - Layered warm sunset/twilight radial lighting (Makoto Shinkai palette: deep twilight indigo, amber horizon glow, drifting spore/petal particles).
    - Dynamic warm flickering light pool around the Campfire and Vending Machine.
    - Soft top-edge glass minimap / current zone toast ("Trạm Xe Buýt Cũ", "Đại Lộ Đổ Nát", "Căn Cứ Nhà Kính").

## Phase 3: Pokémon-Style Catching, Inventory & Party Depth
- [x] Upgrade `src/modules/rpg/engine/battleEngine.ts` (pure TS + unit tests):
  - Add **`THROW_CAPTURE_CORE`** action (available only in wild battles when player has `capture_core > 0`):
    - Catch rate scales dynamically with enemy HP% missing and `BROKEN` status (higher chance when HP < 35% or Broken).
    - Returns `{ caught: boolean, shakes: 1 | 2 | 3, message: string }`.
    - On capture: adds the creature to `capturedPets` and ends battle with bonus EXP.
  - Add **`USE_ITEM`** action (`med_patch` restores HP, `volt_cell` restores AP).
  - Add **`KAELEN_SYNERGY`** passive: when `kael_joined` is true, Kaelen provides a visible Bond Buff (`+2%` Crit & `+3%` Shield per `bondLevel`, plus a once-per-battle **Assist Shot** when the enemy is Broken).
- [x] Add unit tests in `src/modules/rpg/engine/battleEngine.test.ts` verifying capture probability math, `USE_ITEM`, and Kaelen's `Assist Shot` on Break.
- [x] Update `src/modules/rpg/ui/BattleScene.tsx`:
  - Distinct **Wild Encounter** vs **Boss/Story** battle intros.
  - Sleek bottom command bar with 4 crisp buttons: **Kỹ Năng (Skills)**, **Thu Phục (Capture Core xN)**, **Túi Đồ (Items)**, **Rút Lui (Run)**.
  - Capture animation: flying glowing core arc -> 3 suspenseful shake pulses -> burst of cyan sparks on success.

## Phase 4: Visual Novel Engine, Anime Portraits & BL Bond Script
- [x] Create `src/modules/rpg/ui/AnimePortrait.tsx`:
  - Dual-mode loader: attempts `/assets/portraits/<character>_<emotion>.png` first; seamlessly falls back to detailed **cel-shaded Anime SVG portraits** (clean dark lineart, layered hair with specular highlights, expressive eyes with catchlights, post-apocalyptic jacket/scarf/bandage details).
  - Characters: `player` (inherits custom hair/eye/outfit colors from Character Creator), `kaelen` (tall dark-haired ex-scout, cool eyes, bandage on shoulder, glowing tactical collar, expressions: `neutral`, `serious`, `injured`, `blush`, `soft_smile`).
- [x] Create/expand `src/modules/rpg/data/story/chapter01_ashes_and_bond.ts` with rich Vietnamese novel-style writing:
  - **Scene 1 (`intro_bus_stop`)**: Awakening in the quiet rain, discovering the glowing Bio-Mech starter pet.
  - **Scene 2 (`kaelen_ambush`)**: Tense first encounter with Kaelen bleeding at the shoulder, sharp banter, forced side-by-side battle.
  - **Scene 3 (`campfire_bond_01`)**: First night at the Greenhouse Campfire — sharing the last warm soup can, Kaelen quietly handing over his spare jacket/bandage, 3 meaningful choices:
    - *Ân cần băng bó lại vết thương cho anh* (`+2 Bond`, unlocks `blush` expression & tender reply).
    - *Trêu nhẹ chuyện anh hay chắn trước mặt mình* (`+1 Bond`, unlocks `soft_smile` & dry witty comeback).
    - *Giữ khoảng cách, chỉ bàn kế hoạch ngày mai* (`+1 Bond`, unlocks `serious` mutual-respect line).
- [x] Upgrade `src/modules/rpg/ui/DialogueOverlay.tsx` into a polished **Visual Novel Box**:
  - Large left/right portraits (inactive speaker gently dimmed and scaled down `0.94`).
  - Typewriter effect (press `Space`/`Click` to skip typing or advance).
  - Floating `+♥ Bond` toast notification whenever `bondLevel` increases.

## Phase 5: Quick Menu (Party, Inventory, Save) & Final Verification
- [x] Add a sleek slide-out `[TAB]` / `[ESC]` **Field Menu** inside `WorldView.tsx` with 3 tabs:
  - **Tổ Đội & Bond**: Shows Custom Player, Kaelen's current `Bond Level` bar + unlocked perks, and captured Bio-Mech Pets (click to swap active follower).
  - **Túi Đồ**: View/use `med_patch`, `volt_cell`, `capture_core`, `ration_pack`.
  - **Hệ Thống**: Manual Save, Mute/Unmute SFX, Return to Title.
- [x] Wire all updated scenes cleanly inside `src/modules/rpg/ui/RpgShell.tsx`.
- [x] Run `npx vitest run` and `npm run build` until 100% pass with zero errors.
