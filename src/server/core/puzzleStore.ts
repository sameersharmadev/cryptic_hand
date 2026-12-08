import { redis, settings } from '@devvit/web/server';
import {
  canEvaluateStoredPuzzle,
  evaluateStoredPuzzle,
} from '../../shared/rules';
import type {
  ClientPuzzle,
  Hand,
  HandChoice,
  PuzzleTarget,
  StoredPuzzle,
} from '../../shared/types';
import {
  parseStoredPuzzle,
  parseStoredPuzzleList,
} from '../../shared/validation';

const GITHUB_PUZZLE_API_URL =
  'https://api.github.com/repos/sameersharmadev/cryptic_hand_puzzles/contents/puzzle.json?ref=main';

const LAUNCH_DATE_UTC = '2026-12-08';
const MS_PER_DAY = 86_400_000;
const REMOTE_CATALOG_CACHE_KEY = 'cryptichand:remote_catalog';

export const getUtcDateKey = (date: Date = new Date()): string =>
  date.toISOString().slice(0, 10);

export const getGlobalPuzzleNumber = (date: Date = new Date()): number => {
  const launchMs = Date.parse(`${LAUNCH_DATE_UTC}T00:00:00.000Z`);
  const todayUtcKey = getUtcDateKey(date);
  const todayMs = Date.parse(`${todayUtcKey}T00:00:00.000Z`);
  const diffDays = Math.floor((todayMs - launchMs) / MS_PER_DAY);
  return Math.max(1, diffDays + 1);
};

const getPostPuzzleKey = (postId: string): string =>
  `cryptichand:post:${postId}:puzzle`;

export const fetchRemotePuzzles = async (): Promise<StoredPuzzle[]> => {
  const token = await settings.get<string>('githubToken');
  if (!token || token.trim().length === 0) {
    throw new Error(
      'githubToken secret is not set. Run: npx devvit settings set githubToken'
    );
  }

  const response = await fetch(GITHUB_PUZZLE_API_URL, {
    headers: {
      Accept: 'application/vnd.github.raw+json',
      Authorization: `Bearer ${token.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'cryptichand-devvit-app',
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `GitHub API error HTTP ${response.status}${body ? `: ${body.slice(0, 120)}` : ''}`
    );
  }

  const text = await response.text();
  const parsed = parseStoredPuzzleList(JSON.parse(text));
  if (parsed.length === 0) {
    throw new Error('GitHub puzzle.json returned 0 valid puzzles');
  }

  await redis.set(REMOTE_CATALOG_CACHE_KEY, JSON.stringify(parsed));
  return parsed;
};

export const pickNextDailyPuzzle = async (): Promise<StoredPuzzle> => {
  const catalog = await fetchRemotePuzzles();
  const dayNumber = getGlobalPuzzleNumber();

  const exactMatch = catalog.find(
    (entry) => entry.puzzleNumber === dayNumber
  );
  const selected =
    exactMatch ?? catalog[(dayNumber - 1) % catalog.length] ?? catalog[0]!;

  const isExact = selected.puzzleNumber === dayNumber;
  return {
    ...selected,
    puzzleNumber: dayNumber,
    id: isExact ? selected.id : `${selected.id}-${dayNumber}`,
    title: `Cryptic Hand #${dayNumber}`,
  };
};

export const savePuzzleForPost = async (
  postId: string,
  puzzle: StoredPuzzle
): Promise<void> => {
  await redis.set(getPostPuzzleKey(postId), JSON.stringify(puzzle));
};

export const getPuzzleForPost = async (
  postId: string,
  postData?: Record<string, unknown>
): Promise<StoredPuzzle> => {
  const rawStored = await redis.get(getPostPuzzleKey(postId));
  if (rawStored) {
    try {
      const parsed = parseStoredPuzzle(JSON.parse(rawStored));
      if (parsed) return parsed;
    } catch {
      // Fall through to fetch from GitHub
    }
  }

  const catalog = await fetchRemotePuzzles();
  const postNumber =
    postData && typeof postData.puzzleNumber === 'number'
      ? postData.puzzleNumber
      : null;

  const matched =
    postNumber !== null
      ? (catalog.find((p) => p.puzzleNumber === postNumber) ??
        catalog[(Math.max(1, postNumber) - 1) % catalog.length] ??
        catalog[0]!)
      : catalog[0]!;

  const resolved: StoredPuzzle = {
    ...matched,
    puzzleNumber: postNumber ?? matched.puzzleNumber,
    title:
      postNumber !== null ? `Cryptic Hand #${postNumber}` : matched.title,
  };

  await savePuzzleForPost(postId, resolved);
  return resolved;
};

export const toClientPuzzle = (puzzle: StoredPuzzle): ClientPuzzle => {
  const toTarget = (t: StoredPuzzle['targets'][number]): PuzzleTarget => ({
    id: t.id,
    hand: t.hand,
  });

  return {
    id: puzzle.id,
    puzzleNumber: puzzle.puzzleNumber,
    title: puzzle.title,
    clue: puzzle.clue,
    activeColors: puzzle.activeColors,
    initialLabHand: puzzle.initialLabHand,
    targets: [
      toTarget(puzzle.targets[0]),
      toTarget(puzzle.targets[1]),
      toTarget(puzzle.targets[2]),
      toTarget(puzzle.targets[3]),
      toTarget(puzzle.targets[4]),
    ],
  };
};

export const evaluateStoredPuzzleHand = (
  puzzle: StoredPuzzle,
  hand: Hand
): boolean => evaluateStoredPuzzle(puzzle, hand);

export const countStoredPuzzleCorrectTargets = (
  puzzle: StoredPuzzle,
  selections: Record<string, HandChoice | null>
): number => {
  const useRule = canEvaluateStoredPuzzle(puzzle);
  let correct = 0;

  for (const target of puzzle.targets) {
    const picked = selections[target.id];
    const expectedPass = useRule
      ? evaluateStoredPuzzle(puzzle, target.hand)
      : target.expected === 'PASS';
    const expected: HandChoice = expectedPass ? 'PASS' : 'FAIL';
    if (picked === expected) {
      correct += 1;
    }
  }

  return correct;
};
