import type { ScoreBreakdown } from './types';

export const MAX_SCORE = 1000;
const SCORE_CURVE_SCALE = 800;

export const calculateScore = (
  attempts: number,
  hints: number,
  timeSeconds: number
): ScoreBreakdown => {
  const safeAttempts = Math.max(1, Math.floor(attempts));
  const safeHints = Math.max(0, Math.floor(hints));
  const safeTimeSeconds = Math.max(0, Math.floor(timeSeconds));

  const attemptPenalty = (safeAttempts - 1) * 150;
  const hintPenalty = safeHints * 50;
  const exactTimePenalty = 10 * Math.sqrt(safeTimeSeconds);
  const timePenalty = Math.round(exactTimePenalty);
  const rawPenalty = attemptPenalty + hintPenalty + exactTimePenalty;
  const totalScore = Math.max(
    1,
    Math.min(
      MAX_SCORE,
      Math.ceil(MAX_SCORE * (SCORE_CURVE_SCALE / (SCORE_CURVE_SCALE + rawPenalty)))
    )
  );
  const efficiencyRankScore = 2 * safeAttempts + safeHints;

  return {
    attempts: safeAttempts,
    hints: safeHints,
    timeSeconds: safeTimeSeconds,
    attemptPenalty,
    hintPenalty,
    timePenalty,
    totalScore,
    efficiencyRankScore,
  };
};

export const formatDuration = (totalSeconds: number): string => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};
