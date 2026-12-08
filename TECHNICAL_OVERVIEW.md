# CrypticHand — Technical Overview & Architecture

## 1. High-Level Summary

**CrypticHand** is a daily cryptic-deduction card game built on **Reddit Devvit Web** (`@devvit/web` `0.15.6`). Each day, players receive a cryptic riddle and a **Deduction Lab** where they can build and test arbitrary 4-card hands (each card having a `color`, `shape`, and `number` 1–5) to deduce the hidden rule, then classify 5 target hands as `PASS` or `FAIL`.

The application is designed to run **serverlessly across multiple subreddits at \$0 hosting cost**, keeping every installed subreddit synchronized to the same global puzzle day while isolating player progress, leaderboards, and comments per subreddit post.

---

## 2. Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Platform** | Reddit Devvit Web (`@devvit/web`, `@devvit/start`, `devvit` `0.15.6`) |
| **Runtime** | Node.js `>=24.0.0`, TypeScript `6.0.3` |
| **Server Framework** | Hono (`hono` `4.13.17`, `@hono/node-server` `2.1.6`) |
| **Client UI** | React `19.3.1`, Tailwind CSS `4.3.5`, Vite `8.3.7` |
| **Storage** | Devvit Redis (per-subreddit installation) |
| **External Content** | Private GitHub repository via GitHub REST API (`api.github.com`) |
| **Testing & Quality** | `tsc --build`, ESLint (`eslint 'src/**/*.{ts,tsx}'`), `node --test` |

---

## 3. Repository & Module Layout

```text
cryptichand/
├── devvit.json                     # App manifest, permissions, settings, cron, menu, triggers
├── package.json                    # Scripts (build, deploy, launch, lint, test:types, test:unit)
└── src/
    ├── shared/                     # Isomorphic types, validation, scoring, rules, leaderboard sorting
    │   ├── types.ts                # Core domain types (Card, Hand, StoredPuzzle, DailyProgressState, etc.)
    │   ├── api.ts                  # Typed API request/response contracts
    │   ├── rules.ts                # Hybrid rule engine (named TS evaluators + declarative ruleMachine)
    │   ├── puzzle.ts               # Card cycling helpers, hand serialization, initial progress factory
    │   ├── scoring.ts              # Smooth 1000-point score & efficiency calculation + MM:SS formatting
    │   ├── leaderboard.ts          # 3-tab leaderboard sorting comparators
    │   └── validation.ts           # Runtime schema parsers for puzzles, progress, and leaderboards
    ├── server/                     # Hono server bundled to dist/server/index.cjs
    │   ├── index.ts                # Route mounting (/api, /internal/menu, /internal/triggers, /internal/cron)
    │   ├── core/
    │   │   ├── post.ts             # submitCustomPost wrapper attaching postData & saving puzzle to Redis
    │   │   └── puzzleStore.ts      # GitHub puzzle fetcher, global day calculator, Redis puzzle cache
    │   ├── routes/
    │   │   ├── api.ts              # Public game API (/api/game/*)
    │   │   ├── cron.ts             # Daily midnight UTC post job (/internal/cron/daily-post)
    │   │   ├── triggers.ts         # App install hook (/internal/triggers/on-app-install)
    │   │   └── menu.ts             # Moderator subreddit menu action (/internal/menu/post-create)
    │   └── cipherfive.test.ts      # Unit test suite (rules, ruleMachine, scoring, validation, sorting)
    └── client/                     # Dual-entrypoint Vite React app (dist/client/)
        ├── splash.html / splash.tsx# Inline feed card (mystery 3-card fan + Play CTA)
        ├── game.html / game.tsx    # Expanded game view shell
        ├── index.css               # Paper-grid canvas, tactile borders/shadows, animations
        ├── hooks/useCipherGame.ts  # State management, hydration, 1s/10s timer sync, API & clipboard
        ├── utils/                  # Card palette styles and toast helper
        └── components/             # TopHud, PlayingCard, CardShapeIcon, DeductionLabScreen,
                                    # SolvePuzzleScreen, VictoryScreen, LeaderboardScreen, HowToPlayModal
```

---

## 4. Key Architectural Decisions

### 4.1 Zero-Cost Multi-Subreddit Puzzle Distribution (Private GitHub + Global UTC Epoch)
- **Why GitHub instead of a custom backend:** Running a dedicated puzzle server costs money and introduces single-point-of-failure maintenance. Storing `puzzle.json` in a **private GitHub repository** (`sameersharmadev/cryptic_hand_puzzles`) keeps upcoming rules hidden from players while costing \$0.
- **Authentication:** `devvit.json` declares a secret global setting (`settings.global.githubToken`) and restricts outbound HTTP strictly to `api.github.com` (`permissions.http.domains`).
- **Global Day Synchronization (`LAUNCH_DATE_UTC`):** In Devvit, Redis is isolated **per subreddit installation**. Using an incrementing Redis counter would cause newer subreddits to start at Day 1 while older subreddits are on Day 20. Instead, `getGlobalPuzzleNumber()` in [puzzleStore.ts](file:///home/crimson/Documents/new%20folder%202/cryptichand/src/server/core/puzzleStore.ts) computes:
  $$\text{dayNumber} = \max\left(1,\; \left\lfloor \frac{\text{today}_{\text{UTC}} - \text{LAUNCH\_DATE\_UTC}}{86{,}400{,}000} \right\rfloor + 1\right)$$
  with `LAUNCH_DATE_UTC = '2026-12-08'`. Every subreddit—whether installed on Day 1 or Day 50—immediately posts and plays the exact same daily puzzle.
- **Caching & Resilience:** `createPost()` fetches `puzzle.json` from GitHub, caches the catalog in `cryptichand:remote_catalog`, and saves the resolved puzzle for that specific post under `cryptichand:post:${postId}:puzzle`.

### 4.2 Hybrid Rule Engine (`ruleKey` + Declarative `rule_machine`)
- **Why rules cannot be fetched as `.ts`/`.js` code from GitHub:** Devvit's serverless runtime does not compile TypeScript at runtime, and dynamic code execution (`eval` / `new Function`) is blocked by sandbox security and app review rules.
- **Hybrid Design in [rules.ts](file:///home/crimson/Documents/new%20folder%202/cryptichand/src/shared/rules.ts):**
  1. **Named Evaluators (`RULE_EVALUATORS`):** Fast, strongly-typed TypeScript functions keyed by `ruleKey` (supporting all existing puzzles and the current 10-puzzle catalog).
  2. **Declarative JSON Interpreter (`evaluateRuleMachine`):** Puzzles in `puzzle.json` can include an optional `rule_machine` (or `ruleMachine`) JSON AST, making `ruleKey` optional. A depth-bounded (`MAX_RULE_DEPTH = 32`) pure-data evaluator interprets boolean combinators (`and`, `or`, `not`, `iff`, `implies`), quantifiers (`all_cards`, `any_card`, `count_cards`, `all_adjacent`, `all_pairs`), card/var field access (`number`, `color`, `shape`, `corners`, `position`), math (`add`, `sub`, `mul`, `div`, `mod`, `abs_diff`, `min`, `max`), aggregates (`sum`, `product`, `min_all`, `max_all`, `distinct_count`), and predicates (`is_prime`, `is_square`, `is_even`, `is_odd`, `in`, `eq`/`neq`/`lt`/`lte`/`gt`/`gte`).
  - **Benefit:** Brand-new puzzle mechanics can be shipped purely by editing `puzzle.json` on GitHub with **zero app redeploys**.

### 4.3 Server-Authoritative Verification & Anti-Spoofing
- **Secret Isolation:** `toClientPuzzle()` strips `hiddenRuleText`, `ruleKey`, `ruleMachine`, and target `expected` values before sending puzzle data to the browser. Only after a verified solve is `hiddenRuleText` returned.
- **Server-Side Rule Evaluation:**
  - `POST /api/game/check-hand` evaluates arbitrary 4-card Lab hands on the server.
  - `POST /api/game/submit` grades all 5 target classifications on the server. When all 5 match (`solved === true`), the server records a tamper-proof flag in Redis (`cryptichand:v5:${postId}:${puzzleId}:verified_solve:${username}`).
- **Score & State Integrity (`POST /api/game/state`):**
  - The server ignores any client-supplied `puzzleId` and binds state to the server's `puzzle.id` for `postId`.
  - A client cannot mark itself `solved: true` unless `verified_solve` exists in Redis.
  - Upon a verified solve, the server recomputes `calculateScore(attempts, hints, elapsedSeconds)` rather than trusting client-calculated `totalScore` or `efficiencyRankScore`.
- **Logged-Out Visitor Isolation:** When `reddit.getCurrentUsername()` is unavailable, the server does not read/write a shared `'anonymous'` Redis bucket—preventing cross-user progress, guide, comment, and leaderboard collisions.

### 4.4 Concurrency-Safe Per-Post Leaderboard
- **Redis Hash Storage:** Leaderboard entries are stored in `cryptichand:v5:${postId}:${puzzleId}:leaderboard_hash` using `redis.hSet` (keyed by `username`) and `redis.hGetAll`. Updating one player's score never overwrites another player's concurrent submission.
- **3-Tab Ranking ([leaderboard.ts](file:///home/crimson/Documents/new%20folder%202/cryptichand/src/shared/leaderboard.ts)):**
  - **Efficiency:** `efficiencyRankScore` → `timeSeconds` → `totalScore`
  - **Time:** `timeSeconds` → `totalScore` → `efficiencyRankScore`
  - **Overall:** `totalScore` (descending, higher is better) → `efficiencyRankScore` → `timeSeconds`

### 4.5 Scoring System ([scoring.ts](file:///home/crimson/Documents/new%20folder%202/cryptichand/src/shared/scoring.ts))
Overall points use a smooth **1,000-point scale (higher is better)**, rounded up (`Math.ceil`), so perfect solves earn `1000` and harder solves remain cleanly separated without clamping to `0`:
- **Attempt Penalty:** $(\max(1, \text{attempts}) - 1) \times 150$
- **Hint Penalty:** $\text{hints} \times 50$
- **Exact Time Penalty:** $10 \times \sqrt{\text{timeSeconds}}$ (`timePenalty` is `Math.round(...)`)
- **Raw Penalty:** $\text{attemptPenalty} + \text{hintPenalty} + 10\sqrt{\text{timeSeconds}}$
- **Total Score:** $\max\!\left(1,\; \min\!\left(1000,\; \left\lceil 1000 \times \frac{800}{800 + \text{rawPenalty}} \right\rceil\right)\right)$
- **Efficiency Rank Score (lower is better):** $2 \times \max(1, \text{attempts}) + \text{hints}$

---

## 5. Automation & Post Lifecycle

| Trigger / Route | When It Runs | Behavior |
| :--- | :--- | :--- |
| `onAppInstall` (`/internal/triggers/on-app-install`) | Subreddit installs the app | Calls `createPost()` for today's global puzzle and sets `cryptichand:cron:posted:${todayUtc}` |
| `daily-puzzle-post` (`/internal/cron/daily-post`) | Daily at `00:00 UTC` (`0 0 * * *`) | Checks `cryptichand:cron:posted:${todayUtc}` to avoid duplicates; otherwise creates today's post |
| Mod Menu (`Create a new post` → `/internal/menu/post-create`) | Moderator triggers manually | Creates a post for today's global puzzle and navigates to its Reddit comments URL |

---

## 6. Client Architecture & UX Design

- **Dual-Entrypoint Devvit Flow:**
  - **Inline Splash (`splash.tsx`):** Displays the `Cryptic Hand #<day>` badge and a 3-card mystery fan (`?` on the center yellow card) without spoiling the clue, launching expanded mode (`requestExpandedMode(e.nativeEvent, 'game')`).
  - **Expanded Game (`game.tsx`):** Renders a mobile-first tactile paper-cardboard UI (`max-w-[420px]`) gated by `isHydrating` so Day-1 fallback cards never flash and the timer never ticks before server hydration finishes.
- **Deduction Lab (`DeductionLabScreen.tsx`):**
  - Interactive 4-card hand editor cycling color, shape (`circle`, `triangle`, `square`), and number (`1–5`).
  - Duplicate hand checks are caught client-side via `serializeHand()` and replay the cached `PASS`/`FAIL` state with **no extra hint penalty**.
- **Solve Flow (`SolvePuzzleScreen.tsx`):**
  - First-time players step through the 5 target hands one-at-a-time with step dots, then transition into a unified 5-row review & submit view.
- **Timer Persistence (`useCipherGame.ts`):**
  - Pauses while hydrating, during first-time auto-opened How-To-Play guide, and once solved.
  - Writes to `localStorage` every second, syncs to Redis every 10 seconds, and reconciles with `Math.max(serverElapsed, localElapsed)` on reload.
- **One-Time Comment Sharing + Clipboard Fallback (`VictoryScreen.tsx` & `useCipherGame.ts`):**
  - First click on `Share Result` posts the player's score breakdown to the Reddit post via `reddit.submitComment({ runAs: 'USER' })` and sets `cryptichand:v5:${postId}:shared_comment:${username}`.
  - Subsequent clicks switch to `Copy Result` and copy to the clipboard (using `navigator.clipboard.writeText` with a `document.execCommand('copy')` fallback for embedded webviews).
