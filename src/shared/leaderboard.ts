import { calculateScore } from './scoring.ts';
import type { LeaderboardEntry } from './types';

type SeedSpec = {
  id: string;
  playerName: string;
  attempts: number;
  hints: number;
  timeSeconds: number;
};

const MOCK_SEED_SPECS: readonly SeedSpec[] = [
  {
    id: 'mock-1',
    playerName: 'u/MintCipher',
    attempts: 1,
    hints: 1,
    timeSeconds: 58,
  },
  {
    id: 'mock-2',
    playerName: 'u/LogicLoop',
    attempts: 1,
    hints: 2,
    timeSeconds: 42,
  },
  {
    id: 'mock-3',
    playerName: 'u/PastelFox',
    attempts: 1,
    hints: 2,
    timeSeconds: 84,
  },
  {
    id: 'mock-4',
    playerName: 'u/CardShark99',
    attempts: 2,
    hints: 1,
    timeSeconds: 36,
  },
  {
    id: 'mock-5',
    playerName: 'u/BookendWiz',
    attempts: 1,
    hints: 3,
    timeSeconds: 71,
  },
  {
    id: 'mock-6',
    playerName: 'u/TriangleClub',
    attempts: 2,
    hints: 2,
    timeSeconds: 109,
  },
  {
    id: 'mock-7',
    playerName: 'u/SpeedyDeck',
    attempts: 3,
    hints: 1,
    timeSeconds: 29,
  },
  {
    id: 'mock-8',
    playerName: 'u/SunnySolv3r',
    attempts: 1,
    hints: 4,
    timeSeconds: 135,
  },
  {
    id: 'mock-9',
    playerName: 'u/PixelOracle',
    attempts: 2,
    hints: 4,
    timeSeconds: 162,
  },
];

export const createMockLeaderboard = (): LeaderboardEntry[] =>
  MOCK_SEED_SPECS.map((spec) => {
    const score = calculateScore(spec.attempts, spec.hints, spec.timeSeconds);
    return {
      id: spec.id,
      playerName: spec.playerName,
      attempts: score.attempts,
      hints: score.hints,
      timeSeconds: score.timeSeconds,
      totalScore: score.totalScore,
      efficiencyRankScore: score.efficiencyRankScore,
    };
  });

export const sortEfficiencyLeaderboard = (
  entries: readonly LeaderboardEntry[]
): LeaderboardEntry[] =>
  [...entries].sort((a, b) => {
    if (a.efficiencyRankScore !== b.efficiencyRankScore) {
      return a.efficiencyRankScore - b.efficiencyRankScore;
    }
    if (a.timeSeconds !== b.timeSeconds) {
      return a.timeSeconds - b.timeSeconds;
    }
    return a.playerName.localeCompare(b.playerName);
  });

export const sortTimedLeaderboard = (
  entries: readonly LeaderboardEntry[]
): LeaderboardEntry[] =>
  [...entries].sort((a, b) => {
    if (a.timeSeconds !== b.timeSeconds) {
      return a.timeSeconds - b.timeSeconds;
    }
    if (a.efficiencyRankScore !== b.efficiencyRankScore) {
      return a.efficiencyRankScore - b.efficiencyRankScore;
    }
    return a.playerName.localeCompare(b.playerName);
  });

export const sortOverallLeaderboard = (
  entries: readonly LeaderboardEntry[]
): LeaderboardEntry[] =>
  [...entries].sort((a, b) => {
    if (a.totalScore !== b.totalScore) {
      return b.totalScore - a.totalScore;
    }
    if (a.efficiencyRankScore !== b.efficiencyRankScore) {
      return a.efficiencyRankScore - b.efficiencyRankScore;
    }
    if (a.timeSeconds !== b.timeSeconds) {
      return a.timeSeconds - b.timeSeconds;
    }
    return a.playerName.localeCompare(b.playerName);
  });

export const calculateBetterThanPercent = (
  entries: readonly LeaderboardEntry[],
  current: Pick<
    LeaderboardEntry,
    'totalScore' | 'efficiencyRankScore' | 'timeSeconds'
  >
): number | null => {
  const others = entries.filter((entry) => !entry.isCurrentUser);
  if (others.length === 0) return null;

  let beaten = 0;
  for (const other of others) {
    if (current.totalScore !== other.totalScore) {
      if (current.totalScore > other.totalScore) beaten += 1;
      continue;
    }
    if (current.efficiencyRankScore !== other.efficiencyRankScore) {
      if (current.efficiencyRankScore < other.efficiencyRankScore) beaten += 1;
      continue;
    }
    if (current.timeSeconds < other.timeSeconds) {
      beaten += 1;
    }
  }

  return Math.round((beaten / others.length) * 100);
};
