import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateBetterThanPercent,
  createMockLeaderboard,
  sortEfficiencyLeaderboard,
  sortOverallLeaderboard,
  sortTimedLeaderboard,
} from '../shared/leaderboard.ts';
import {
  countCorrectTargets,
  createInitialProgress,
  cycleColor,
  cycleNumber,
  cycleShape,
  DAILY_PUZZLE,
  evaluateBookendRule,
  updateCardInHand,
} from '../shared/puzzle.ts';
import { calculateScore, formatDuration } from '../shared/scoring.ts';
import {
  canEvaluateStoredPuzzle,
  evaluateRuleByKey,
  evaluateRuleMachine,
  evaluateStoredPuzzle,
  isKnownRuleKey,
} from '../shared/rules.ts';
import type { Hand, HandChoice, LeaderboardEntry } from '../shared/types.ts';
import {
  parseDailyProgressState,
  parseLeaderboardList,
  parseStoredPuzzleList,
} from '../shared/validation.ts';

void describe('evaluateBookendRule', async () => {
  await it('passes when outer cards share shape and inner cards share color', () => {
    const hand: Hand = [
      { color: 'mint', shape: 'square', number: 1 },
      { color: 'yellow', shape: 'circle', number: 4 },
      { color: 'yellow', shape: 'triangle', number: 2 },
      { color: 'blue', shape: 'square', number: 5 },
    ];
    assert.equal(evaluateBookendRule(hand), true);
  });

  await it('fails when outer cards only share color or number, not shape', () => {
    const hand: Hand = [
      { color: 'coral', shape: 'triangle', number: 3 },
      { color: 'mint', shape: 'circle', number: 2 },
      { color: 'mint', shape: 'square', number: 5 },
      { color: 'coral', shape: 'circle', number: 3 },
    ];
    assert.equal(evaluateBookendRule(hand), false);
  });

  await it('fails when inner cards share shape or number, not color', () => {
    const hand: Hand = [
      { color: 'blue', shape: 'circle', number: 2 },
      { color: 'coral', shape: 'square', number: 4 },
      { color: 'mint', shape: 'square', number: 4 },
      { color: 'yellow', shape: 'circle', number: 2 },
    ];
    assert.equal(evaluateBookendRule(hand), false);
  });
});

void describe('DAILY_PUZZLE target validation', async () => {
  await it('has 5 distinct 4-card target hands with a mix of PASS and FAIL', () => {
    assert.equal(DAILY_PUZZLE.targets.length, 5);
    const results = DAILY_PUZZLE.targets.map((t) =>
      DAILY_PUZZLE.evaluateHand(t.hand)
    );
    assert.deepEqual(results, [true, false, false, true, false]);
  });

  await it('counts correct target classifications accurately', () => {
    const allCorrect: Record<string, HandChoice | null> = {
      'hand-1': 'PASS',
      'hand-2': 'FAIL',
      'hand-3': 'FAIL',
      'hand-4': 'PASS',
      'hand-5': 'FAIL',
    };
    assert.equal(countCorrectTargets(DAILY_PUZZLE, allCorrect), 5);

    const partial: Record<string, HandChoice | null> = {
      ...allCorrect,
      'hand-2': 'PASS',
    };
    assert.equal(countCorrectTargets(DAILY_PUZZLE, partial), 4);
  });
});

void describe('calculateScore & formatDuration', async () => {
  await it('computes smooth 1000-point scale rounded up from attempts, hints, and sqrt(time)', () => {
    const perfect = calculateScore(1, 0, 0);
    assert.equal(perfect.totalScore, 1000);
    assert.equal(perfect.efficiencyRankScore, 2);

    // 1 attempt (+0), 2 hints (+100), 100s (10 * sqrt(100) = +100) => rawPenalty = 200
    // ceil(1000 * 800 / (800 + 200)) = 800
    const result = calculateScore(1, 2, 100);
    assert.equal(result.attemptPenalty, 0);
    assert.equal(result.hintPenalty, 100);
    assert.equal(result.timePenalty, 100);
    assert.equal(result.totalScore, 800);
    assert.equal(result.efficiencyRankScore, 4);

    // 1 attempt (+0), 2 hints (+100), 60s => rawPenalty = 177.459667 => ceil(818.448) = 819
    const roundedUp = calculateScore(1, 2, 60);
    assert.equal(roundedUp.totalScore, 819);
  });

  await it('decreases smoothly as mistakes or time grow without hitting 0', () => {
    const t300 = calculateScore(1, 0, 300);
    const t500 = calculateScore(1, 0, 500);
    assert.ok(t500.totalScore < t300.totalScore);
    assert.ok(t500.totalScore >= 1);

    // 5 attempts (+600), 4 hints (+200), 400s (+200) => rawPenalty = 1000
    // ceil(1000 * 800 / 1800) = ceil(444.444...) = 445
    const manyMistakes = calculateScore(5, 4, 400);
    assert.equal(manyMistakes.attemptPenalty, 600);
    assert.equal(manyMistakes.hintPenalty, 200);
    assert.equal(manyMistakes.timePenalty, 200);
    assert.equal(manyMistakes.totalScore, 445);
  });

  await it('formats MM:SS durations cleanly', () => {
    assert.equal(formatDuration(0), '00:00');
    assert.equal(formatDuration(84), '01:24');
    assert.equal(formatDuration(605), '10:05');
  });
});

void describe('card cycling helpers', async () => {
  await it('cycles colors, shapes, and numbers in order', () => {
    assert.equal(
      cycleColor('coral', ['mint', 'yellow', 'blue', 'coral']),
      'mint'
    );
    assert.equal(cycleShape('triangle'), 'square');
    assert.equal(cycleNumber(5), 1);

    const updated = updateCardInHand(DAILY_PUZZLE.initialLabHand, 2, (c) => ({
      ...c,
      number: cycleNumber(c.number),
    }));
    assert.equal(updated[2].number, 3);
    assert.equal(updated[0], DAILY_PUZZLE.initialLabHand[0]);
  });
});

void describe('leaderboard sorting and seeding', async () => {
  await it('seeds 9 mock players and sorts Efficiency, Time, and Overall tabs with tie-breakers', () => {
    const seeded = createMockLeaderboard();
    assert.equal(seeded.length, 9);

    const custom: LeaderboardEntry[] = [
      {
        id: 'a',
        playerName: 'u/Alpha',
        attempts: 1,
        hints: 2,
        timeSeconds: 90,
        totalScore: 805,
        efficiencyRankScore: 4,
      },
      {
        id: 'b',
        playerName: 'u/Beta',
        attempts: 1,
        hints: 2,
        timeSeconds: 50,
        totalScore: 825,
        efficiencyRankScore: 4,
      },
      {
        id: 'c',
        playerName: 'u/Gamma',
        attempts: 2,
        hints: 1,
        timeSeconds: 30,
        totalScore: 759,
        efficiencyRankScore: 5,
      },
    ];

    const byEfficiency = sortEfficiencyLeaderboard(custom);
    assert.deepEqual(
      byEfficiency.map((e) => e.id),
      ['b', 'a', 'c']
    );

    const byTimed = sortTimedLeaderboard(custom);
    assert.deepEqual(
      byTimed.map((e) => e.id),
      ['c', 'b', 'a']
    );

    const byOverall = sortOverallLeaderboard(custom);
    assert.deepEqual(
      byOverall.map((e) => e.id),
      ['b', 'a', 'c']
    );

    assert.equal(
      calculateBetterThanPercent(
        [
          {
            id: 'me',
            playerName: 'u/Me',
            attempts: 1,
            hints: 0,
            timeSeconds: 10,
            totalScore: 963,
            efficiencyRankScore: 2,
            isCurrentUser: true,
          },
        ],
        { totalScore: 963, efficiencyRankScore: 2, timeSeconds: 10 }
      ),
      null
    );

    assert.equal(
      calculateBetterThanPercent(
        [
          ...custom,
          {
            id: 'me',
            playerName: 'u/Me',
            attempts: 1,
            hints: 2,
            timeSeconds: 70,
            totalScore: 810,
            efficiencyRankScore: 4,
            isCurrentUser: true,
          },
        ],
        { totalScore: 810, efficiencyRankScore: 4, timeSeconds: 70 }
      ),
      67
    );
  });
});

void describe('runtime validation', async () => {
  await it('validates leaderboard and rejects malformed progress objects', () => {
    const seeded = createMockLeaderboard();
    assert.equal(parseLeaderboardList(seeded).length, seeded.length);
    assert.equal(parseDailyProgressState({ invalid: true }), null);
  });

  await it('initializes default hand result and parses hasCompletedFirstSolveWalkthrough', () => {
    const initial = createInitialProgress(DAILY_PUZZLE, 'u/Tester');
    assert.equal(initial.hasCompletedFirstSolveWalkthrough, false);
    assert.equal(initial.labCheckState, 'pass');
    assert.equal(initial.hints, 0);
    assert.equal(initial.testedHands.length, 1);

    const parsed = parseDailyProgressState({
      ...initial,
      hasCompletedFirstSolveWalkthrough: true,
    });
    assert.equal(parsed?.hasCompletedFirstSolveWalkthrough, true);
  });

  await it('parses stored puzzle lists and rejects unknown shapes', () => {
    const valid = parseStoredPuzzleList([
      {
        puzzleNumber: 1,
        id: 'cryptichand-001',
        clue: 'Test clue',
        hiddenRuleText: 'Test rule',
        ruleKey: 'corners_sum_equals_digits',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: DAILY_PUZZLE.initialLabHand,
        targets: DAILY_PUZZLE.targets.map((t) => ({ ...t, expected: 'PASS' })),
      },
      { bad: true },
    ]);
    assert.equal(valid.length, 1);
    assert.equal(valid[0]?.title, 'Cryptic Hand #1');
  });
});

void describe('evaluateRuleByKey (all 10 remote cryptic rules)', async () => {
  await it('evaluates every supported ruleKey accurately', () => {
    const cases: Array<{ ruleKey: string; pass: Hand; fail: Hand }> = [
      {
        ruleKey: 'corners_sum_equals_digits',
        pass: [
          { color: 'mint', shape: 'square', number: 3 },
          { color: 'yellow', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'triangle', number: 1 },
          { color: 'coral', shape: 'triangle', number: 4 },
        ],
        fail: [
          { color: 'mint', shape: 'triangle', number: 3 },
          { color: 'yellow', shape: 'triangle', number: 3 },
          { color: 'blue', shape: 'square', number: 4 },
          { color: 'coral', shape: 'circle', number: 1 },
        ],
      },
      {
        ruleKey: 'palindrome_shape_and_number',
        pass: [
          { color: 'mint', shape: 'square', number: 2 },
          { color: 'coral', shape: 'circle', number: 5 },
          { color: 'blue', shape: 'circle', number: 5 },
          { color: 'yellow', shape: 'square', number: 2 },
        ],
        fail: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'coral', shape: 'square', number: 5 },
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'coral', shape: 'square', number: 5 },
        ],
      },
      {
        ruleKey: 'no_square_shape_or_square_number_all_colors',
        pass: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'yellow', shape: 'triangle', number: 3 },
          { color: 'blue', shape: 'circle', number: 5 },
          { color: 'coral', shape: 'triangle', number: 2 },
        ],
        fail: [
          { color: 'mint', shape: 'circle', number: 1 },
          { color: 'yellow', shape: 'triangle', number: 2 },
          { color: 'blue', shape: 'circle', number: 3 },
          { color: 'coral', shape: 'triangle', number: 5 },
        ],
      },
      {
        ruleKey: 'consecutive_climb_no_adjacent_color_or_shape',
        pass: [
          { color: 'mint', shape: 'square', number: 1 },
          { color: 'yellow', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'triangle', number: 3 },
          { color: 'coral', shape: 'square', number: 4 },
        ],
        fail: [
          { color: 'mint', shape: 'square', number: 1 },
          { color: 'coral', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'circle', number: 3 },
          { color: 'yellow', shape: 'triangle', number: 4 },
        ],
      },
      {
        ruleKey: 'edge_parity_matches_number_parity',
        pass: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'yellow', shape: 'triangle', number: 3 },
          { color: 'blue', shape: 'square', number: 4 },
          { color: 'coral', shape: 'triangle', number: 1 },
        ],
        fail: [
          { color: 'mint', shape: 'circle', number: 1 },
          { color: 'yellow', shape: 'triangle', number: 3 },
          { color: 'blue', shape: 'square', number: 4 },
          { color: 'coral', shape: 'triangle', number: 5 },
        ],
      },
      {
        ruleKey: 'strictly_greater_than_position_distinct_colors',
        pass: [
          { color: 'mint', shape: 'square', number: 2 },
          { color: 'yellow', shape: 'circle', number: 4 },
          { color: 'blue', shape: 'triangle', number: 4 },
          { color: 'coral', shape: 'square', number: 5 },
        ],
        fail: [
          { color: 'mint', shape: 'triangle', number: 2 },
          { color: 'yellow', shape: 'square', number: 3 },
          { color: 'blue', shape: 'circle', number: 4 },
          { color: 'coral', shape: 'square', number: 4 },
        ],
      },
      {
        ruleKey: 'three_same_shape_lone_outsider_strictly_highest',
        pass: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'coral', shape: 'square', number: 5 },
          { color: 'yellow', shape: 'circle', number: 3 },
          { color: 'blue', shape: 'circle', number: 1 },
        ],
        fail: [
          { color: 'mint', shape: 'square', number: 4 },
          { color: 'yellow', shape: 'square', number: 2 },
          { color: 'coral', shape: 'circle', number: 4 },
          { color: 'blue', shape: 'square', number: 1 },
        ],
      },
      {
        ruleKey: 'outer_product_plus_inner_sum_mod_10',
        pass: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'yellow', shape: 'square', number: 1 },
          { color: 'blue', shape: 'triangle', number: 3 },
          { color: 'coral', shape: 'circle', number: 3 },
        ],
        fail: [
          { color: 'mint', shape: 'square', number: 2 },
          { color: 'coral', shape: 'triangle', number: 3 },
          { color: 'yellow', shape: 'circle', number: 1 },
          { color: 'blue', shape: 'square', number: 4 },
        ],
      },
      {
        ruleKey: 'adjacent_color_or_shape_chain_unique_numbers',
        pass: [
          { color: 'mint', shape: 'square', number: 1 },
          { color: 'mint', shape: 'triangle', number: 4 },
          { color: 'coral', shape: 'triangle', number: 2 },
          { color: 'coral', shape: 'circle', number: 5 },
        ],
        fail: [
          { color: 'mint', shape: 'square', number: 1 },
          { color: 'mint', shape: 'circle', number: 3 },
          { color: 'coral', shape: 'triangle', number: 2 },
          { color: 'coral', shape: 'square', number: 4 },
        ],
      },
      {
        ruleKey: 'unique_colors_equal_unique_shapes',
        pass: [
          { color: 'mint', shape: 'square', number: 1 },
          { color: 'mint', shape: 'circle', number: 4 },
          { color: 'yellow', shape: 'square', number: 2 },
          { color: 'yellow', shape: 'circle', number: 5 },
        ],
        fail: [
          { color: 'mint', shape: 'square', number: 2 },
          { color: 'yellow', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'triangle', number: 2 },
          { color: 'coral', shape: 'square', number: 2 },
        ],
      },
    ];

    for (const testCase of cases) {
      assert.equal(isKnownRuleKey(testCase.ruleKey), true);
      assert.equal(
        evaluateRuleByKey(testCase.ruleKey, testCase.pass),
        true,
        `${testCase.ruleKey} should pass`
      );
      assert.equal(
        evaluateRuleByKey(testCase.ruleKey, testCase.fail),
        false,
        `${testCase.ruleKey} should fail`
      );
    }
  });
});

void describe('user 10-puzzle catalog & ruleMachine', async () => {
  await it('evaluates all 10 user puzzles (initialLabHand + 5 targets each) accurately', () => {
    const rawPuzzles = [
      {
        puzzleNumber: 1,
        id: 'cryptichand-001',
        clue: "Four strangers walk in, and their total can't be split.",
        hiddenRuleText:
          'All 4 numbers must be distinct, and their sum must be a prime number.',
        ruleKey: 'distinct_numbers_prime_sum',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'square', number: 1 },
          { color: 'yellow', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'triangle', number: 3 },
          { color: 'coral', shape: 'square', number: 5 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'coral', shape: 'circle', number: 4 },
              { color: 'mint', shape: 'triangle', number: 5 },
              { color: 'yellow', shape: 'square', number: 1 },
              { color: 'blue', shape: 'circle', number: 3 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 5 },
              { color: 'yellow', shape: 'circle', number: 5 },
              { color: 'blue', shape: 'triangle', number: 2 },
              { color: 'coral', shape: 'circle', number: 1 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'FAIL',
            hand: [
              { color: 'yellow', shape: 'triangle', number: 1 },
              { color: 'blue', shape: 'square', number: 2 },
              { color: 'mint', shape: 'circle', number: 4 },
              { color: 'coral', shape: 'triangle', number: 5 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'square', number: 2 },
              { color: 'coral', shape: 'circle', number: 5 },
              { color: 'mint', shape: 'triangle', number: 1 },
              { color: 'yellow', shape: 'square', number: 3 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'circle', number: 2 },
              { color: 'coral', shape: 'square', number: 3 },
              { color: 'yellow', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'circle', number: 5 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 2,
        id: 'cryptichand-002',
        clue: 'Only the squares are allowed to be square.',
        hiddenRuleText:
          'Every square shape must have a square number (1 or 4), and no circle or triangle may have 1 or 4.',
        ruleKey: 'square_shape_iff_square_number',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'square', number: 4 },
          { color: 'coral', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'triangle', number: 5 },
          { color: 'yellow', shape: 'square', number: 1 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'coral', shape: 'triangle', number: 3 },
              { color: 'mint', shape: 'square', number: 1 },
              { color: 'yellow', shape: 'circle', number: 5 },
              { color: 'blue', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'circle', number: 3 },
              { color: 'blue', shape: 'triangle', number: 5 },
              { color: 'coral', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'FAIL',
            hand: [
              { color: 'blue', shape: 'circle', number: 1 },
              { color: 'coral', shape: 'square', number: 4 },
              { color: 'mint', shape: 'triangle', number: 2 },
              { color: 'yellow', shape: 'circle', number: 3 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'PASS',
            hand: [
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'mint', shape: 'triangle', number: 3 },
              { color: 'coral', shape: 'circle', number: 5 },
              { color: 'blue', shape: 'triangle', number: 2 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 1 },
              { color: 'coral', shape: 'triangle', number: 4 },
              { color: 'yellow', shape: 'square', number: 4 },
              { color: 'blue', shape: 'circle', number: 2 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 3,
        id: 'cryptichand-003',
        clue: "Everyone's at odds with their seat.",
        hiddenRuleText:
          'Each card number has opposite parity to its 1-based position.',
        ruleKey: 'opposite_parity_to_position',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'yellow', shape: 'triangle', number: 3 },
          { color: 'blue', shape: 'square', number: 4 },
          { color: 'coral', shape: 'circle', number: 1 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'coral', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'circle', number: 5 },
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'triangle', number: 3 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 1 },
              { color: 'yellow', shape: 'triangle', number: 2 },
              { color: 'blue', shape: 'circle', number: 3 },
              { color: 'coral', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'FAIL',
            hand: [
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'coral', shape: 'triangle', number: 1 },
              { color: 'mint', shape: 'square', number: 4 },
              { color: 'blue', shape: 'circle', number: 2 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'square', number: 2 },
              { color: 'mint', shape: 'circle', number: 1 },
              { color: 'coral', shape: 'triangle', number: 2 },
              { color: 'yellow', shape: 'square', number: 5 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'triangle', number: 4 },
              { color: 'coral', shape: 'square', number: 4 },
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'blue', shape: 'triangle', number: 5 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 4,
        id: 'cryptichand-004',
        clue: "It's lonely at the top, especially in that coat.",
        hiddenRuleText: 'Unique highest number and unique color.',
        ruleKey: 'unique_highest_number_and_unique_color',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'square', number: 2 },
          { color: 'coral', shape: 'circle', number: 5 },
          { color: 'mint', shape: 'triangle', number: 4 },
          { color: 'yellow', shape: 'square', number: 1 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'circle', number: 3 },
              { color: 'blue', shape: 'triangle', number: 2 },
              { color: 'yellow', shape: 'square', number: 4 },
              { color: 'coral', shape: 'circle', number: 3 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'circle', number: 5 },
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'coral', shape: 'triangle', number: 3 },
              { color: 'yellow', shape: 'circle', number: 1 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'FAIL',
            hand: [
              { color: 'yellow', shape: 'triangle', number: 5 },
              { color: 'blue', shape: 'square', number: 5 },
              { color: 'mint', shape: 'circle', number: 2 },
              { color: 'coral', shape: 'triangle', number: 1 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'PASS',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'coral', shape: 'circle', number: 2 },
              { color: 'yellow', shape: 'triangle', number: 2 },
              { color: 'blue', shape: 'square', number: 3 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'coral', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'square', number: 3 },
              { color: 'coral', shape: 'circle', number: 1 },
              { color: 'mint', shape: 'triangle', number: 4 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 5,
        id: 'cryptichand-005',
        clue: 'Times are tough up front, but the back makes up for it.',
        hiddenRuleText: 'C1 * C2 = C3 + C4',
        ruleKey: 'front_product_equals_back_sum',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'yellow', shape: 'triangle', number: 3 },
          { color: 'blue', shape: 'square', number: 4 },
          { color: 'coral', shape: 'triangle', number: 2 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'square', number: 2 },
              { color: 'coral', shape: 'circle', number: 4 },
              { color: 'mint', shape: 'triangle', number: 5 },
              { color: 'yellow', shape: 'square', number: 3 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'circle', number: 3 },
              { color: 'yellow', shape: 'triangle', number: 3 },
              { color: 'blue', shape: 'square', number: 4 },
              { color: 'coral', shape: 'triangle', number: 4 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'PASS',
            hand: [
              { color: 'coral', shape: 'square', number: 1 },
              { color: 'mint', shape: 'circle', number: 5 },
              { color: 'yellow', shape: 'triangle', number: 2 },
              { color: 'blue', shape: 'square', number: 3 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'FAIL',
            hand: [
              { color: 'yellow', shape: 'triangle', number: 2 },
              { color: 'mint', shape: 'triangle', number: 2 },
              { color: 'coral', shape: 'circle', number: 4 },
              { color: 'blue', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'circle', number: 2 },
              { color: 'coral', shape: 'square', number: 4 },
              { color: 'yellow', shape: 'triangle', number: 2 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 6,
        id: 'cryptichand-006',
        clue: 'Join the ends to cross the middle.',
        hiddenRuleText: 'C1 + C4 = C2 * C3',
        ruleKey: 'outer_sum_equals_inner_product',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'square', number: 2 },
          { color: 'yellow', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'triangle', number: 3 },
          { color: 'coral', shape: 'square', number: 4 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'coral', shape: 'circle', number: 5 },
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'circle', number: 3 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'triangle', number: 2 },
              { color: 'yellow', shape: 'square', number: 3 },
              { color: 'blue', shape: 'circle', number: 3 },
              { color: 'coral', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'square', number: 1 },
              { color: 'coral', shape: 'circle', number: 1 },
              { color: 'mint', shape: 'triangle', number: 5 },
              { color: 'yellow', shape: 'circle', number: 4 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'circle', number: 3 },
              { color: 'yellow', shape: 'triangle', number: 2 },
              { color: 'blue', shape: 'square', number: 2 },
              { color: 'coral', shape: 'circle', number: 3 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'yellow', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'square', number: 2 },
              { color: 'coral', shape: 'circle', number: 4 },
              { color: 'mint', shape: 'triangle', number: 2 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 7,
        id: 'cryptichand-007',
        clue: 'The ends set the ceiling and the floor; the middle has to stay indoors.',
        hiddenRuleText: 'min(C1, C4) < C2, C3 < max(C1, C4)',
        ruleKey: 'middle_strictly_between_ends',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'circle', number: 1 },
          { color: 'coral', shape: 'square', number: 3 },
          { color: 'yellow', shape: 'circle', number: 4 },
          { color: 'blue', shape: 'triangle', number: 5 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'triangle', number: 5 },
              { color: 'mint', shape: 'square', number: 4 },
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'coral', shape: 'circle', number: 1 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'coral', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'square', number: 5 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'FAIL',
            hand: [
              { color: 'coral', shape: 'triangle', number: 1 },
              { color: 'blue', shape: 'circle', number: 3 },
              { color: 'mint', shape: 'square', number: 5 },
              { color: 'yellow', shape: 'circle', number: 4 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'PASS',
            hand: [
              { color: 'yellow', shape: 'square', number: 2 },
              { color: 'mint', shape: 'circle', number: 3 },
              { color: 'blue', shape: 'triangle', number: 3 },
              { color: 'coral', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'coral', shape: 'square', number: 3 },
              { color: 'mint', shape: 'triangle', number: 2 },
              { color: 'blue', shape: 'circle', number: 4 },
              { color: 'yellow', shape: 'triangle', number: 3 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 8,
        id: 'cryptichand-008',
        clue: 'Up or down, never take more than one step at a time.',
        hiddenRuleText: 'Adjacent numbers differ by 1.',
        ruleKey: 'adjacent_step_of_one',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'yellow', shape: 'square', number: 3 },
          { color: 'blue', shape: 'triangle', number: 2 },
          { color: 'coral', shape: 'circle', number: 1 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'triangle', number: 4 },
              { color: 'mint', shape: 'circle', number: 3 },
              { color: 'coral', shape: 'square', number: 4 },
              { color: 'yellow', shape: 'triangle', number: 5 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 1 },
              { color: 'coral', shape: 'triangle', number: 2 },
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'blue', shape: 'square', number: 3 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'PASS',
            hand: [
              { color: 'yellow', shape: 'circle', number: 5 },
              { color: 'blue', shape: 'square', number: 4 },
              { color: 'mint', shape: 'triangle', number: 3 },
              { color: 'coral', shape: 'square', number: 2 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'FAIL',
            hand: [
              { color: 'coral', shape: 'triangle', number: 1 },
              { color: 'mint', shape: 'circle', number: 3 },
              { color: 'blue', shape: 'square', number: 4 },
              { color: 'yellow', shape: 'circle', number: 5 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'circle', number: 3 },
              { color: 'yellow', shape: 'square', number: 4 },
              { color: 'coral', shape: 'triangle', number: 2 },
              { color: 'blue', shape: 'circle', number: 1 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 9,
        id: 'cryptichand-009',
        clue: 'Numbers and colors are joined at the hip.',
        hiddenRuleText: 'Same color iff same number.',
        ruleKey: 'color_bijects_number',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'square', number: 2 },
          { color: 'coral', shape: 'triangle', number: 5 },
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'square', number: 1 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'yellow', shape: 'circle', number: 4 },
              { color: 'blue', shape: 'triangle', number: 3 },
              { color: 'yellow', shape: 'square', number: 4 },
              { color: 'blue', shape: 'circle', number: 3 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'mint', shape: 'circle', number: 3 },
              { color: 'coral', shape: 'triangle', number: 4 },
              { color: 'blue', shape: 'square', number: 5 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'FAIL',
            hand: [
              { color: 'yellow', shape: 'triangle', number: 1 },
              { color: 'blue', shape: 'square', number: 1 },
              { color: 'coral', shape: 'circle', number: 3 },
              { color: 'mint', shape: 'triangle', number: 4 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'PASS',
            hand: [
              { color: 'coral', shape: 'square', number: 5 },
              { color: 'mint', shape: 'triangle', number: 1 },
              { color: 'blue', shape: 'circle', number: 2 },
              { color: 'yellow', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'circle', number: 2 },
              { color: 'coral', shape: 'triangle', number: 5 },
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'circle', number: 2 },
            ],
          },
        ],
      },
      {
        puzzleNumber: 10,
        id: 'cryptichand-010',
        clue: 'Cross the ends, join the middle, and end with nothing.',
        hiddenRuleText: '(C1 * C4) + C2 + C3 divisible by 10.',
        ruleKey: 'outer_product_plus_inner_sum_mod_10',
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'circle', number: 2 },
          { color: 'yellow', shape: 'square', number: 1 },
          { color: 'blue', shape: 'triangle', number: 3 },
          { color: 'coral', shape: 'circle', number: 3 },
        ],
        targets: [
          {
            id: 'hand-1',
            expected: 'PASS',
            hand: [
              { color: 'blue', shape: 'triangle', number: 4 },
              { color: 'mint', shape: 'circle', number: 5 },
              { color: 'coral', shape: 'square', number: 5 },
              { color: 'yellow', shape: 'triangle', number: 5 },
            ],
          },
          {
            id: 'hand-2',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'coral', shape: 'triangle', number: 3 },
              { color: 'yellow', shape: 'circle', number: 1 },
              { color: 'blue', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-3',
            expected: 'PASS',
            hand: [
              { color: 'yellow', shape: 'circle', number: 1 },
              { color: 'blue', shape: 'square', number: 4 },
              { color: 'mint', shape: 'triangle', number: 1 },
              { color: 'coral', shape: 'square', number: 5 },
            ],
          },
          {
            id: 'hand-4',
            expected: 'FAIL',
            hand: [
              { color: 'coral', shape: 'triangle', number: 2 },
              { color: 'mint', shape: 'circle', number: 2 },
              { color: 'blue', shape: 'square', number: 1 },
              { color: 'yellow', shape: 'circle', number: 4 },
            ],
          },
          {
            id: 'hand-5',
            expected: 'FAIL',
            hand: [
              { color: 'mint', shape: 'circle', number: 5 },
              { color: 'yellow', shape: 'square', number: 2 },
              { color: 'coral', shape: 'triangle', number: 2 },
              { color: 'blue', shape: 'circle', number: 5 },
            ],
          },
        ],
      },
    ];

    const parsed = parseStoredPuzzleList(rawPuzzles);
    assert.equal(parsed.length, 10);

    for (const puzzle of parsed) {
      assert.equal(canEvaluateStoredPuzzle(puzzle), true);
      assert.equal(
        evaluateStoredPuzzle(puzzle, puzzle.initialLabHand),
        true,
        `${puzzle.id} initialLabHand should PASS`
      );
      for (const target of puzzle.targets) {
        const expected = target.expected === 'PASS';
        assert.equal(
          evaluateStoredPuzzle(puzzle, target.hand),
          expected,
          `${puzzle.id} ${target.id} should be ${target.expected}`
        );
      }
    }
  });

  await it('supports declarative rule_machine JSON expressions without ruleKey', () => {
    const parsed = parseStoredPuzzleList([
      {
        puzzleNumber: 11,
        id: 'cryptichand-011',
        clue: 'Distinct numbers summing to a prime.',
        hiddenRuleText: 'Distinct numbers and prime sum.',
        rule_machine: {
          op: 'and',
          args: [
            {
              op: 'eq',
              left: { op: 'distinct_count', field: 'number' },
              right: 4,
            },
            {
              op: 'is_prime',
              arg: { op: 'sum', field: 'number' },
            },
          ],
        },
        activeColors: ['mint', 'yellow', 'blue', 'coral'],
        initialLabHand: [
          { color: 'mint', shape: 'square', number: 1 },
          { color: 'yellow', shape: 'circle', number: 2 },
          { color: 'blue', shape: 'triangle', number: 3 },
          { color: 'coral', shape: 'square', number: 5 },
        ],
        targets: [
          {
            id: 'hand-1',
            hand: [
              { color: 'mint', shape: 'square', number: 1 },
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'blue', shape: 'triangle', number: 3 },
              { color: 'coral', shape: 'square', number: 5 },
            ],
          },
          {
            id: 'hand-2',
            hand: [
              { color: 'mint', shape: 'square', number: 1 },
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'blue', shape: 'triangle', number: 4 },
              { color: 'coral', shape: 'square', number: 5 },
            ],
          },
          {
            id: 'hand-3',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'circle', number: 2 },
              { color: 'blue', shape: 'triangle', number: 3 },
              { color: 'coral', shape: 'square', number: 4 },
            ],
          },
          {
            id: 'hand-4',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'circle', number: 5 },
              { color: 'blue', shape: 'triangle', number: 1 },
              { color: 'coral', shape: 'square', number: 3 },
            ],
          },
          {
            id: 'hand-5',
            hand: [
              { color: 'mint', shape: 'square', number: 2 },
              { color: 'yellow', shape: 'circle', number: 3 },
              { color: 'blue', shape: 'triangle', number: 4 },
              { color: 'coral', shape: 'square', number: 5 },
            ],
          },
        ],
      },
    ]);

    assert.equal(parsed.length, 1);
    const puzzle = parsed[0]!;
    assert.equal(canEvaluateStoredPuzzle(puzzle), true);
    assert.equal(evaluateStoredPuzzle(puzzle, puzzle.targets[0].hand), true);
    assert.equal(evaluateStoredPuzzle(puzzle, puzzle.targets[1].hand), false);
    assert.equal(evaluateStoredPuzzle(puzzle, puzzle.targets[2].hand), false);
    assert.equal(evaluateStoredPuzzle(puzzle, puzzle.targets[3].hand), true);
    assert.equal(evaluateStoredPuzzle(puzzle, puzzle.targets[4].hand), false);

    // Also test adjacent_step_of_one expressed via ruleMachine directly
    const stepRule = {
      op: 'all_adjacent',
      where: {
        op: 'eq',
        left: {
          op: 'abs_diff',
          left: { var: 'current', field: 'number' },
          right: { var: 'next', field: 'number' },
        },
        right: 1,
      },
    };
    assert.equal(
      evaluateRuleMachine(stepRule, [
        { color: 'mint', shape: 'circle', number: 2 },
        { color: 'yellow', shape: 'square', number: 3 },
        { color: 'blue', shape: 'triangle', number: 2 },
        { color: 'coral', shape: 'circle', number: 1 },
      ]),
      true
    );
    assert.equal(
      evaluateRuleMachine(stepRule, [
        { color: 'mint', shape: 'circle', number: 1 },
        { color: 'yellow', shape: 'square', number: 3 },
        { color: 'blue', shape: 'triangle', number: 4 },
        { color: 'coral', shape: 'circle', number: 5 },
      ]),
      false
    );
  });
});
