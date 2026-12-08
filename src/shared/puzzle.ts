import { evaluateBookendRule } from './rules.ts';
import type {
  Card,
  CardColor,
  CardNumber,
  CardShape,
  ClientPuzzle,
  DailyProgressState,
  Hand,
  HandChoice,
  PuzzleDefinition,
} from './types.ts';

export { evaluateBookendRule };

export const CARD_COLORS: readonly CardColor[] = [
  'mint',
  'yellow',
  'blue',
  'coral',
];

export const CARD_SHAPES: readonly CardShape[] = [
  'square',
  'circle',
  'triangle',
];

export const CARD_NUMBERS: readonly CardNumber[] = [1, 2, 3, 4, 5];

export const DAILY_PUZZLE: PuzzleDefinition = {
  id: 'cryptichand-daily-1',
  puzzleNumber: 1,
  title: 'Cryptic Hand #1',
  clue: 'Outer bookends wear one crown, inner twins share a coat',
  hiddenRuleText:
    'Card 1 and Card 4 share the same shape; Card 2 and Card 3 share the same color.',
  activeColors: ['mint', 'yellow', 'blue', 'coral'],
  initialLabHand: [
    { color: 'mint', shape: 'square', number: 2 },
    { color: 'yellow', shape: 'circle', number: 2 },
    { color: 'yellow', shape: 'triangle', number: 2 },
    { color: 'blue', shape: 'square', number: 2 },
  ],
  targets: [
    {
      id: 'hand-1',
      hand: [
        { color: 'mint', shape: 'square', number: 1 },
        { color: 'yellow', shape: 'circle', number: 4 },
        { color: 'yellow', shape: 'triangle', number: 2 },
        { color: 'blue', shape: 'square', number: 5 },
      ],
    },
    {
      id: 'hand-2',
      hand: [
        { color: 'coral', shape: 'triangle', number: 3 },
        { color: 'mint', shape: 'circle', number: 2 },
        { color: 'blue', shape: 'circle', number: 5 },
        { color: 'coral', shape: 'square', number: 3 },
      ],
    },
    {
      id: 'hand-3',
      hand: [
        { color: 'blue', shape: 'circle', number: 2 },
        { color: 'coral', shape: 'square', number: 1 },
        { color: 'mint', shape: 'square', number: 4 },
        { color: 'yellow', shape: 'circle', number: 2 },
      ],
    },
    {
      id: 'hand-4',
      hand: [
        { color: 'yellow', shape: 'triangle', number: 1 },
        { color: 'blue', shape: 'square', number: 3 },
        { color: 'blue', shape: 'circle', number: 4 },
        { color: 'coral', shape: 'triangle', number: 5 },
      ],
    },
    {
      id: 'hand-5',
      hand: [
        { color: 'mint', shape: 'circle', number: 4 },
        { color: 'coral', shape: 'triangle', number: 2 },
        { color: 'coral', shape: 'square', number: 5 },
        { color: 'yellow', shape: 'triangle', number: 4 },
      ],
    },
  ],
  evaluateHand: evaluateBookendRule,
};

export const serializeHand = (hand: Hand): string =>
  hand.map((card) => `${card.color}-${card.shape}-${card.number}`).join('|');

export const cycleColor = (
  current: CardColor,
  palette: readonly CardColor[]
): CardColor => {
  const index = palette.indexOf(current);
  const nextIndex = index === -1 ? 0 : (index + 1) % palette.length;
  return palette[nextIndex] ?? palette[0] ?? 'mint';
};

export const cycleShape = (current: CardShape): CardShape => {
  const index = CARD_SHAPES.indexOf(current);
  const nextIndex = index === -1 ? 0 : (index + 1) % CARD_SHAPES.length;
  return CARD_SHAPES[nextIndex] ?? 'square';
};

export const cycleNumber = (current: CardNumber): CardNumber => {
  const index = CARD_NUMBERS.indexOf(current);
  const nextIndex = index === -1 ? 0 : (index + 1) % CARD_NUMBERS.length;
  return CARD_NUMBERS[nextIndex] ?? 1;
};

export const updateCardInHand = (
  hand: Hand,
  cardIndex: number,
  updater: (card: Card) => Card
): Hand => {
  return [
    cardIndex === 0 ? updater(hand[0]) : hand[0],
    cardIndex === 1 ? updater(hand[1]) : hand[1],
    cardIndex === 2 ? updater(hand[2]) : hand[2],
    cardIndex === 3 ? updater(hand[3]) : hand[3],
  ];
};

export const countCorrectTargets = (
  puzzle: PuzzleDefinition,
  selections: Record<string, HandChoice | null>
): number => {
  let correct = 0;
  for (const target of puzzle.targets) {
    const picked = selections[target.id];
    const expected: HandChoice = puzzle.evaluateHand(target.hand)
      ? 'PASS'
      : 'FAIL';
    if (picked === expected) {
      correct += 1;
    }
  }
  return correct;
};

export const createInitialProgress = (
  puzzle: Pick<
    ClientPuzzle,
    'id' | 'initialLabHand' | 'targets'
  >,
  playerName: string,
  initialPassed = true
): DailyProgressState => {
  const solveSelections: Record<string, HandChoice | null> = {};
  for (const target of puzzle.targets) {
    solveSelections[target.id] = null;
  }

  return {
    puzzleId: puzzle.id,
    playerName,
    labHand: puzzle.initialLabHand,
    labCheckState: initialPassed ? 'pass' : 'fail',
    hints: 0,
    attempts: 0,
    elapsedSeconds: 0,
    testedHands: [
      {
        id: 'default-hand',
        hand: puzzle.initialLabHand,
        passed: initialPassed,
        checkedAtSeconds: 0,
      },
    ],
    solveSelections,
    hasCompletedFirstSolveWalkthrough: false,
    lastSolveCorrectCount: null,
    solved: false,
    solvedScore: null,
  };
};
