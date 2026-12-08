import type { Card, CardShape, Hand, StoredPuzzle } from './types';

const SHAPE_CORNERS: Record<CardShape, number> = {
  circle: 0,
  triangle: 3,
  square: 4,
};

const isSquareNumber = (num: number): boolean => num === 1 || num === 4;

const isPrimeNumber = (num: number): boolean => {
  if (!Number.isInteger(num) || num < 2) return false;
  for (let d = 2; d * d <= num; d += 1) {
    if (num % d === 0) return false;
  }
  return true;
};

export const evaluateBookendRule = (hand: Hand): boolean => {
  const [first, second, third, fourth] = hand;
  return first.shape === fourth.shape && second.color === third.color;
};

export const evaluateCornersSumEqualsDigits = (hand: Hand): boolean => {
  const cornerSum =
    SHAPE_CORNERS[hand[0].shape] +
    SHAPE_CORNERS[hand[1].shape] +
    SHAPE_CORNERS[hand[2].shape] +
    SHAPE_CORNERS[hand[3].shape];
  const digitSum =
    hand[0].number + hand[1].number + hand[2].number + hand[3].number;
  return cornerSum === digitSum;
};

export const evaluatePalindromeShapeAndNumber = (hand: Hand): boolean => {
  const [c1, c2, c3, c4] = hand;
  return (
    c1.shape === c4.shape &&
    c1.number === c4.number &&
    c2.shape === c3.shape &&
    c2.number === c3.number
  );
};

export const evaluateNoSquareShapeOrSquareNumberAllColors = (
  hand: Hand
): boolean => {
  const colors = new Set<string>();
  for (const card of hand) {
    if (card.shape === 'square' || isSquareNumber(card.number)) {
      return false;
    }
    colors.add(card.color);
  }
  return colors.size === 4;
};

export const evaluateConsecutiveClimbNoAdjacentColorOrShape = (
  hand: Hand
): boolean => {
  for (let i = 0; i < hand.length - 1; i += 1) {
    const current = hand[i];
    const next = hand[i + 1];
    if (!current || !next) return false;
    if (next.number !== current.number + 1) return false;
    if (current.color === next.color) return false;
    if (current.shape === next.shape) return false;
  }
  return true;
};

export const evaluateEdgeParityMatchesNumberParity = (hand: Hand): boolean => {
  for (const card of hand) {
    const edgeParity = SHAPE_CORNERS[card.shape] % 2;
    const numParity = card.number % 2;
    if (edgeParity !== numParity) {
      return false;
    }
  }
  return true;
};

export const evaluateStrictlyGreaterThanPositionDistinctColors = (
  hand: Hand
): boolean => {
  const colors = new Set<string>();
  for (let i = 0; i < hand.length; i += 1) {
    const card = hand[i];
    if (!card) return false;
    if (card.number <= i + 1) return false;
    colors.add(card.color);
  }
  return colors.size === 4;
};

export const evaluateThreeSameShapeLoneOutsiderStrictlyHighest = (
  hand: Hand
): boolean => {
  const counts: Record<CardShape, number> = {
    circle: 0,
    square: 0,
    triangle: 0,
  };
  for (const card of hand) {
    counts[card.shape] += 1;
  }

  let outsiderShape: CardShape | null = null;
  let trioShape: CardShape | null = null;
  const shapes: readonly CardShape[] = ['circle', 'square', 'triangle'];

  for (const shape of shapes) {
    if (counts[shape] === 1) outsiderShape = shape;
    if (counts[shape] === 3) trioShape = shape;
  }

  if (!outsiderShape || !trioShape) return false;

  const outsider = hand.find((card) => card.shape === outsiderShape);
  if (!outsider) return false;

  return hand.every(
    (card) => card.shape === outsiderShape || outsider.number > card.number
  );
};

export const evaluateOuterProductPlusInnerSumMod10 = (hand: Hand): boolean => {
  const [c1, c2, c3, c4] = hand;
  const total = c1.number * c4.number + c2.number + c3.number;
  return total % 10 === 0;
};

export const evaluateAdjacentColorOrShapeChainUniqueNumbers = (
  hand: Hand
): boolean => {
  const numbers = new Set<number>(hand.map((card) => card.number));
  if (numbers.size !== 4) return false;

  for (let i = 0; i < hand.length - 1; i += 1) {
    const current = hand[i];
    const next = hand[i + 1];
    if (!current || !next) return false;
    if (current.color !== next.color && current.shape !== next.shape) {
      return false;
    }
  }
  return true;
};

export const evaluateUniqueColorsEqualUniqueShapes = (hand: Hand): boolean => {
  const uniqueColors = new Set(hand.map((card) => card.color)).size;
  const uniqueShapes = new Set(hand.map((card) => card.shape)).size;
  return uniqueColors === uniqueShapes;
};

export const evaluateDistinctNumbersPrimeSum = (hand: Hand): boolean => {
  const numbers = new Set(hand.map((card) => card.number));
  if (numbers.size !== 4) return false;
  const sum =
    hand[0].number + hand[1].number + hand[2].number + hand[3].number;
  return isPrimeNumber(sum);
};

export const evaluateSquareShapeIffSquareNumber = (hand: Hand): boolean =>
  hand.every(
    (card) => (card.shape === 'square') === isSquareNumber(card.number)
  );

export const evaluateOppositeParityToPosition = (hand: Hand): boolean =>
  hand.every((card, index) => card.number % 2 !== (index + 1) % 2);

export const evaluateUniqueHighestNumberAndUniqueColor = (
  hand: Hand
): boolean => {
  const maxNum = Math.max(...hand.map((card) => card.number));
  const maxCards = hand.filter((card) => card.number === maxNum);
  if (maxCards.length !== 1) return false;
  const topCard = maxCards[0];
  if (!topCard) return false;
  const sameColorCount = hand.filter(
    (card) => card.color === topCard.color
  ).length;
  return sameColorCount === 1;
};

export const evaluateFrontProductEqualsBackSum = (hand: Hand): boolean => {
  const [c1, c2, c3, c4] = hand;
  return c1.number * c2.number === c3.number + c4.number;
};

export const evaluateOuterSumEqualsInnerProduct = (hand: Hand): boolean => {
  const [c1, c2, c3, c4] = hand;
  return c1.number + c4.number === c2.number * c3.number;
};

export const evaluateMiddleStrictlyBetweenEnds = (hand: Hand): boolean => {
  const [c1, c2, c3, c4] = hand;
  const low = Math.min(c1.number, c4.number);
  const high = Math.max(c1.number, c4.number);
  return (
    c2.number > low &&
    c2.number < high &&
    c3.number > low &&
    c3.number < high
  );
};

export const evaluateAdjacentStepOfOne = (hand: Hand): boolean => {
  for (let i = 0; i < hand.length - 1; i += 1) {
    const current = hand[i];
    const next = hand[i + 1];
    if (!current || !next) return false;
    if (Math.abs(current.number - next.number) !== 1) return false;
  }
  return true;
};

export const evaluateColorBijectsNumber = (hand: Hand): boolean => {
  for (let i = 0; i < hand.length; i += 1) {
    for (let j = i + 1; j < hand.length; j += 1) {
      const a = hand[i];
      const b = hand[j];
      if (!a || !b) return false;
      if ((a.color === b.color) !== (a.number === b.number)) {
        return false;
      }
    }
  }
  return true;
};

const RULE_EVALUATORS: Record<string, (hand: Hand) => boolean> = {
  bookend_shape_and_inner_color: evaluateBookendRule,
  corners_sum_equals_digits: evaluateCornersSumEqualsDigits,
  palindrome_shape_and_number: evaluatePalindromeShapeAndNumber,
  no_square_shape_or_square_number_all_colors:
    evaluateNoSquareShapeOrSquareNumberAllColors,
  consecutive_climb_no_adjacent_color_or_shape:
    evaluateConsecutiveClimbNoAdjacentColorOrShape,
  edge_parity_matches_number_parity: evaluateEdgeParityMatchesNumberParity,
  strictly_greater_than_position_distinct_colors:
    evaluateStrictlyGreaterThanPositionDistinctColors,
  three_same_shape_lone_outsider_strictly_highest:
    evaluateThreeSameShapeLoneOutsiderStrictlyHighest,
  outer_product_plus_inner_sum_mod_10: evaluateOuterProductPlusInnerSumMod10,
  adjacent_color_or_shape_chain_unique_numbers:
    evaluateAdjacentColorOrShapeChainUniqueNumbers,
  unique_colors_equal_unique_shapes: evaluateUniqueColorsEqualUniqueShapes,
  distinct_numbers_prime_sum: evaluateDistinctNumbersPrimeSum,
  square_shape_iff_square_number: evaluateSquareShapeIffSquareNumber,
  opposite_parity_to_position: evaluateOppositeParityToPosition,
  unique_highest_number_and_unique_color:
    evaluateUniqueHighestNumberAndUniqueColor,
  front_product_equals_back_sum: evaluateFrontProductEqualsBackSum,
  outer_sum_equals_inner_product: evaluateOuterSumEqualsInnerProduct,
  middle_strictly_between_ends: evaluateMiddleStrictlyBetweenEnds,
  adjacent_step_of_one: evaluateAdjacentStepOfOne,
  color_bijects_number: evaluateColorBijectsNumber,
};

type BoundCard = {
  card: Card;
  position: number;
};

type RuleContext = Record<string, BoundCard>;

const MAX_RULE_DEPTH = 32;

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null && !Array.isArray(val);

const readCardField = (
  card: Card,
  position: number,
  field: unknown
): string | number | null => {
  switch (field) {
    case 'number':
      return card.number;
    case 'color':
      return card.color;
    case 'shape':
      return card.shape;
    case 'corners':
      return SHAPE_CORNERS[card.shape];
    case 'position':
      return position;
    default:
      return null;
  }
};

const evalValueNode = (
  node: unknown,
  hand: Hand,
  ctx: RuleContext,
  depth: number
): string | number | null => {
  if (depth > MAX_RULE_DEPTH) return null;
  if (typeof node === 'number' || typeof node === 'string') return node;
  if (!isRecord(node)) return null;

  if (typeof node.card === 'number') {
    const idx = node.card - 1;
    const card = hand[idx];
    if (!card) return null;
    return readCardField(card, node.card, node.field);
  }

  if (typeof node.var === 'string') {
    const bound = ctx[node.var];
    if (!bound) return null;
    return readCardField(bound.card, bound.position, node.field);
  }

  const op = node.op;
  if (typeof op !== 'string') return null;

  if (
    op === 'sum' ||
    op === 'product' ||
    op === 'min_all' ||
    op === 'max_all'
  ) {
    const field = node.field === 'corners' ? 'corners' : 'number';
    const values = hand.map((card, i) => {
      const val = readCardField(card, i + 1, field);
      return typeof val === 'number' ? val : 0;
    });
    if (op === 'sum') return values.reduce((acc, v) => acc + v, 0);
    if (op === 'product') return values.reduce((acc, v) => acc * v, 1);
    if (op === 'min_all') return Math.min(...values);
    return Math.max(...values);
  }

  if (op === 'distinct_count') {
    const field = node.field;
    if (field !== 'number' && field !== 'color' && field !== 'shape') {
      return null;
    }
    return new Set(hand.map((card) => card[field])).size;
  }

  if (op === 'count_cards') {
    let count = 0;
    for (let i = 0; i < hand.length; i += 1) {
      const card = hand[i];
      if (!card) continue;
      if (
        evalBoolNode(
          node.where,
          hand,
          { ...ctx, card: { card, position: i + 1 } },
          depth + 1
        )
      ) {
        count += 1;
      }
    }
    return count;
  }

  const readBinaryNums = (): [number, number] | null => {
    const rawArgs = Array.isArray(node.args)
      ? node.args
      : [node.left, node.right];
    if (rawArgs.length !== 2) return null;
    const left = evalValueNode(rawArgs[0], hand, ctx, depth + 1);
    const right = evalValueNode(rawArgs[1], hand, ctx, depth + 1);
    if (typeof left !== 'number' || typeof right !== 'number') return null;
    return [left, right];
  };

  if (op === 'add' || op === 'mul' || op === 'min' || op === 'max') {
    if (!Array.isArray(node.args) || node.args.length === 0) return null;
    const nums: number[] = [];
    for (const arg of node.args) {
      const val = evalValueNode(arg, hand, ctx, depth + 1);
      if (typeof val !== 'number') return null;
      nums.push(val);
    }
    if (op === 'add') return nums.reduce((acc, v) => acc + v, 0);
    if (op === 'mul') return nums.reduce((acc, v) => acc * v, 1);
    if (op === 'min') return Math.min(...nums);
    return Math.max(...nums);
  }

  if (op === 'sub' || op === 'div' || op === 'mod' || op === 'abs_diff') {
    const pair = readBinaryNums();
    if (!pair) return null;
    const [left, right] = pair;
    if (op === 'sub') return left - right;
    if (op === 'abs_diff') return Math.abs(left - right);
    if (right === 0) return null;
    if (op === 'div') return left / right;
    return left % right;
  }

  return null;
};

const evalBoolNode = (
  node: unknown,
  hand: Hand,
  ctx: RuleContext,
  depth: number
): boolean => {
  if (depth > MAX_RULE_DEPTH) return false;
  if (typeof node === 'boolean') return node;
  if (!isRecord(node) || typeof node.op !== 'string') return false;

  switch (node.op) {
    case 'and':
      return (
        Array.isArray(node.args) &&
        node.args.every((arg) => evalBoolNode(arg, hand, ctx, depth + 1))
      );
    case 'or':
      return (
        Array.isArray(node.args) &&
        node.args.some((arg) => evalBoolNode(arg, hand, ctx, depth + 1))
      );
    case 'not':
      return !evalBoolNode(node.arg, hand, ctx, depth + 1);
    case 'iff':
      return (
        evalBoolNode(node.left, hand, ctx, depth + 1) ===
        evalBoolNode(node.right, hand, ctx, depth + 1)
      );
    case 'implies':
      return (
        !evalBoolNode(node.if, hand, ctx, depth + 1) ||
        evalBoolNode(node.then, hand, ctx, depth + 1)
      );
    case 'eq':
    case 'neq':
    case 'lt':
    case 'lte':
    case 'gt':
    case 'gte': {
      const left = evalValueNode(node.left, hand, ctx, depth + 1);
      const right = evalValueNode(node.right, hand, ctx, depth + 1);
      if (left === null || right === null) return false;
      if (node.op === 'eq') return left === right;
      if (node.op === 'neq') return left !== right;
      if (typeof left !== 'number' || typeof right !== 'number') return false;
      if (node.op === 'lt') return left < right;
      if (node.op === 'lte') return left <= right;
      if (node.op === 'gt') return left > right;
      return left >= right;
    }
    case 'in': {
      const val = evalValueNode(node.value, hand, ctx, depth + 1);
      if (val === null || !Array.isArray(node.list)) return false;
      return node.list.includes(val);
    }
    case 'is_prime':
    case 'is_square':
    case 'is_even':
    case 'is_odd': {
      const val = evalValueNode(node.arg, hand, ctx, depth + 1);
      if (typeof val !== 'number') return false;
      if (node.op === 'is_prime') return isPrimeNumber(val);
      if (node.op === 'is_square') return isSquareNumber(val);
      if (node.op === 'is_even') return val % 2 === 0;
      return Math.abs(val % 2) === 1;
    }
    case 'all_cards':
      return hand.every((card, i) =>
        evalBoolNode(
          node.where,
          hand,
          { ...ctx, card: { card, position: i + 1 } },
          depth + 1
        )
      );
    case 'any_card':
      return hand.some((card, i) =>
        evalBoolNode(
          node.where,
          hand,
          { ...ctx, card: { card, position: i + 1 } },
          depth + 1
        )
      );
    case 'all_adjacent': {
      for (let i = 0; i < hand.length - 1; i += 1) {
        const current = hand[i];
        const next = hand[i + 1];
        if (!current || !next) return false;
        const nextCtx: RuleContext = {
          ...ctx,
          current: { card: current, position: i + 1 },
          next: { card: next, position: i + 2 },
          a: { card: current, position: i + 1 },
          b: { card: next, position: i + 2 },
        };
        if (!evalBoolNode(node.where, hand, nextCtx, depth + 1)) {
          return false;
        }
      }
      return true;
    }
    case 'all_pairs': {
      for (let i = 0; i < hand.length; i += 1) {
        for (let j = i + 1; j < hand.length; j += 1) {
          const a = hand[i];
          const b = hand[j];
          if (!a || !b) return false;
          const pairCtx: RuleContext = {
            ...ctx,
            a: { card: a, position: i + 1 },
            b: { card: b, position: j + 1 },
          };
          if (!evalBoolNode(node.where, hand, pairCtx, depth + 1)) {
            return false;
          }
        }
      }
      return true;
    }
    default:
      return false;
  }
};

export const isValidRuleMachine = (ruleMachine: unknown): boolean =>
  isRecord(ruleMachine) && typeof ruleMachine.op === 'string';

export const evaluateRuleMachine = (
  ruleMachine: unknown,
  hand: Hand
): boolean => evalBoolNode(ruleMachine, hand, {}, 0);

export const isKnownRuleKey = (ruleKey: string): boolean =>
  Object.prototype.hasOwnProperty.call(RULE_EVALUATORS, ruleKey);

export const evaluateRuleByKey = (ruleKey: string, hand: Hand): boolean => {
  const evaluator = RULE_EVALUATORS[ruleKey];
  if (!evaluator) {
    return false;
  }
  return evaluator(hand);
};

export const canEvaluateStoredPuzzle = (
  puzzle: Pick<StoredPuzzle, 'ruleKey' | 'ruleMachine'>
): boolean =>
  isValidRuleMachine(puzzle.ruleMachine) || isKnownRuleKey(puzzle.ruleKey);

export const evaluateStoredPuzzle = (
  puzzle: Pick<StoredPuzzle, 'ruleKey' | 'ruleMachine'>,
  hand: Hand
): boolean => {
  if (isValidRuleMachine(puzzle.ruleMachine)) {
    return evaluateRuleMachine(puzzle.ruleMachine, hand);
  }
  return evaluateRuleByKey(puzzle.ruleKey, hand);
};
