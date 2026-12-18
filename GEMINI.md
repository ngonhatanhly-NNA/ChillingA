# ChillingA — Architectural & Design Constitution (Study-First Edition)

## 1. Mission
Transform **ChillingA** into a flagship, visually stunning, deep-focus **Study Workspace** with photorealistic/ambient spatial aesthetics (Dark Glassmorphism, dynamic lighting, smooth physics animations, and optional 3D interactive knowledge visualization).

## 2. Core Principles
- **Study-First Focus**: The Study Hub (`src/modules/study/`) and Pomodoro Focus Engine (`src/app/pomodoro/`) are the primary experiences. Do NOT delete `src/modules/games/`, but isolate it as a secondary collapsible "Break Lounge" route/tab.
- **Zero Regression**: Preserve ALL business logic, state schemas, storage keys, parsers, and AI service contracts in:
  - `src/modules/study/state/`
  - `src/modules/study/parser/`
  - `src/modules/study/ai/`
  - `src/app/pomodoro/pomodoroEngine.ts`
  - `src/shared/storage/localStorage.ts`
- **Local-First**: No mandatory cloud backend or Supabase. All data persists locally.
- **Modular Architecture**: Never dump massive UI into a single file. Keep components focused, typed, and reusable.

## 3. Visual & Motion Design System (High-Craft Aesthetics)
- **Theme**: Obsidian Ambient Glass (NOT flat admin dashboards, NOT plain white forms).
  - Canvas base: `#07090F` with subtle layered radial ambient glows (indigo `#4F46E5/15`, cyan `#06B6D4/10`, warm amber `#F59E0B/8` when Pomodoro is active).
  - Glass panels: `bg-white/[0.04] backdrop-blur-2xl border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.45)]`.
  - Specular highlight: subtle top inner border `border-t-white/[0.14]`.
  - Typography: Clean geometric sans (`Inter` / `Plus Jakarta Sans`) + `JetBrains Mono` for timers, formulas, and code snippets.
- **Motion**: Use `framer-motion` with crisp spring physics (`stiffness: 320, damping: 30`) for layout transitions, panel reveals, and tab switches.
- **3D / Depth Layer**: Use lightweight procedural Canvas/WebGL shaders or `three` / `@react-three/fiber` ONLY for the ambient background / Interactive Study Graph, ensuring 60fps and graceful fallback if WebGL is unavailable.

## 4. Coding & Testing Rules
- TypeScript strict mode; no `any`.
- Every UI milestone MUST keep `npm test` (Vitest) and `npm run build` green.
- Update or add tests whenever component props or DOM test queries change.
- Work autonomously phase by phase following `TASKS.md`. Check off completed tasks only after running tests successfully.
