import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  ApiErrorResponse,
  CheckHandResponse,
  GameStateResponse,
  MarkGuideSeenResponse,
  SaveGameStateResponse,
  ShareCommentResponse,
  SubmitAnswersResponse,
} from '../../shared/api';
import { calculateScore, formatDuration } from '../../shared/scoring';
import type {
  DailyProgressState,
  HandChoice,
  LeaderboardEntry,
} from '../../shared/types';
import {
  parseDailyProgressState,
  parseHand,
  parseLeaderboardList,
} from '../../shared/validation';
import {
  countStoredPuzzleCorrectTargets,
  evaluateStoredPuzzleHand,
  getPuzzleForPost,
  toClientPuzzle,
} from '../core/puzzleStore';

export const api = new Hono();

const getPlayerDisplayName = (username: string | null): string => {
  if (!username) {
    return 'You';
  }
  return username.startsWith('u/') ? username : `u/${username}`;
};

const getProgressKey = (
  postId: string,
  puzzleId: string,
  username: string
): string => `cryptichand:v5:${postId}:${puzzleId}:progress:${username}`;

const getVerifiedSolveKey = (
  postId: string,
  puzzleId: string,
  username: string
): string => `cryptichand:v5:${postId}:${puzzleId}:verified_solve:${username}`;

const getLeaderboardHashKey = (postId: string, puzzleId: string): string =>
  `cryptichand:v5:${postId}:${puzzleId}:leaderboard_hash`;

const getGuideSeenKey = (username: string): string =>
  `cryptichand:user:${username}:has_seen_guide`;

const getSharedCommentKey = (postId: string, username: string): string =>
  `cryptichand:v5:${postId}:shared_comment:${username}`;

const loadLeaderboard = async (
  postId: string,
  puzzleId: string
): Promise<LeaderboardEntry[]> => {
  const rawMap = await redis.hGetAll(getLeaderboardHashKey(postId, puzzleId));
  const rawEntries: unknown[] = [];
  for (const rawJson of Object.values(rawMap)) {
    try {
      rawEntries.push(JSON.parse(rawJson));
    } catch {
      // Ignore malformed entry
    }
  }
  return parseLeaderboardList(rawEntries);
};

const annotateCurrentUser = (
  entries: readonly LeaderboardEntry[],
  username: string | null
): LeaderboardEntry[] => {
  if (!username) return [...entries];
  const currentId = `player-${username}`;
  return entries.map((entry) => ({
    ...entry,
    isCurrentUser: entry.id === currentId,
  }));
};

api.get('/game/state', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [rawUsername, puzzle] = await Promise.all([
      reddit.getCurrentUsername(),
      getPuzzleForPost(postId, context.postData),
    ]);
    const username =
      rawUsername && rawUsername !== 'anonymous' ? rawUsername : null;

    const leaderboard = await loadLeaderboard(postId, puzzle.id);

    let progress: DailyProgressState | null = null;
    let hasSeenGuide = false;
    let hasSharedComment = false;

    if (username) {
      const progressKey = getProgressKey(postId, puzzle.id, username);
      const [rawProgress, rawGuideSeen, rawSharedComment] = await Promise.all([
        redis.get(progressKey),
        redis.get(getGuideSeenKey(username)),
        redis.get(getSharedCommentKey(postId, username)),
      ]);

      hasSeenGuide = rawGuideSeen === 'true';
      hasSharedComment = rawSharedComment === 'true';

      if (rawProgress) {
        try {
          progress = parseDailyProgressState(JSON.parse(rawProgress));
        } catch {
          progress = null;
        }
      }
    }

    return c.json<GameStateResponse>({
      type: 'game-state',
      postId,
      puzzle: toClientPuzzle(puzzle),
      hiddenRuleText: progress?.solved ? puzzle.hiddenRuleText : null,
      username: getPlayerDisplayName(username),
      hasSeenGuide,
      hasSharedComment,
      progress,
      leaderboard: annotateCurrentUser(leaderboard, username),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load game state';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/game/check-hand', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const body: unknown = await c.req.json();
    if (typeof body !== 'object' || body === null || !('hand' in body)) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Invalid request body' },
        400
      );
    }

    const hand = parseHand(body.hand);
    if (!hand) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Invalid 4-card hand' },
        400
      );
    }

    const puzzle = await getPuzzleForPost(postId, context.postData);
    const passed = evaluateStoredPuzzleHand(puzzle, hand);

    return c.json<CheckHandResponse>({
      type: 'check-hand',
      passed,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to check hand';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/game/submit', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const body: unknown = await c.req.json();
    if (
      typeof body !== 'object' ||
      body === null ||
      !('selections' in body) ||
      typeof body.selections !== 'object' ||
      body.selections === null ||
      Array.isArray(body.selections)
    ) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Invalid selections payload' },
        400
      );
    }

    const selections: Record<string, HandChoice | null> = {};
    for (const [key, val] of Object.entries(body.selections)) {
      if (val === 'PASS' || val === 'FAIL') {
        selections[key] = val;
      } else {
        selections[key] = null;
      }
    }

    const [rawUsername, puzzle] = await Promise.all([
      reddit.getCurrentUsername(),
      getPuzzleForPost(postId, context.postData),
    ]);
    const correctCount = countStoredPuzzleCorrectTargets(puzzle, selections);
    const solved = correctCount === puzzle.targets.length;

    const username =
      rawUsername && rawUsername !== 'anonymous' ? rawUsername : null;
    if (solved && username) {
      await redis.set(getVerifiedSolveKey(postId, puzzle.id, username), 'true');
    }

    return c.json<SubmitAnswersResponse>({
      type: 'submit-answers',
      correctCount,
      solved,
      hiddenRuleText: solved ? puzzle.hiddenRuleText : null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to submit answers';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/game/state', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const body: unknown = await c.req.json();
    if (typeof body !== 'object' || body === null || !('progress' in body)) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Invalid request body' },
        400
      );
    }

    const progress = parseDailyProgressState(body.progress);
    if (!progress) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Invalid progress payload' },
        400
      );
    }

    const [rawUsername, puzzle] = await Promise.all([
      reddit.getCurrentUsername(),
      getPuzzleForPost(postId, context.postData),
    ]);
    const username =
      rawUsername && rawUsername !== 'anonymous' ? rawUsername : null;

    if (!username) {
      const leaderboard = await loadLeaderboard(postId, puzzle.id);
      return c.json<SaveGameStateResponse>({
        type: 'save-game-state',
        ok: true,
        leaderboard,
      });
    }

    const isVerifiedSolved =
      (await redis.get(getVerifiedSolveKey(postId, puzzle.id, username))) ===
      'true';
    const verifiedSolved = progress.solved && isVerifiedSolved;
    const serverSolvedScore = verifiedSolved
      ? calculateScore(
          progress.attempts,
          progress.hints,
          progress.elapsedSeconds
        )
      : null;

    const sanitizedProgress: DailyProgressState = {
      ...progress,
      puzzleId: puzzle.id,
      playerName: getPlayerDisplayName(username),
      solved: verifiedSolved,
      solvedScore: serverSolvedScore,
    };

    const progressKey = getProgressKey(postId, puzzle.id, username);
    await redis.set(progressKey, JSON.stringify(sanitizedProgress));

    if (verifiedSolved && serverSolvedScore) {
      const updatedEntry: LeaderboardEntry = {
        id: `player-${username}`,
        playerName: getPlayerDisplayName(username),
        attempts: serverSolvedScore.attempts,
        hints: serverSolvedScore.hints,
        timeSeconds: serverSolvedScore.timeSeconds,
        totalScore: serverSolvedScore.totalScore,
        efficiencyRankScore: serverSolvedScore.efficiencyRankScore,
      };

      await redis.hSet(getLeaderboardHashKey(postId, puzzle.id), {
        [username]: JSON.stringify(updatedEntry),
      });
    }

    const leaderboard = await loadLeaderboard(postId, puzzle.id);

    return c.json<SaveGameStateResponse>({
      type: 'save-game-state',
      ok: true,
      leaderboard: annotateCurrentUser(leaderboard, username),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to save game state';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/game/guide-seen', async (c) => {
  try {
    const rawUsername = await reddit.getCurrentUsername();
    if (rawUsername && rawUsername !== 'anonymous') {
      await redis.set(getGuideSeenKey(rawUsername), 'true');
    }

    return c.json<MarkGuideSeenResponse>({
      type: 'guide-seen',
      ok: true,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update guide status';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/game/share-comment', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [rawUsername, puzzle] = await Promise.all([
      reddit.getCurrentUsername(),
      getPuzzleForPost(postId, context.postData),
    ]);
    const username =
      rawUsername && rawUsername !== 'anonymous' ? rawUsername : null;
    if (!username) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Sign in to Reddit to post a comment' },
        401
      );
    }

    const sharedKey = getSharedCommentKey(postId, username);
    const alreadyShared = (await redis.get(sharedKey)) === 'true';

    if (alreadyShared) {
      return c.json<ShareCommentResponse>({
        type: 'share-comment',
        ok: true,
        alreadyShared: true,
        commentId: '',
      });
    }

    const rawProgress = await redis.get(
      getProgressKey(postId, puzzle.id, username)
    );
    const savedProgress = rawProgress
      ? parseDailyProgressState(JSON.parse(rawProgress))
      : null;

    if (!savedProgress?.solved || !savedProgress.solvedScore) {
      return c.json<ApiErrorResponse>(
        { status: 'error', message: 'Solve the puzzle before sharing your score' },
        400
      );
    }

    const { totalScore, attempts, hints, timeSeconds } =
      savedProgress.solvedScore;

    const userCommentText = [
      `**${puzzle.title}**`,
      '',
      `- **Score:** ${totalScore} / 1000`,
      `- **Attempts:** ${attempts} | **Hands Tested:** ${hints} | **Time:** ${formatDuration(timeSeconds)}`,
    ].join('\n');

    const comment = await reddit.submitComment({
      id: postId,
      text: userCommentText,
      runAs: 'USER',
    });
    await redis.set(sharedKey, 'true');

    return c.json<ShareCommentResponse>({
      type: 'share-comment',
      ok: true,
      alreadyShared: false,
      commentId: comment.id,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to post comment';
    return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
  }
});
