import { context } from '@devvit/web/client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { calculateBetterThanPercent } from '../../shared/leaderboard';
import {
  countCorrectTargets,
  createInitialProgress,
  cycleColor,
  cycleNumber,
  cycleShape,
  DAILY_PUZZLE,
  serializeHand,
  updateCardInHand,
} from '../../shared/puzzle';
import { calculateScore, formatDuration } from '../../shared/scoring';
import type {
  ClientPuzzle,
  DailyProgressState,
  HandChoice,
  LeaderboardEntry,
  ScreenId,
  TestedHandEntry,
} from '../../shared/types';
import {
  parseClientPuzzle,
  parseDailyProgressState,
  parseLeaderboardList,
} from '../../shared/validation';
import { notifyToast } from '../utils/toast';

const STORAGE_KEY_PREFIX = 'cryptichand:progress:v4:';
const SHARED_COMMENT_KEY_PREFIX = 'cryptichand:shared:v1:';
const GLOBAL_GUIDE_SEEN_KEY = 'cryptichand:global:has_seen_guide:v1';

const getStorageKey = (postId: string | null, puzzleId: string): string =>
  `${STORAGE_KEY_PREFIX}${postId ?? 'local'}:${puzzleId}`;

const getSharedKey = (postId: string | null, puzzleId: string): string =>
  `${SHARED_COMMENT_KEY_PREFIX}${postId ?? 'local'}:${puzzleId}`;

const hasLocalSharedComment = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
};

const saveLocalSharedComment = (key: string): void => {
  try {
    window.localStorage.setItem(key, 'true');
  } catch {
    // Ignore storage errors
  }
};

const hasLocalSeenGuide = (): boolean => {
  try {
    return window.localStorage.getItem(GLOBAL_GUIDE_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
};

const saveLocalSeenGuide = (): void => {
  try {
    window.localStorage.setItem(GLOBAL_GUIDE_SEEN_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
};

const loadLocalProgress = (storageKey: string): DailyProgressState | null => {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    return parseDailyProgressState(JSON.parse(raw));
  } catch {
    return null;
  }
};

const saveLocalProgress = (
  storageKey: string,
  state: DailyProgressState
): void => {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
};

const parseServerGameState = (
  raw: unknown
): {
  postId: string;
  puzzle: ClientPuzzle | null;
  hiddenRuleText: string | null;
  username: string;
  hasSeenGuide: boolean;
  hasSharedComment: boolean;
  progress: DailyProgressState | null;
  leaderboard: LeaderboardEntry[];
} | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  if (!('type' in raw) || raw.type !== 'game-state') return null;

  const postId =
    'postId' in raw && typeof raw.postId === 'string' ? raw.postId : '';
  const puzzle = 'puzzle' in raw ? parseClientPuzzle(raw.puzzle) : null;
  const hiddenRuleText =
    'hiddenRuleText' in raw && typeof raw.hiddenRuleText === 'string'
      ? raw.hiddenRuleText
      : null;
  const username =
    'username' in raw && typeof raw.username === 'string'
      ? raw.username
      : 'You';
  const hasSeenGuide =
    'hasSeenGuide' in raw && typeof raw.hasSeenGuide === 'boolean'
      ? raw.hasSeenGuide
      : false;
  const hasSharedComment =
    'hasSharedComment' in raw && typeof raw.hasSharedComment === 'boolean'
      ? raw.hasSharedComment
      : false;
  const progress =
    'progress' in raw ? parseDailyProgressState(raw.progress) : null;
  const leaderboard =
    'leaderboard' in raw ? parseLeaderboardList(raw.leaderboard) : [];

  return {
    postId,
    puzzle,
    hiddenRuleText,
    username,
    hasSeenGuide,
    hasSharedComment,
    progress,
    leaderboard,
  };
};

const parseServerSaveResponse = (
  raw: unknown
): { leaderboard: LeaderboardEntry[] } | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  if (!('type' in raw) || raw.type !== 'save-game-state') return null;
  const leaderboard =
    'leaderboard' in raw ? parseLeaderboardList(raw.leaderboard) : [];
  return { leaderboard };
};

const parseCheckHandResponse = (raw: unknown): { passed: boolean } | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  if (
    !('type' in raw) ||
    raw.type !== 'check-hand' ||
    !('passed' in raw) ||
    typeof raw.passed !== 'boolean'
  ) {
    return null;
  }
  return { passed: raw.passed };
};

const parseSubmitAnswersResponse = (
  raw: unknown
): {
  correctCount: number;
  solved: boolean;
  hiddenRuleText: string | null;
} | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  if (
    !('type' in raw) ||
    raw.type !== 'submit-answers' ||
    !('correctCount' in raw) ||
    typeof raw.correctCount !== 'number' ||
    !('solved' in raw) ||
    typeof raw.solved !== 'boolean'
  ) {
    return null;
  }
  const hiddenRuleText =
    'hiddenRuleText' in raw && typeof raw.hiddenRuleText === 'string'
      ? raw.hiddenRuleText
      : null;
  return {
    correctCount: raw.correctCount,
    solved: raw.solved,
    hiddenRuleText,
  };
};

const copyTextToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

const parseShareCommentResponse = (
  raw: unknown
): { alreadyShared: boolean } | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  if (!('type' in raw) || raw.type !== 'share-comment') return null;
  const alreadyShared =
    'alreadyShared' in raw && typeof raw.alreadyShared === 'boolean'
      ? raw.alreadyShared
      : false;
  return { alreadyShared };
};

const createFallbackClientPuzzle = (): ClientPuzzle => {
  const rawTitle = context?.postData?.title;
  const rawClue = context?.postData?.clue;
  const rawNumber = context?.postData?.puzzleNumber;
  const rawId = context?.postData?.puzzleId;

  return {
    id:
      typeof rawId === 'string' && rawId.trim().length > 0
        ? rawId
        : DAILY_PUZZLE.id,
    puzzleNumber:
      typeof rawNumber === 'number' ? rawNumber : DAILY_PUZZLE.puzzleNumber,
    title:
      typeof rawTitle === 'string' && rawTitle.trim().length > 0
        ? rawTitle
        : DAILY_PUZZLE.title,
    clue:
      typeof rawClue === 'string' && rawClue.trim().length > 0
        ? rawClue
        : DAILY_PUZZLE.clue,
    activeColors: DAILY_PUZZLE.activeColors,
    initialLabHand: DAILY_PUZZLE.initialLabHand,
    targets: DAILY_PUZZLE.targets,
  };
};

export const useCipherGame = () => {
  const [clientPuzzle, setClientPuzzle] = useState<ClientPuzzle>(() =>
    createFallbackClientPuzzle()
  );
  const [hiddenRuleText, setHiddenRuleText] = useState<string | null>(null);
  const [postId, setPostId] = useState<string | null>(() =>
    typeof context?.postId === 'string' ? context.postId : null
  );

  const storageKey = getStorageKey(postId, clientPuzzle.id);

  const [progress, setProgress] = useState<DailyProgressState>(() => {
    const initialKey = getStorageKey(
      typeof context?.postId === 'string' ? context.postId : null,
      clientPuzzle.id
    );
    const local = loadLocalProgress(initialKey);
    return local ?? createInitialProgress(clientPuzzle, 'You', true);
  });

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isHydrating, setIsHydrating] = useState<boolean>(
    () => typeof context?.postId === 'string' && context.postId.length > 0
  );
  const [screen, setScreen] = useState<ScreenId>(() =>
    progress.solved ? 'victory' : 'lab'
  );
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('lab');
  const [timerHidden, setTimerHidden] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guidePausesTimer, setGuidePausesTimer] = useState(false);
  const [hasSharedComment, setHasSharedComment] = useState<boolean>(() =>
    hasLocalSharedComment(
      getSharedKey(
        typeof context?.postId === 'string' ? context.postId : null,
        clientPuzzle.id
      )
    )
  );
  const [sharingResult, setSharingResult] = useState(false);
  const [checkingHand, setCheckingHand] = useState(false);
  const [submittingAnswers, setSubmittingAnswers] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const puzzle = useMemo(
    () => ({
      ...clientPuzzle,
      hiddenRuleText: hiddenRuleText ?? '',
    }),
    [clientPuzzle, hiddenRuleText]
  );

  const showInAppToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const persistRemote = useCallback(
    async (nextState: DailyProgressState, activePostId: string | null) => {
      if (!activePostId) return;
      try {
        const res = await fetch('/api/game/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ progress: nextState }),
        });
        if (!res.ok) return;
        const json: unknown = await res.json();
        const parsed = parseServerSaveResponse(json);
        if (parsed && parsed.leaderboard.length > 0) {
          setLeaderboard(parsed.leaderboard);
        }
      } catch {
        // Local storage already persisted; ignore offline/standalone fetch errors
      }
    },
    []
  );

  // Hydrate puzzle + state from server once on mount
  useEffect(() => {
    let cancelled = false;
    const fallbackKey = getStorageKey(postId, clientPuzzle.id);
    const fallbackLocal = loadLocalProgress(fallbackKey);

    const hydrate = async () => {
      try {
        const res = await fetch('/api/game/state');
        if (!res.ok) {
          if (!cancelled && !hasLocalSeenGuide() && !fallbackLocal?.solved) {
            setGuidePausesTimer(true);
            setGuideOpen(true);
          }
          return;
        }
        const json: unknown = await res.json();
        const serverData = parseServerGameState(json);
        if (!serverData || cancelled) return;

        const resolvedPostId = serverData.postId || null;
        setPostId(resolvedPostId);

        const resolvedPuzzle = serverData.puzzle ?? clientPuzzle;
        if (serverData.puzzle) {
          setClientPuzzle(serverData.puzzle);
          document.title = serverData.puzzle.title;
        }
        if (serverData.hiddenRuleText) {
          setHiddenRuleText(serverData.hiddenRuleText);
        }
        if (serverData.leaderboard.length > 0) {
          setLeaderboard(serverData.leaderboard);
        }

        const resolvedStorageKey = getStorageKey(
          resolvedPostId,
          resolvedPuzzle.id
        );
        const resolvedSharedKey = getSharedKey(
          resolvedPostId,
          resolvedPuzzle.id
        );
        if (
          serverData.hasSharedComment ||
          hasLocalSharedComment(resolvedSharedKey)
        ) {
          setHasSharedComment(true);
          saveLocalSharedComment(resolvedSharedKey);
        }
        const localForPost = loadLocalProgress(resolvedStorageKey);
        const resolvedProgress =
          serverData.progress ??
          localForPost ??
          createInitialProgress(resolvedPuzzle, serverData.username, true);

        const mergedElapsed =
          !resolvedProgress.solved && localForPost
            ? Math.max(
                resolvedProgress.elapsedSeconds,
                localForPost.elapsedSeconds
              )
            : resolvedProgress.elapsedSeconds;

        const mergedProgress: DailyProgressState = {
          ...resolvedProgress,
          playerName: serverData.username,
          elapsedSeconds: mergedElapsed,
        };
        setProgress(mergedProgress);
        saveLocalProgress(resolvedStorageKey, mergedProgress);

        if (mergedProgress.solved) {
          setScreen('victory');
        }

        if (serverData.hasSeenGuide) {
          saveLocalSeenGuide();
        } else if (hasLocalSeenGuide()) {
          void fetch('/api/game/guide-seen', { method: 'POST' }).catch(() => {});
        } else if (!mergedProgress.solved) {
          setGuidePausesTimer(true);
          setGuideOpen(true);
        }
      } catch {
        // Standalone browser mode without Devvit backend
        if (!cancelled && !hasLocalSeenGuide() && !fallbackLocal?.solved) {
          setGuidePausesTimer(true);
          setGuideOpen(true);
        }
      } finally {
        if (!cancelled) {
          setIsHydrating(false);
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
    // Run initial server hydration once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live timer (pauses while hydrating, when solved, or during the first-time auto-opened guide)
  useEffect(() => {
    if (isHydrating || progress.solved || (guideOpen && guidePausesTimer)) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setProgress((prev) => {
        if (prev.solved) return prev;
        const nextSeconds = prev.elapsedSeconds + 1;
        const next: DailyProgressState = {
          ...prev,
          elapsedSeconds: nextSeconds,
        };
        saveLocalProgress(storageKey, next);
        if (nextSeconds % 10 === 0) {
          void persistRemote(next, postId);
        }
        return next;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    guideOpen,
    guidePausesTimer,
    isHydrating,
    persistRemote,
    postId,
    progress.solved,
    storageKey,
  ]);

  const updateAndPersist = useCallback(
    (updater: (prev: DailyProgressState) => DailyProgressState) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveLocalProgress(storageKey, next);
        void persistRemote(next, postId);
        return next;
      });
    },
    [persistRemote, postId, storageKey]
  );

  const cycleCardColor = useCallback(
    (cardIndex: number) => {
      updateAndPersist((prev) => ({
        ...prev,
        labHand: updateCardInHand(prev.labHand, cardIndex, (card) => ({
          ...card,
          color: cycleColor(card.color, puzzle.activeColors),
        })),
        labCheckState: 'neutral',
      }));
    },
    [puzzle.activeColors, updateAndPersist]
  );

  const cycleCardShape = useCallback(
    (cardIndex: number) => {
      updateAndPersist((prev) => ({
        ...prev,
        labHand: updateCardInHand(prev.labHand, cardIndex, (card) => ({
          ...card,
          shape: cycleShape(card.shape),
        })),
        labCheckState: 'neutral',
      }));
    },
    [updateAndPersist]
  );

  const cycleCardNumber = useCallback(
    (cardIndex: number) => {
      updateAndPersist((prev) => ({
        ...prev,
        labHand: updateCardInHand(prev.labHand, cardIndex, (card) => ({
          ...card,
          number: cycleNumber(card.number),
        })),
        labCheckState: 'neutral',
      }));
    },
    [updateAndPersist]
  );

  const checkLabHand = useCallback(async () => {
    if (checkingHand) return;

    const handToCheck = progress.labHand;
    const handKey = serializeHand(handToCheck);
    const existing = progress.testedHands.find(
      (entry) => serializeHand(entry.hand) === handKey
    );

    if (existing) {
      if (progress.labCheckState === 'neutral') {
        notifyToast('Already tested — no points lost!', showInAppToast);
      }
      updateAndPersist((prev) => ({
        ...prev,
        labCheckState: existing.passed ? 'pass' : 'fail',
      }));
      return;
    }

    let passed: boolean;
    if (postId) {
      setCheckingHand(true);
      try {
        const res = await fetch('/api/game/check-hand', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hand: handToCheck }),
        });
        if (!res.ok) {
          notifyToast('Could not check hand — try again', showInAppToast);
          return;
        }
        const parsed = parseCheckHandResponse(await res.json());
        if (!parsed) {
          notifyToast('Invalid response checking hand', showInAppToast);
          return;
        }
        passed = parsed.passed;
      } catch {
        notifyToast('Connection error checking hand', showInAppToast);
        return;
      } finally {
        setCheckingHand(false);
      }
    } else {
      passed = DAILY_PUZZLE.evaluateHand(handToCheck);
    }

    updateAndPersist((prev) => {
      const stillMatches = serializeHand(prev.labHand) === handKey;
      const newEntry: TestedHandEntry = {
        id: `${Date.now()}-${prev.testedHands.length + 1}`,
        hand: handToCheck,
        passed,
        checkedAtSeconds: prev.elapsedSeconds,
      };

      return {
        ...prev,
        labCheckState: stillMatches
          ? passed
            ? 'pass'
            : 'fail'
          : prev.labCheckState,
        hints: prev.hints + 1,
        testedHands: [newEntry, ...prev.testedHands],
      };
    });
  }, [
    checkingHand,
    postId,
    progress.labCheckState,
    progress.labHand,
    progress.testedHands,
    showInAppToast,
    updateAndPersist,
  ]);

  const loadTestedHand = useCallback(
    (entry: TestedHandEntry) => {
      updateAndPersist((prev) => ({
        ...prev,
        labHand: entry.hand,
        labCheckState: entry.passed ? 'pass' : 'fail',
      }));
    },
    [updateAndPersist]
  );

  const selectTargetChoice = useCallback(
    (targetId: string, choice: HandChoice) => {
      updateAndPersist((prev) => {
        if (prev.solved) return prev;
        return {
          ...prev,
          solveSelections: {
            ...prev.solveSelections,
            [targetId]: choice,
          },
        };
      });
    },
    [updateAndPersist]
  );

  const completeFirstSolveWalkthrough = useCallback(() => {
    updateAndPersist((prev) => {
      if (prev.hasCompletedFirstSolveWalkthrough) return prev;
      return {
        ...prev,
        hasCompletedFirstSolveWalkthrough: true,
      };
    });
  }, [updateAndPersist]);

  const submitSolveAnswers = useCallback(async () => {
    if (progress.solved || submittingAnswers) return;
    const allMarked = puzzle.targets.every((target) => {
      const picked = progress.solveSelections[target.id];
      return picked === 'PASS' || picked === 'FAIL';
    });
    if (!allMarked) return;

    let correctCount: number;
    let isWin: boolean;
    let revealedRule: string | null;

    if (postId) {
      setSubmittingAnswers(true);
      try {
        const res = await fetch('/api/game/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ selections: progress.solveSelections }),
        });
        if (!res.ok) {
          notifyToast('Could not submit answers — try again', showInAppToast);
          return;
        }
        const parsed = parseSubmitAnswersResponse(await res.json());
        if (!parsed) {
          notifyToast('Invalid response submitting answers', showInAppToast);
          return;
        }
        correctCount = parsed.correctCount;
        isWin = parsed.solved;
        revealedRule = parsed.hiddenRuleText;
      } catch {
        notifyToast('Connection error submitting answers', showInAppToast);
        return;
      } finally {
        setSubmittingAnswers(false);
      }
    } else {
      correctCount = countCorrectTargets(DAILY_PUZZLE, progress.solveSelections);
      isWin = correctCount === puzzle.targets.length;
      revealedRule = isWin ? DAILY_PUZZLE.hiddenRuleText : null;
    }

    if (revealedRule) {
      setHiddenRuleText(revealedRule);
    }

    const nextAttempts = progress.attempts + 1;
    const nextProgress: DailyProgressState = isWin
      ? {
          ...progress,
          attempts: nextAttempts,
          hasCompletedFirstSolveWalkthrough: true,
          lastSolveCorrectCount: correctCount,
          solved: true,
          solvedScore: calculateScore(
            nextAttempts,
            progress.hints,
            progress.elapsedSeconds
          ),
        }
      : {
          ...progress,
          attempts: nextAttempts,
          hasCompletedFirstSolveWalkthrough: true,
          lastSolveCorrectCount: correctCount,
          solved: false,
          solvedScore: null,
        };

    setProgress(nextProgress);
    saveLocalProgress(storageKey, nextProgress);
    await persistRemote(nextProgress, postId);

    if (isWin) {
      setScreen('victory');
    }
  }, [
    persistRemote,
    postId,
    progress,
    puzzle.targets,
    showInAppToast,
    storageKey,
    submittingAnswers,
  ]);

  const openLeaderboard = useCallback(() => {
    setScreen((current) => {
      if (current !== 'leaderboard') {
        setPreviousScreen(current);
      }
      return 'leaderboard';
    });
  }, []);

  const closeLeaderboard = useCallback(() => {
    setScreen(previousScreen);
  }, [previousScreen]);

  const toggleTimerVisibility = useCallback(() => {
    setTimerHidden((prev) => !prev);
  }, []);

  const openGuide = useCallback(() => {
    setGuidePausesTimer(false);
    setGuideOpen(true);
  }, []);

  const closeGuide = useCallback(() => {
    setGuideOpen(false);
    setGuidePausesTimer(false);
    saveLocalSeenGuide();
    void fetch('/api/game/guide-seen', { method: 'POST' }).catch(() => {});
  }, []);

  const shareResult = useCallback(async () => {
    if (!progress.solvedScore || sharingResult) return;
    const score = progress.solvedScore;
    const summary = [
      puzzle.title,
      `Score: ${score.totalScore} / 1000`,
      `Attempts: ${score.attempts} | Hands Tested: ${score.hints}`,
      `Time: ${formatDuration(score.timeSeconds)}`,
    ].join('\n');

    const sharedKey = getSharedKey(postId, puzzle.id);

    // If already commented on this post (or running outside Reddit), copy to clipboard only
    if (hasSharedComment || !postId) {
      const copied = await copyTextToClipboard(summary);
      notifyToast(
        copied ? 'Result copied to clipboard!' : 'Clipboard unavailable here',
        showInAppToast
      );
      return;
    }

    setSharingResult(true);
    try {
      const res = await fetch('/api/game/share-comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          puzzleTitle: puzzle.title,
          score,
        }),
      });

      if (res.ok) {
        const parsed = parseShareCommentResponse(await res.json());
        setHasSharedComment(true);
        saveLocalSharedComment(sharedKey);

        if (parsed?.alreadyShared) {
          const copied = await copyTextToClipboard(summary);
          notifyToast(
            copied
              ? 'Already shared — copied to clipboard!'
              : 'Already shared to comments!',
            showInAppToast
          );
          return;
        }

        notifyToast('Result posted to comments!', showInAppToast);
        return;
      }

      const copied = await copyTextToClipboard(summary);
      notifyToast(
        copied
          ? 'Could not post comment — copied to clipboard!'
          : 'Could not post comment here',
        showInAppToast
      );
    } catch {
      const copied = await copyTextToClipboard(summary);
      notifyToast(
        copied ? 'Result copied to clipboard!' : 'Could not post comment here',
        showInAppToast
      );
    } finally {
      setSharingResult(false);
    }
  }, [
    hasSharedComment,
    postId,
    progress.solvedScore,
    puzzle.id,
    puzzle.title,
    sharingResult,
    showInAppToast,
  ]);

  // Merge local solved score into leaderboard when running standalone without server persistence
  const displayLeaderboard = useMemo((): LeaderboardEntry[] => {
    const alreadyPresent = leaderboard.some((entry) => entry.isCurrentUser);
    if (alreadyPresent || !progress.solved || !progress.solvedScore) {
      return leaderboard;
    }

    const currentUserEntry: LeaderboardEntry = {
      id: 'local-current-user',
      playerName: progress.playerName || 'You',
      attempts: progress.solvedScore.attempts,
      hints: progress.solvedScore.hints,
      timeSeconds: progress.solvedScore.timeSeconds,
      totalScore: progress.solvedScore.totalScore,
      efficiencyRankScore: progress.solvedScore.efficiencyRankScore,
      isCurrentUser: true,
    };

    return [...leaderboard, currentUserEntry];
  }, [leaderboard, progress.playerName, progress.solved, progress.solvedScore]);

  const betterThanPercent = useMemo(() => {
    if (!progress.solved || !progress.solvedScore) return null;
    return calculateBetterThanPercent(displayLeaderboard, progress.solvedScore);
  }, [displayLeaderboard, progress.solved, progress.solvedScore]);

  return {
    puzzle,
    progress,
    screen,
    setScreen,
    isHydrating,
    timerHidden,
    guideOpen,
    hasSharedComment,
    sharingResult,
    toastMessage,
    displayLeaderboard,
    betterThanPercent,
    cycleCardColor,
    cycleCardShape,
    cycleCardNumber,
    checkLabHand,
    loadTestedHand,
    selectTargetChoice,
    completeFirstSolveWalkthrough,
    submitSolveAnswers,
    openLeaderboard,
    closeLeaderboard,
    toggleTimerVisibility,
    openGuide,
    closeGuide,
    shareResult,
  } as const;
};
