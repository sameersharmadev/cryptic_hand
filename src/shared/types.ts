export type CardColor = 'mint' | 'yellow' | 'blue' | 'coral';

export type CardShape = 'circle' | 'square' | 'triangle';

export type CardNumber = 1 | 2 | 3 | 4 | 5;

export type Card = {
  color: CardColor;
  shape: CardShape;
  number: CardNumber;
};

export type Hand = readonly [Card, Card, Card, Card];

export type HandChoice = 'PASS' | 'FAIL';

export type LabCheckState = 'neutral' | 'pass' | 'fail';

export type ScreenId = 'lab' | 'solve' | 'victory' | 'leaderboard';

export type TestedHandEntry = {
  id: string;
  hand: Hand;
  passed: boolean;
  checkedAtSeconds: number;
};

export type PuzzleTarget = {
  id: string;
  hand: Hand;
};

export type ClientPuzzle = {
  id: string;
  puzzleNumber: number;
  title: string;
  clue: string;
  activeColors: readonly CardColor[];
  initialLabHand: Hand;
  targets: readonly [
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
  ];
};

export type StoredTarget = PuzzleTarget & {
  expected?: HandChoice;
};

export type StoredPuzzle = {
  id: string;
  puzzleNumber: number;
  title: string;
  clue: string;
  hiddenRuleText: string;
  ruleKey: string;
  ruleMachine?: unknown;
  activeColors: readonly CardColor[];
  initialLabHand: Hand;
  targets: readonly [
    StoredTarget,
    StoredTarget,
    StoredTarget,
    StoredTarget,
    StoredTarget,
  ];
};

export type PuzzleDefinition = {
  id: string;
  puzzleNumber: number;
  title: string;
  clue: string;
  hiddenRuleText: string;
  activeColors: readonly CardColor[];
  initialLabHand: Hand;
  targets: readonly [
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
  ];
  evaluateHand: (hand: Hand) => boolean;
};

export type ScoreBreakdown = {
  attempts: number;
  hints: number;
  timeSeconds: number;
  attemptPenalty: number;
  hintPenalty: number;
  timePenalty: number;
  totalScore: number;
  efficiencyRankScore: number;
};

export type LeaderboardEntry = {
  id: string;
  playerName: string;
  attempts: number;
  hints: number;
  timeSeconds: number;
  totalScore: number;
  efficiencyRankScore: number;
  isCurrentUser?: boolean;
};

export type DailyProgressState = {
  puzzleId: string;
  playerName: string;
  labHand: Hand;
  labCheckState: LabCheckState;
  hints: number;
  attempts: number;
  elapsedSeconds: number;
  testedHands: TestedHandEntry[];
  solveSelections: Record<string, HandChoice | null>;
  hasCompletedFirstSolveWalkthrough: boolean;
  lastSolveCorrectCount: number | null;
  solved: boolean;
  solvedScore: ScoreBreakdown | null;
};
