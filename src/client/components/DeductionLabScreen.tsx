import { useEffect, useRef, useState } from 'react';
import type {
  CardColor,
  Hand,
  LabCheckState,
  TestedHandEntry,
} from '../../shared/types';
import { formatDuration } from '../../shared/scoring';
import { CARD_COLOR_HEX, CARD_COLOR_LABEL } from '../utils/cardStyles';
import { CardShapeIcon } from './CardShapeIcon';
import { PlayingCard } from './PlayingCard';
import { TopHud } from './TopHud';

const FAN_ROTATIONS = [-6, -2, 2, 6] as const;

type DeductionLabScreenProps = {
  clue: string;
  activeColors: readonly CardColor[];
  labHand: Hand;
  labCheckState: LabCheckState;
  hints: number;
  attempts: number;
  elapsedSeconds: number;
  timerHidden: boolean;
  testedHands: readonly TestedHandEntry[];
  solved: boolean;
  onToggleTimerVisibility: () => void;
  onOpenGuide: () => void;
  onOpenLeaderboard: () => void;
  onCycleCardColor: (index: number) => void;
  onCycleCardShape: (index: number) => void;
  onCycleCardNumber: (index: number) => void;
  onCheckHand: () => void;
  onLoadTestedHand: (entry: TestedHandEntry) => void;
  onGoToSolve: () => void;
  onGoToVictory: () => void;
};

export const DeductionLabScreen = ({
  clue,
  activeColors: _activeColors,
  labHand,
  labCheckState,
  hints,
  attempts,
  elapsedSeconds,
  timerHidden,
  testedHands,
  solved,
  onToggleTimerVisibility,
  onOpenGuide,
  onOpenLeaderboard,
  onCycleCardColor,
  onCycleCardShape,
  onCycleCardNumber,
  onCheckHand,
  onLoadTestedHand,
  onGoToSolve,
  onGoToVictory,
}: DeductionLabScreenProps) => {
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(
    null
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [checkPulseKey, setCheckPulseKey] = useState(0);
  const cardFanRef = useRef<HTMLDivElement | null>(null);
  const editorRowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedCardIndex === null) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (cardFanRef.current?.contains(target)) return;
      if (editorRowRef.current?.contains(target)) return;
      setSelectedCardIndex(null);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [selectedCardIndex]);

  const selectedCard =
    selectedCardIndex !== null ? (labHand[selectedCardIndex] ?? null) : null;

  const handleCardTap = (index: number) => {
    setSelectedCardIndex((prev) => (prev === index ? null : index));
  };

  const handleCheckClick = () => {
    setSelectedCardIndex(null);
    setCheckPulseKey((prev) => prev + 1);
    onCheckHand();
  };

  const statusCircleBg =
    labCheckState === 'pass'
      ? '#80E3BF'
      : labCheckState === 'fail'
        ? '#FF7675'
        : '#D1D5DB';

  const statusAnimationClass =
    labCheckState === 'pass'
      ? 'animate-status-pop'
      : labCheckState === 'fail'
        ? 'animate-status-shake'
        : '';

  return (
    <div className="flex-1 flex flex-col justify-between items-center px-4 pt-3.5 pb-7 gap-2">
      <TopHud
        hints={hints}
        attempts={attempts}
        elapsedSeconds={elapsedSeconds}
        timerHidden={timerHidden}
        onToggleTimerVisibility={onToggleTimerVisibility}
        onOpenGuide={onOpenGuide}
        onOpenLeaderboard={onOpenLeaderboard}
      />

      {/* Cryptic Clue */}
      <div className="w-full px-2 text-center">
        <p className="font-body text-[19px] sm:text-[21px] font-bold leading-[1.28] text-[#141619] max-w-[340px] mx-auto">
          {clue}
        </p>
      </div>

      {/* 4-Card Fanned Hand */}
      <div
        ref={cardFanRef}
        className="flex items-center justify-center py-1 select-none"
        role="group"
        aria-label="Test hand of 4 cards"
      >
        {labHand.map((card, index) => (
          <div
            key={index}
            className={index === 0 ? '' : '-ml-3.5 sm:-ml-3'}
            style={{
              zIndex: selectedCardIndex === index ? 45 : index + 1,
            }}
          >
            <PlayingCard
              card={card}
              size="lab"
              selected={selectedCardIndex === index}
              rotationDeg={FAN_ROTATIONS[index] ?? 0}
              zIndex={index + 1}
              onClick={() => handleCardTap(index)}
              ariaLabel={`Card ${index + 1}: ${CARD_COLOR_LABEL[card.color]} ${card.shape} ${card.number}`}
            />
          </div>
        ))}
      </div>

      {/* Context Slot: Helper Copy OR 3-Control Inline Editor */}
      <div className="h-[44px] flex items-center justify-center w-full">
        {selectedCard !== null && selectedCardIndex !== null ? (
          <div
            ref={editorRowRef}
            className="flex items-center justify-center gap-6 px-4"
            role="group"
            aria-label={`Edit card ${selectedCardIndex + 1}`}
          >
            {/* Color Control (Realistic asymmetric paint splash SVG, no drop shadow) */}
            <button
              type="button"
              onClick={() => onCycleCardColor(selectedCardIndex)}
              aria-label={`Cycle card color (current: ${CARD_COLOR_LABEL[selectedCard.color]})`}
              title={`Color: ${CARD_COLOR_LABEL[selectedCard.color]}`}
              className="w-11 h-11 flex items-center justify-center cursor-pointer transition-transform active:scale-90 hover:scale-105"
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 48 48"
                fill="none"
                shapeRendering="geometricPrecision"
                aria-hidden="true"
              >
                <path
                  d="M17.5 11.5C21.2 9.2 26.8 10.6 29.3 14.3C31.5 17.6 36.2 14.5 39.2 17.1C41.8 19.3 36.9 22.8 35.1 25.4C33.4 27.9 37.8 31.8 34.9 34.8C32.2 37.6 27.9 33.4 25.1 35.8C22.4 38.1 23.1 43.2 18.8 42.3C14.7 41.4 16.5 35.7 13.4 33.5C10.5 31.4 5.2 33.2 4.8 28.4C4.4 24.1 9.6 23.4 10.6 19.7C11.6 16.1 7.9 12.2 10.8 9.6C13.3 7.3 15.1 13 17.5 11.5Z"
                  fill={CARD_COLOR_HEX[selectedCard.color]}
                  stroke="#141619"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx="40.5"
                  cy="9.5"
                  r="3.2"
                  fill={CARD_COLOR_HEX[selectedCard.color]}
                  stroke="#141619"
                  strokeWidth="2.4"
                />
                <circle
                  cx="41.5"
                  cy="39.5"
                  r="2.4"
                  fill={CARD_COLOR_HEX[selectedCard.color]}
                  stroke="#141619"
                  strokeWidth="2.2"
                />
                <circle
                  cx="8.2"
                  cy="38.2"
                  r="2.1"
                  fill={CARD_COLOR_HEX[selectedCard.color]}
                  stroke="#141619"
                  strokeWidth="2.2"
                />
              </svg>
            </button>

            {/* Shape Control (White fill with black stroke, matching card) */}
            <button
              type="button"
              onClick={() => onCycleCardShape(selectedCardIndex)}
              aria-label={`Cycle card shape (current: ${selectedCard.shape})`}
              title={`Shape: ${selectedCard.shape}`}
              className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-transform active:scale-90 hover:scale-105"
            >
              <CardShapeIcon
                shape={selectedCard.shape}
                variant="card"
                size={30}
              />
            </button>

            {/* Number Control (White fill with black stroke, matching card) */}
            <button
              type="button"
              onClick={() => onCycleCardNumber(selectedCardIndex)}
              aria-label={`Cycle card number (current: ${selectedCard.number})`}
              title={`Number: ${selectedCard.number}`}
              className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer card-digit-outline text-[28px] leading-none transition-transform active:scale-90 hover:scale-105"
            >
              {selectedCard.number}
            </button>
          </div>
        ) : (
          <p className="font-body text-[13px] font-semibold text-[#141619]/75 text-center leading-snug max-w-[190px]">
            Tap on the cards to change hand
          </p>
        )}
      </div>

      {/* Check Hand Button + Tested Hands Dropdown Container */}
      <div className="w-[254px] flex flex-col items-center gap-2">
        <div className="w-full flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleCheckClick}
            className="tactile-button flex-1 bg-[#FDF2D1] hover:bg-[#FCE9B2] rounded-[14px] px-4 py-2.5 font-display text-[18px] font-extrabold text-[#141619] cursor-pointer whitespace-nowrap"
          >
            Check Hand
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            aria-expanded={historyOpen}
            aria-label={`Tested Hands (${testedHands.length})`}
            title={`Tested Hands (${testedHands.length})`}
            className="tactile-button bg-[#FFFFFF] hover:bg-[#F8F8FA] rounded-[14px] w-[48px] h-[48px] flex items-center justify-center cursor-pointer shrink-0"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#141619"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`transition-transform duration-150 ${historyOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>

        {/* Tested Hands History Dropdown */}
        {historyOpen && (
          <div className="w-full tactile-border tactile-shadow-sm bg-[#FFFFFF] rounded-2xl p-1.5 max-h-[150px] overflow-y-auto overflow-x-hidden">
            {testedHands.length === 0 ? (
              <p className="font-body text-[12px] font-semibold text-[#141619]/60 text-center py-2">
                No hands tested yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {testedHands.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCardIndex(null);
                        onLoadTestedHand(entry);
                      }}
                      className="w-full flex items-center justify-between gap-1.5 rounded-xl px-1.5 py-1 hover:bg-[#FDF2D1] cursor-pointer transition-colors"
                      title="Load this tested hand into the lab"
                    >
                      <div className="flex items-center gap-[3px] shrink-0">
                        {entry.hand.map((card, cardIdx) => (
                          <PlayingCard
                            key={cardIdx}
                            card={card}
                            size="tiny"
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-display text-[11px] font-semibold text-[#141619]/60">
                          {formatDuration(entry.checkedAtSeconds)}
                        </span>
                        <span
                          className="font-display text-[10px] font-extrabold px-1.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: entry.passed
                              ? '#80E3BF'
                              : '#FF7675',
                          }}
                        >
                          {entry.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Status Indicator Circle with PASS! / FAIL! / UNCHECKED to the side */}
      <div className="h-[40px] flex flex-row items-center justify-center gap-2.5">
        <div
          key={`${labCheckState}-${checkPulseKey}`}
          className={`w-[36px] h-[36px] shrink-0 aspect-square rounded-full transition-colors duration-150 ${statusAnimationClass}`}
          style={{
            backgroundColor: statusCircleBg,
            border: '3.5px solid #141619',
          }}
          aria-live="polite"
          aria-label={
            labCheckState === 'pass'
              ? 'Hand result: PASS'
              : labCheckState === 'fail'
                ? 'Hand result: FAIL'
                : 'Hand not checked yet'
          }
        />
        {labCheckState === 'pass' && (
          <span className="font-display text-[20px] font-extrabold tracking-wide text-[#141619]">
            PASS!
          </span>
        )}
        {labCheckState === 'fail' && (
          <span className="font-display text-[20px] font-extrabold tracking-wide text-[#141619]">
            FAIL!
          </span>
        )}
        {labCheckState === 'neutral' && (
          <span className="font-display text-[16px] font-extrabold tracking-wide text-[#141619]/60">
            UNCHECKED
          </span>
        )}
      </div>

      {/* Bottom CTA (matched to Check Hand + dropdown combined width) */}
      <div className="w-[254px] flex flex-col gap-2">
        {solved ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onGoToVictory}
              className="tactile-button flex-1 bg-[#80E3BF] hover:bg-[#6ADAB1] rounded-[16px] py-3 px-3 font-display text-[15px] font-extrabold text-[#141619] cursor-pointer whitespace-nowrap"
            >
              Scoreboard →
            </button>
            <button
              type="button"
              onClick={onGoToSolve}
              className="tactile-button bg-[#A29BFE] hover:bg-[#9188FC] rounded-[16px] py-3 px-3.5 font-display text-[15px] font-extrabold text-[#141619] cursor-pointer"
            >
              Hands
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onGoToSolve}
            className="tactile-button w-full bg-[#A29BFE] hover:bg-[#9188FC] rounded-[16px] py-3 px-4 font-display text-[16px] font-extrabold text-[#141619] cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>Solve Today&apos;s Puzzle</span>
            <span aria-hidden="true">→</span>
          </button>
        )}
        {!solved && (
          <p className="font-body text-[11px] font-semibold text-[#141619]/55 text-center">
            Each new hand tested costs points · Wrong submits cost more
          </p>
        )}
      </div>
    </div>
  );
};
