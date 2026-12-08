import { CARD_COLORS, CARD_NUMBERS, CARD_SHAPES } from './puzzle.ts';
import type {
  Card,
  CardColor,
  CardNumber,
  CardShape,
  ClientPuzzle,
  DailyProgressState,
  Hand,
  HandChoice,
  LabCheckState,
  LeaderboardEntry,
  PuzzleTarget,
  ScoreBreakdown,
  StoredPuzzle,
  StoredTarget,
  TestedHandEntry,
} from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCardColor = (value: unknown): value is CardColor =>
  typeof value === 'string' &&
  CARD_COLORS.some((color) => color === value);

const isCardShape = (value: unknown): value is CardShape =>
  typeof value === 'string' &&
  CARD_SHAPES.some((shape) => shape === value);

const isCardNumber = (value: unknown): value is CardNumber =>
  typeof value === 'number' &&
  CARD_NUMBERS.some((num) => num === value);

export const parseCard = (value: unknown): Card | null => {
  if (!isRecord(value)) return null;
  const { color, shape, number } = value;
  if (!isCardColor(color) || !isCardShape(shape) || !isCardNumber(number)) {
    return null;
  }
  return { color, shape, number };
};

export const parseHand = (value: unknown): Hand | null => {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const c0 = parseCard(value[0]);
  const c1 = parseCard(value[1]);
  const c2 = parseCard(value[2]);
  const c3 = parseCard(value[3]);
  if (!c0 || !c1 || !c2 || !c3) return null;
  return [c0, c1, c2, c3];
};

const parseTestedHandEntry = (value: unknown): TestedHandEntry | null => {
  if (!isRecord(value)) return null;
  const { id, hand, passed, checkedAtSeconds } = value;
  const parsedHand = parseHand(hand);
  if (
    typeof id !== 'string' ||
    !parsedHand ||
    typeof passed !== 'boolean' ||
    typeof checkedAtSeconds !== 'number'
  ) {
    return null;
  }
  return {
    id,
    hand: parsedHand,
    passed,
    checkedAtSeconds,
  };
};

const parseScoreBreakdown = (value: unknown): ScoreBreakdown | null => {
  if (!isRecord(value)) return null;
  const {
    attempts,
    hints,
    timeSeconds,
    attemptPenalty,
    hintPenalty,
    timePenalty,
    totalScore,
    efficiencyRankScore,
  } = value;
  if (
    typeof attempts !== 'number' ||
    typeof hints !== 'number' ||
    typeof timeSeconds !== 'number' ||
    typeof attemptPenalty !== 'number' ||
    typeof hintPenalty !== 'number' ||
    typeof timePenalty !== 'number' ||
    typeof totalScore !== 'number' ||
    typeof efficiencyRankScore !== 'number'
  ) {
    return null;
  }
  return {
    attempts,
    hints,
    timeSeconds,
    attemptPenalty,
    hintPenalty,
    timePenalty,
    totalScore,
    efficiencyRankScore,
  };
};

const parseLabCheckState = (value: unknown): LabCheckState | null => {
  if (value === 'neutral' || value === 'pass' || value === 'fail') {
    return value;
  }
  return null;
};

const parseHandChoiceOrNull = (value: unknown): HandChoice | null => {
  if (value === 'PASS' || value === 'FAIL') return value;
  return null;
};

export const parseDailyProgressState = (
  value: unknown
): DailyProgressState | null => {
  if (!isRecord(value)) return null;
  const labHand = parseHand(value.labHand);
  const labCheckState = parseLabCheckState(value.labCheckState);
  if (
    typeof value.puzzleId !== 'string' ||
    typeof value.playerName !== 'string' ||
    !labHand ||
    !labCheckState ||
    typeof value.hints !== 'number' ||
    typeof value.attempts !== 'number' ||
    typeof value.elapsedSeconds !== 'number' ||
    !Array.isArray(value.testedHands) ||
    !isRecord(value.solveSelections) ||
    typeof value.solved !== 'boolean'
  ) {
    return null;
  }

  const testedHands: TestedHandEntry[] = [];
  for (const item of value.testedHands) {
    const parsed = parseTestedHandEntry(item);
    if (parsed) testedHands.push(parsed);
  }

  const solveSelections: Record<string, HandChoice | null> = {};
  for (const [key, val] of Object.entries(value.solveSelections)) {
    solveSelections[key] = parseHandChoiceOrNull(val);
  }

  const lastSolveCorrectCount =
    typeof value.lastSolveCorrectCount === 'number'
      ? value.lastSolveCorrectCount
      : null;

  const hasCompletedFirstSolveWalkthrough =
    typeof value.hasCompletedFirstSolveWalkthrough === 'boolean'
      ? value.hasCompletedFirstSolveWalkthrough
      : false;

  const solvedScore =
    value.solvedScore === null ? null : parseScoreBreakdown(value.solvedScore);

  return {
    puzzleId: value.puzzleId,
    playerName: value.playerName,
    labHand,
    labCheckState,
    hints: value.hints,
    attempts: value.attempts,
    elapsedSeconds: value.elapsedSeconds,
    testedHands,
    solveSelections,
    hasCompletedFirstSolveWalkthrough,
    lastSolveCorrectCount,
    solved: value.solved,
    solvedScore,
  };
};

export const parseLeaderboardEntry = (
  value: unknown
): LeaderboardEntry | null => {
  if (!isRecord(value)) return null;
  const {
    id,
    playerName,
    attempts,
    hints,
    timeSeconds,
    totalScore,
    efficiencyRankScore,
    isCurrentUser,
  } = value;
  if (
    typeof id !== 'string' ||
    typeof playerName !== 'string' ||
    typeof attempts !== 'number' ||
    typeof hints !== 'number' ||
    typeof timeSeconds !== 'number' ||
    typeof totalScore !== 'number' ||
    typeof efficiencyRankScore !== 'number'
  ) {
    return null;
  }

  const entry: LeaderboardEntry = {
    id,
    playerName,
    attempts,
    hints,
    timeSeconds,
    totalScore,
    efficiencyRankScore,
  };

  if (typeof isCurrentUser === 'boolean') {
    entry.isCurrentUser = isCurrentUser;
  }

  return entry;
};

export const parseLeaderboardList = (value: unknown): LeaderboardEntry[] => {
  if (!Array.isArray(value)) return [];
  const list: LeaderboardEntry[] = [];
  for (const item of value) {
    const parsed = parseLeaderboardEntry(item);
    if (parsed) list.push(parsed);
  }
  return list;
};

const parsePuzzleTarget = (value: unknown): PuzzleTarget | null => {
  if (!isRecord(value)) return null;
  const parsedHand = parseHand(value.hand);
  if (typeof value.id !== 'string' || !parsedHand) return null;
  return { id: value.id, hand: parsedHand };
};

const parseStoredTarget = (value: unknown): StoredTarget | null => {
  if (!isRecord(value)) return null;
  const parsedHand = parseHand(value.hand);
  if (typeof value.id !== 'string' || !parsedHand) return null;
  const expected = parseHandChoiceOrNull(value.expected);
  const target: StoredTarget = { id: value.id, hand: parsedHand };
  if (expected !== null) {
    target.expected = expected;
  }
  return target;
};

const parseActiveColors = (value: unknown): CardColor[] | null => {
  if (!Array.isArray(value) || value.length === 0) return null;
  const colors: CardColor[] = [];
  for (const item of value) {
    if (!isCardColor(item)) return null;
    colors.push(item);
  }
  return colors;
};

export const parseClientPuzzle = (value: unknown): ClientPuzzle | null => {
  if (!isRecord(value)) return null;
  const {
    id,
    puzzleNumber,
    title,
    clue,
    activeColors,
    initialLabHand,
    targets,
  } = value;
  const parsedColors = parseActiveColors(activeColors);
  const parsedInitial = parseHand(initialLabHand);
  if (
    typeof id !== 'string' ||
    typeof puzzleNumber !== 'number' ||
    typeof title !== 'string' ||
    typeof clue !== 'string' ||
    !parsedColors ||
    !parsedInitial ||
    !Array.isArray(targets) ||
    targets.length !== 5
  ) {
    return null;
  }

  const t0 = parsePuzzleTarget(targets[0]);
  const t1 = parsePuzzleTarget(targets[1]);
  const t2 = parsePuzzleTarget(targets[2]);
  const t3 = parsePuzzleTarget(targets[3]);
  const t4 = parsePuzzleTarget(targets[4]);
  if (!t0 || !t1 || !t2 || !t3 || !t4) return null;

  return {
    id,
    puzzleNumber,
    title,
    clue,
    activeColors: parsedColors,
    initialLabHand: parsedInitial,
    targets: [t0, t1, t2, t3, t4],
  };
};

export const parseStoredPuzzle = (value: unknown): StoredPuzzle | null => {
  if (!isRecord(value)) return null;
  const {
    id,
    puzzleNumber,
    clue,
    hiddenRuleText,
    ruleKey,
    ruleMachine,
    rule_machine,
    activeColors,
    initialLabHand,
    targets,
    title,
  } = value;

  const resolvedRuleMachine =
    ruleMachine !== undefined ? ruleMachine : rule_machine;
  const hasRuleMachine = isRecord(resolvedRuleMachine);
  const resolvedRuleKey =
    typeof ruleKey === 'string' && ruleKey.trim().length > 0
      ? ruleKey
      : hasRuleMachine
        ? 'rule_machine'
        : null;

  const parsedColors = parseActiveColors(activeColors);
  const parsedInitial = parseHand(initialLabHand);
  if (
    typeof id !== 'string' ||
    typeof puzzleNumber !== 'number' ||
    typeof clue !== 'string' ||
    typeof hiddenRuleText !== 'string' ||
    resolvedRuleKey === null ||
    !parsedColors ||
    !parsedInitial ||
    !Array.isArray(targets) ||
    targets.length !== 5
  ) {
    return null;
  }

  const t0 = parseStoredTarget(targets[0]);
  const t1 = parseStoredTarget(targets[1]);
  const t2 = parseStoredTarget(targets[2]);
  const t3 = parseStoredTarget(targets[3]);
  const t4 = parseStoredTarget(targets[4]);
  if (!t0 || !t1 || !t2 || !t3 || !t4) return null;

  const resolvedTitle =
    typeof title === 'string' && title.trim().length > 0
      ? title
      : `Cryptic Hand #${puzzleNumber}`;

  const puzzle: StoredPuzzle = {
    id,
    puzzleNumber,
    title: resolvedTitle,
    clue,
    hiddenRuleText,
    ruleKey: resolvedRuleKey,
    activeColors: parsedColors,
    initialLabHand: parsedInitial,
    targets: [t0, t1, t2, t3, t4],
  };

  if (hasRuleMachine) {
    puzzle.ruleMachine = resolvedRuleMachine;
  }

  return puzzle;
};

export const parseStoredPuzzleList = (value: unknown): StoredPuzzle[] => {
  const rawArray = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.puzzles)
      ? value.puzzles
      : null;

  if (!rawArray) return [];
  const list: StoredPuzzle[] = [];
  for (const item of rawArray) {
    const parsed = parseStoredPuzzle(item);
    if (parsed) list.push(parsed);
  }
  return list;
};
