import { formatDuration } from '../../shared/scoring';
import type { ScoreBreakdown } from '../../shared/types';

type VictoryScreenProps = {
  puzzleTitle: string;
  clue: string;
  hiddenRuleText: string;
  score: ScoreBreakdown;
  betterThanPercent: number | null;
  sharing: boolean;
  hasSharedComment: boolean;
  onViewLeaderboards: () => void;
  onShareResult: () => void;
  onBackToLab: () => void;
};

export const VictoryScreen = ({
  puzzleTitle,
  clue,
  hiddenRuleText,
  score,
  betterThanPercent,
  sharing,
  hasSharedComment,
  onViewLeaderboards,
  onShareResult,
  onBackToLab,
}: VictoryScreenProps) => {
  return (
    <div className="flex-1 flex flex-col justify-between px-4 py-4 gap-3 animate-victory-in">
      <div className="flex flex-col gap-3">
        {/* Header */}
        <div className="flex flex-col items-center text-center gap-1 pt-0.5">
          <div className="inline-flex items-center gap-1.5 tactile-border tactile-shadow-sm bg-[#80E3BF] rounded-full px-4 py-1">
            <span className="font-display text-[13px] font-bold text-[#141619] uppercase tracking-wider">
              {puzzleTitle}
            </span>
          </div>
          <h1 className="font-display text-[30px] font-extrabold text-[#141619] leading-tight mt-0.5">
            PUZZLE SOLVED!
          </h1>
          <p className="font-body text-[12px] font-semibold text-[#141619]/70 max-w-[290px]">
            {clue}
          </p>
        </div>

        {/* Hidden Rule Reveal Card */}
        <div className="tactile-border tactile-shadow-sm bg-[#FDF2D1] rounded-2xl p-3 text-center">
          <p className="font-display text-[11px] font-bold uppercase tracking-widest text-[#141619]/65 mb-0.5">
            The Hidden Rule
          </p>
          <p className="font-body text-[13.5px] font-bold text-[#141619] leading-snug">
            {hiddenRuleText}
          </p>
        </div>

        {/* Overall Score Card (1000-point smooth scale) */}
        <div className="tactile-border tactile-shadow bg-[#A29BFE] rounded-2xl px-4 py-4 text-center flex flex-col items-center">
          <span className="font-display text-[12px] font-bold uppercase tracking-widest text-[#141619]/80">
            Overall Score
          </span>
          <span className="font-display text-[48px] font-bold leading-none text-[#FFFFFF] card-digit-outline mt-1">
            {score.totalScore}
          </span>
          <span className="font-body text-[12px] font-bold text-[#141619]/80 mt-1.5">
            {betterThanPercent !== null
              ? `Out of 1,000 pts · Better than ${betterThanPercent}% of players`
              : 'Out of 1,000 pts · First solver today!'}
          </span>
        </div>

        {/* 3-Tile Stat Breakdown (Attempts, Hints, Time shown separately) */}
        <div className="grid grid-cols-3 gap-2">
          <div className="tactile-border tactile-shadow-sm bg-[#FFEB80] rounded-2xl p-2.5 flex flex-col items-center text-center">
            <span className="font-body text-[10px] font-bold uppercase tracking-wide text-[#141619]/75">
              Attempts
            </span>
            <span className="font-display text-[24px] font-bold text-[#141619] leading-tight mt-0.5">
              {score.attempts}
            </span>
          </div>

          <div className="tactile-border tactile-shadow-sm bg-[#94CFFF] rounded-2xl p-2.5 flex flex-col items-center text-center">
            <span className="font-body text-[10px] font-bold uppercase tracking-wide text-[#141619]/75">
              Tested
            </span>
            <span className="font-display text-[24px] font-bold text-[#141619] leading-tight mt-0.5">
              {score.hints}
            </span>
          </div>

          <div className="tactile-border tactile-shadow-sm bg-[#80E3BF] rounded-2xl p-2.5 flex flex-col items-center text-center">
            <span className="font-body text-[10px] font-bold uppercase tracking-wide text-[#141619]/75">
              Time
            </span>
            <span className="font-display text-[21px] font-bold text-[#141619] leading-tight mt-1">
              {formatDuration(score.timeSeconds)}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2.5 pt-1">
        <button
          type="button"
          onClick={onViewLeaderboards}
          className="tactile-button w-full bg-[#FFEB80] hover:bg-[#FCE364] rounded-[16px] py-3 px-5 font-display text-[18px] font-bold text-[#141619] cursor-pointer flex items-center justify-center gap-2"
        >
          <span>View Leaderboards</span>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#141619"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={sharing}
            onClick={onShareResult}
            className="tactile-button flex-1 bg-[#80E3BF] hover:bg-[#6ADAB1] rounded-[16px] py-2.5 px-4 font-display text-[16px] font-bold text-[#141619] cursor-pointer"
          >
            {sharing
              ? 'Posting...'
              : hasSharedComment
                ? 'Copy Result'
                : 'Share Result'}
          </button>
          <button
            type="button"
            onClick={onBackToLab}
            className="tactile-button bg-[#FFFFFF] hover:bg-[#FDF2D1] rounded-[16px] py-2.5 px-4 font-display text-[15px] font-bold text-[#141619] cursor-pointer"
          >
            Review Lab
          </button>
        </div>
      </div>
    </div>
  );
};
