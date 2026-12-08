import { useState } from 'react';
import type { HandChoice, PuzzleTarget } from '../../shared/types';
import { CARD_COLOR_LABEL } from '../utils/cardStyles';
import { PlayingCard } from './PlayingCard';
import { TopHud } from './TopHud';

const WALKTHROUGH_ROTATIONS = [-4, -1.5, 1.5, 4] as const;
const SOLVE_PASS_ACTIVE = '#6EE798';
const SOLVE_PASS_SELECTED = '#56D682';
const SOLVE_FAIL_ACTIVE = '#FF8080';
const SOLVE_FAIL_SELECTED = '#F56868';

type SolvePuzzleScreenProps = {
  clue: string;
  targets: readonly [
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
    PuzzleTarget,
  ];
  selections: Record<string, HandChoice | null>;
  hasCompletedFirstSolveWalkthrough: boolean;
  lastCorrectCount: number | null;
  hints: number;
  attempts: number;
  elapsedSeconds: number;
  timerHidden: boolean;
  solved: boolean;
  onToggleTimerVisibility: () => void;
  onOpenGuide: () => void;
  onOpenLeaderboard: () => void;
  onBackToLab: () => void;
  onSelectChoice: (targetId: string, choice: HandChoice) => void;
  onCompleteWalkthrough: () => void;
  onSubmitAnswers: () => void;
  onGoToVictory: () => void;
};

export const SolvePuzzleScreen = ({
  clue,
  targets,
  selections,
  hasCompletedFirstSolveWalkthrough,
  lastCorrectCount,
  hints,
  attempts,
  elapsedSeconds,
  timerHidden,
  solved,
  onToggleTimerVisibility,
  onOpenGuide,
  onOpenLeaderboard,
  onBackToLab,
  onSelectChoice,
  onCompleteWalkthrough,
  onSubmitAnswers,
  onGoToVictory,
}: SolvePuzzleScreenProps) => {
  const [stepIndex, setStepIndex] = useState<number>(() => {
    const firstUnanswered = targets.findIndex((target) => {
      const picked = selections[target.id];
      return picked !== 'PASS' && picked !== 'FAIL';
    });
    return firstUnanswered === -1 ? 0 : firstUnanswered;
  });

  const isLocked = solved;

  const allSelected = targets.every((target) => {
    const choice = selections[target.id];
    return choice === 'PASS' || choice === 'FAIL';
  });

  // First-time one-at-a-time walkthrough until all 5 hands are marked
  if (!hasCompletedFirstSolveWalkthrough || !allSelected) {
    const safeIndex = Math.max(0, Math.min(targets.length - 1, stepIndex));
    const currentTarget = targets[safeIndex] ?? targets[0];
    const currentChoice = selections[currentTarget.id] ?? null;

    const handlePickInWalkthrough = (choice: HandChoice) => {
      const nextSelections: Record<string, HandChoice | null> = {
        ...selections,
        [currentTarget.id]: choice,
      };
      onSelectChoice(currentTarget.id, choice);

      const willAllBeMarked = targets.every((target) => {
        const picked = nextSelections[target.id];
        return picked === 'PASS' || picked === 'FAIL';
      });

      if (willAllBeMarked) {
        onCompleteWalkthrough();
        return;
      }

      // Advance to the next unmarked hand (checking forward first, then wrapping)
      for (let offset = 1; offset < targets.length; offset += 1) {
        const candidateIdx = (safeIndex + offset) % targets.length;
        const candidate = targets[candidateIdx];
        if (candidate) {
          const picked = nextSelections[candidate.id];
          if (picked !== 'PASS' && picked !== 'FAIL') {
            setStepIndex(candidateIdx);
            return;
          }
        }
      }
    };

    return (
      <div className="flex-1 flex flex-col justify-between px-4 pt-3.5 pb-8 gap-2">
        {/* Top HUD + Back to Lab + Clue grouped tightly */}
        <div className="flex flex-col gap-2 w-full">
          <div className="flex flex-col gap-1">
            <TopHud
              hints={hints}
              attempts={attempts}
              elapsedSeconds={elapsedSeconds}
              timerHidden={timerHidden}
              onToggleTimerVisibility={onToggleTimerVisibility}
              onOpenGuide={onOpenGuide}
              onOpenLeaderboard={onOpenLeaderboard}
            />

            <div className="flex items-center justify-start w-full">
              <button
                type="button"
                onClick={onBackToLab}
                className="font-body text-[12px] font-semibold text-[#141619]/60 hover:text-[#141619] cursor-pointer inline-flex items-center gap-1 py-0.5 transition-colors"
              >
                <span aria-hidden="true">←</span>
                <span>Back to Lab</span>
              </button>
            </div>
          </div>

          <div className="w-full px-2 text-center">
            <p className="font-body text-[18px] sm:text-[19px] font-bold leading-[1.28] text-[#141619] max-w-[330px] mx-auto">
              {clue}
            </p>
          </div>
        </div>

        {/* Single Hand Card Display (above navigation circles) */}
        <div className="px-2 py-1 flex flex-col items-center gap-3">
          <p className="font-body text-[12px] font-bold uppercase tracking-wider text-[#141619]/65">
            Does this hand pass the rule?
          </p>

          <div
            className="flex items-center justify-center py-1 select-none"
            aria-label={`Target hand ${safeIndex + 1}`}
          >
            {currentTarget.hand.map((card, cardIdx) => (
              <div
                key={cardIdx}
                className={cardIdx === 0 ? '' : '-ml-3.5 sm:-ml-3'}
                style={{ zIndex: cardIdx + 1 }}
              >
                <PlayingCard
                  card={card}
                  size="lab"
                  rotationDeg={WALKTHROUGH_ROTATIONS[cardIdx] ?? 0}
                  zIndex={cardIdx + 1}
                  ariaLabel={`Card ${cardIdx + 1}: ${CARD_COLOR_LABEL[card.color]} ${card.shape} ${card.number}`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* 5-Step Progress Dots with Prev/Next Arrows (below cards, no shadow on circles) */}
        <div
          className="flex items-center justify-center gap-2"
          aria-label="Hand navigation"
        >
          <button
            type="button"
            disabled={safeIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            aria-label="Previous hand"
            className="w-8 h-8 rounded-full flex items-center justify-center font-display text-[16px] font-extrabold text-[#141619] cursor-pointer hover:bg-[#FDF2D1] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ‹
          </button>

          {targets.map((target, idx) => {
            const choice = selections[target.id];
            const isCurrent = idx === safeIndex;
            const bg =
              choice === 'PASS'
                ? SOLVE_PASS_ACTIVE
                : choice === 'FAIL'
                  ? SOLVE_FAIL_ACTIVE
                  : '#FFFFFF';

            return (
              <button
                key={target.id}
                type="button"
                onClick={() => setStepIndex(idx)}
                aria-label={`Go to hand ${idx + 1}`}
                aria-current={isCurrent ? 'step' : undefined}
                className="w-8 h-8 rounded-full font-display text-[13px] font-bold text-[#141619] flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                style={{
                  backgroundColor: bg,
                  border: '2.5px solid #141619',
                  boxShadow: isCurrent ? '0 0 0 3px #A29BFE' : 'none',
                  transform: isCurrent ? 'scale(1.06)' : 'none',
                }}
              >
                {idx + 1}
              </button>
            );
          })}

          <button
            type="button"
            disabled={safeIndex === targets.length - 1}
            onClick={() =>
              setStepIndex((prev) => Math.min(targets.length - 1, prev + 1))
            }
            aria-label="Next hand"
            className="w-8 h-8 rounded-full flex items-center justify-center font-display text-[16px] font-extrabold text-[#141619] cursor-pointer hover:bg-[#FDF2D1] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ›
          </button>
        </div>

        {/* One-at-a-Time Action Buttons (same 254px span as Check Hand + dropdown) */}
        <div className="w-[254px] mx-auto flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handlePickInWalkthrough('PASS')}
              aria-pressed={currentChoice === 'PASS'}
              className="tactile-button rounded-[14px] py-2.5 font-display text-[18px] font-extrabold text-[#141619] cursor-pointer"
              style={{
                backgroundColor:
                  currentChoice === 'PASS'
                    ? SOLVE_PASS_SELECTED
                    : SOLVE_PASS_ACTIVE,
              }}
            >
              PASS
            </button>

            <button
              type="button"
              onClick={() => handlePickInWalkthrough('FAIL')}
              aria-pressed={currentChoice === 'FAIL'}
              className="tactile-button rounded-[14px] py-2.5 font-display text-[18px] font-extrabold text-[#141619] cursor-pointer"
              style={{
                backgroundColor:
                  currentChoice === 'FAIL'
                    ? SOLVE_FAIL_SELECTED
                    : SOLVE_FAIL_ACTIVE,
              }}
            >
              FAIL
            </button>
          </div>

          {allSelected && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={onCompleteWalkthrough}
                className="font-display text-[13px] font-bold text-[#141619] underline cursor-pointer px-1"
              >
                Review all 5 →
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Subsequent view & pre-submit summary showing all 5 hands together
  return (
    <div className="flex-1 flex flex-col justify-between px-4 pt-3.5 pb-8 gap-2.5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <TopHud
            hints={hints}
            attempts={attempts}
            elapsedSeconds={elapsedSeconds}
            timerHidden={timerHidden}
            onToggleTimerVisibility={onToggleTimerVisibility}
            onOpenGuide={onOpenGuide}
            onOpenLeaderboard={onOpenLeaderboard}
          />

          {/* Back to Lab + Title Row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackToLab}
              className="font-body text-[12px] font-semibold text-[#141619]/60 hover:text-[#141619] cursor-pointer inline-flex items-center gap-1 py-0.5 transition-colors"
            >
              <span aria-hidden="true">←</span>
              <span>Back to Lab</span>
            </button>

            <span className="font-display text-[12px] font-bold text-[#141619]/60 uppercase tracking-wide">
              Review &amp; Submit (5)
            </span>
          </div>
        </div>

        {/* Cryptic Clue (no box, tight spacing under Back to Lab) */}
        <div className="w-full px-2 text-center">
          <p className="font-body text-[16px] sm:text-[17px] font-bold leading-[1.28] text-[#141619] max-w-[330px] mx-auto">
            {clue}
          </p>
        </div>

        {/* Feedback Banner if incorrect */}
        {lastCorrectCount !== null && lastCorrectCount < 5 && !solved && (
          <div
            role="status"
            aria-live="polite"
            className="tactile-border bg-[#FF8080]/25 rounded-2xl px-3 py-2 text-center animate-status-shake"
          >
            <p className="font-body text-[13px] font-bold text-[#141619]">
              {lastCorrectCount} / 5 correct — Extra attempts cost points! Adjust
              or head back to the Lab.
            </p>
          </div>
        )}

        {/* 5 Target Hand Rows */}
        <div className="flex flex-col gap-2.5 pt-0.5">
          {targets.map((target, rowIndex) => {
            const picked = selections[target.id] ?? null;
            const isPass = picked === 'PASS';
            const isFail = picked === 'FAIL';

            return (
              <div
                key={target.id}
                className="tactile-border tactile-shadow-sm bg-[#FFFFFF] rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2"
              >
                <div
                  className="flex items-center gap-1"
                  aria-label={`Target hand ${rowIndex + 1}`}
                >
                  {target.hand.map((card, cardIdx) => (
                    <PlayingCard key={cardIdx} card={card} size="mini" />
                  ))}
                </div>

                {/* Chunky two-state PASS / FAIL toggle pill */}
                <div
                  className="tactile-border rounded-xl overflow-hidden flex shrink-0 bg-[#FFFFFF]"
                  role="group"
                  aria-label={`Classification for hand ${rowIndex + 1}`}
                >
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onSelectChoice(target.id, 'PASS')}
                    aria-pressed={isPass}
                    className="px-2.5 py-2 font-display text-[13px] font-bold text-[#141619] cursor-pointer transition-colors border-r-[2.5px] border-[#141619] disabled:cursor-default"
                    style={{
                      backgroundColor: isPass ? SOLVE_PASS_ACTIVE : '#FFFFFF',
                    }}
                  >
                    PASS
                  </button>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onSelectChoice(target.id, 'FAIL')}
                    aria-pressed={isFail}
                    className="px-2.5 py-2 font-display text-[13px] font-bold text-[#141619] cursor-pointer transition-colors disabled:cursor-default"
                    style={{
                      backgroundColor: isFail ? SOLVE_FAIL_ACTIVE : '#FFFFFF',
                    }}
                  >
                    FAIL
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Submit Button */}
      <div className="pt-1.5 flex gap-2">
        {isLocked ? (
          <button
            type="button"
            onClick={onGoToVictory}
            className="tactile-button w-full bg-[#80E3BF] hover:bg-[#6ADAB1] rounded-[16px] py-3 px-5 font-display text-[19px] font-bold text-[#141619] cursor-pointer"
          >
            View Victory Scoreboard →
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={!allSelected}
              onClick={onSubmitAnswers}
              className="tactile-button flex-1 bg-[#A29BFE] hover:bg-[#9188FC] rounded-[16px] py-3 px-4 font-display text-[19px] font-bold text-[#141619] cursor-pointer"
            >
              {allSelected
                ? solved
                  ? 'Re-submit Answers'
                  : 'Submit Answers'
                : 'Mark All 5 Hands to Submit'}
            </button>
            {solved && (
              <button
                type="button"
                onClick={onGoToVictory}
                className="tactile-button bg-[#80E3BF] hover:bg-[#6ADAB1] rounded-[16px] py-3 px-3.5 font-display text-[15px] font-bold text-[#141619] cursor-pointer shrink-0"
              >
                Scoreboard →
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
