# CrypticHand

Daily rule-deduction card game built on Reddit Devvit Web (`@devvit/web`).

## Gameplay

1. **Clue & Sample:** Each day provides a riddle and one passing 4-card hand (each card has a `color`, `shape`, and `number` 1–5).
2. **Deduction Lab:** You can build and test custom 4-card hands for instant `PASS`/`FAIL` feedback. Duplicate checks are cached client-side without extra hint penalties.
3. **Final Solve:** Classify 5 target hands (`PASS` or `FAIL`) to reveal the rule and earn a server-verified score based on time taken, hands tested, and attempts.

## Stack

- **Platform:** Reddit Devvit Web (`@devvit/web` `0.15.6`, `@devvit/start`)
- **Client:** React 19, TypeScript, Tailwind CSS 4, Vite
- **Server:** Hono (`@hono/node-server`)
- **Storage:** Devvit Redis (per-subreddit installation)
- **Puzzles:** Private GitHub repository via GitHub REST API (`api.github.com`)

## Architecture

- **UTC Epoch Sync:** Daily puzzles are fetched from a private `puzzle.json` on GitHub and auto-posted via `onAppInstall` and a `0 0 * * *` UTC cron. Puzzle indexing uses a shared UTC launch date so all subreddits stay synced without an external database.
- **Hybrid Rule Engine:** Combines TypeScript rule evaluators with a depth-bounded JSON rule interpreter (`rule_machine`) supporting boolean combinators, quantifiers (`all_cards`, `any_card`, `all_adjacent`, `all_pairs`), aggregates, and math predicates—allowing new rules without app redeploys.
- **Server-Authoritative:** Secret rules and target answers are stripped before client hydration. All Lab probes, final submissions, and score calculations run on the server, backed by Redis hashes (`hSet` / `hGetAll`) for concurrency-safe leaderboards.
