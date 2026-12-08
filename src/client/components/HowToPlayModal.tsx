import { useState } from 'react';
import { CARD_COLORS, cycleColor } from '../../shared/puzzle';
import type { Card, Hand, HandChoice } from '../../shared/types';
import { PlayingCard } from './PlayingCard';

const GUIDE_STEPS: readonly (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];

const EXAMPLE_CRYPTIC_CLUE = 'All four soldiers wear the same coat';

const INITIAL_DEMO_HAND: Hand = [
  { color: 'mint', shape: 'square', number: 2 },
  { color: 'mint', shape: 'circle', number: 4 },
  { color: 'mint', shape: 'triangle', number: 1 },
  { color: 'coral', shape: 'square', number: 3 },
];

const DEMO_TARGET_A: Hand = [
  { color: 'blue', shape: 'triangle', number: 1 },
  { color: 'blue', shape: 'circle', number: 3 },
  { color: 'blue', shape: 'square', number: 5 },
  { color: 'blue', shape: 'circle', number: 2 },
];

const DEMO_TARGET_B: Hand = [
  { color: 'yellow', shape: 'circle', number: 2 },
  { color: 'mint', shape: 'circle', number: 2 },
  { color: 'yellow', shape: 'triangle', number: 2 },
  { color: 'yellow', shape: 'square', number: 2 },
];

const evaluateDemoRule = (hand: Hand): boolean =>
  hand.every((card) => card.color === hand[0].color);

const STEP_TITLES: readonly string[] = [
  'Decode the Card Rule',
  'Test Hands in the Lab',
  'Sort 5 Hands',
  '1,000-Point Score',
];

type HowToPlayModalProps = {
  onClose: () => void;
};

export const HowToPlayModal = ({ onClose }: HowToPlayModalProps) => {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [clueGuess, setClueGuess] = useState<
    'color' | 'shape' | 'number' | null
  >(null);
  const [demoHand, setDemoHand] = useState<Hand>(INITIAL_DEMO_HAND);
  const [demoStatus, setDemoStatus] = useState<'unchecked' | 'pass' | 'fail'>(
    'unchecked'
  );
  const [pickA, setPickA] = useState<HandChoice | null>(null);
  const [pickB, setPickB] = useState<HandChoice | null>(null);

  const handleCycleDemoCard = (index: number) => {
    const updateCard = (c: Card): Card => ({
      ...c,
      color: cycleColor(c.color, CARD_COLORS),
    });
    setDemoHand([
      index === 0 ? updateCard(demoHand[0]) : demoHand[0],
      index === 1 ? updateCard(demoHand[1]) : demoHand[1],
      index === 2 ? updateCard(demoHand[2]) : demoHand[2],
      index === 3 ? updateCard(demoHand[3]) : demoHand[3],
    ]);
    setDemoStatus('unchecked');
  };

  const handleCheckDemo = () => {
    setDemoStatus(evaluateDemoRule(demoHand) ? 'pass' : 'fail');
  };

  const handlePrevStep = () => {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
    else setStep(0);
  };

  const handleNextStep = () => {
    if (step === 0) setStep(1);
    else if (step === 1) setStep(2);
    else setStep(3);
  };

  const bothDemoPicked = pickA !== null && pickB !== null;
  const bothDemoRight = pickA === 'PASS' && pickB === 'FAIL';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      className="absolute inset-0 z-40 bg-[#141619]/45 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div className="paper-surface tactile-border tactile-shadow rounded-[24px] w-full max-w-[376px] p-5 flex flex-col gap-4 animate-victory-in">
        {/* Clean Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#141619]/55">
              How to Play · Step {step + 1} of 4
            </span>
            <h2
              id="guide-title"
              className="font-display text-[20px] font-extrabold text-[#141619] leading-tight mt-0.5"
            >
              {STEP_TITLES[step]}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="w-7 h-7 rounded-full border-[2px] border-[#141619] bg-[#FFFFFF] hover:bg-[#FDF2D1] flex items-center justify-center cursor-pointer shrink-0 mt-0.5"
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 12 12"
              fill="none"
              stroke="#141619"
              strokeWidth="2.4"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="2" y1="2" x2="10" y2="10" />
              <line x1="10" y1="2" x2="2" y2="10" />
            </svg>
          </button>
        </div>

        {/* Step 1: Explain Cryptic Clues */}
        {step === 0 && (
          <div className="flex flex-col gap-3.5">
            <p className="font-body text-[13.5px] font-semibold text-[#141619]/85 leading-snug text-center">
              The riddle hides a{' '}
              <strong className="text-[#141619]">4-card hand rule</strong>{' '}
              (color, shape, or number). Tap what &ldquo;coat&rdquo; means:
            </p>

            <div className="flex flex-col items-center gap-3 py-1">
              <p className="font-body text-[16px] font-bold text-[#141619] text-center">
                {EXAMPLE_CRYPTIC_CLUE}
              </p>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setClueGuess('color')}
                  className="tactile-button rounded-xl px-3.5 py-1.5 font-display text-[13px] font-bold text-[#141619] cursor-pointer"
                  style={{
                    backgroundColor:
                      clueGuess === 'color' ? '#6EE798' : '#FFFFFF',
                  }}
                >
                  Color
                </button>
                <button
                  type="button"
                  onClick={() => setClueGuess('shape')}
                  className="tactile-button rounded-xl px-3.5 py-1.5 font-display text-[13px] font-bold text-[#141619] cursor-pointer"
                  style={{
                    backgroundColor:
                      clueGuess === 'shape' ? '#FF8080' : '#FFFFFF',
                  }}
                >
                  Shape
                </button>
                <button
                  type="button"
                  onClick={() => setClueGuess('number')}
                  className="tactile-button rounded-xl px-3.5 py-1.5 font-display text-[13px] font-bold text-[#141619] cursor-pointer"
                  style={{
                    backgroundColor:
                      clueGuess === 'number' ? '#FF8080' : '#FFFFFF',
                  }}
                >
                  Number
                </button>
              </div>

              <p className="font-body text-[12px] font-semibold text-[#141619]/80 text-center min-h-[32px] leading-snug max-w-[290px]">
                {clueGuess === 'color'
                  ? 'Correct! "Coat" = Color — the whole 4-card hand must share one color.'
                  : clueGuess !== null
                    ? 'Not quite—a coat covers the card! Try again.'
                    : 'Tap Color, Shape, or Number.'}
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Interactive Lab Example */}
        {step === 1 && (
          <div className="flex flex-col gap-3">
            <p className="font-body text-[13.5px] font-semibold text-[#141619]/85 leading-snug text-center">
              Edit cards to test if a{' '}
              <strong className="text-[#141619]">hand follows the rule</strong>.
              Each new test costs points.
            </p>

            <div className="flex flex-col items-center gap-3 py-1">
              <p className="font-body text-[14px] font-bold text-[#141619] text-center">
                {EXAMPLE_CRYPTIC_CLUE}
              </p>

              {/* Interactive Mini Cards */}
              <div className="flex items-center justify-center gap-2">
                {demoHand.map((card, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleCycleDemoCard(idx)}
                    aria-label={`Demo card ${idx + 1}: tap to change color`}
                    className="cursor-pointer transition-transform hover:-translate-y-1 active:scale-95 rounded-[10px]"
                  >
                    <PlayingCard card={card} size="mini" />
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-center gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={handleCheckDemo}
                  className="tactile-button bg-[#FDF2D1] hover:bg-[#FCE9B2] rounded-xl px-4 py-1.5 font-display text-[14px] font-extrabold text-[#141619] cursor-pointer"
                >
                  Check Hand
                </button>

                <div className="flex items-center gap-2 min-w-[96px]">
                  <div
                    className="w-6 h-6 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        demoStatus === 'pass'
                          ? '#6EE798'
                          : demoStatus === 'fail'
                            ? '#FF8080'
                            : '#D1D5DB',
                      border: '2.5px solid #141619',
                    }}
                  />
                  <span className="font-display text-[14px] font-extrabold text-[#141619]">
                    {demoStatus === 'pass'
                      ? 'PASS!'
                      : demoStatus === 'fail'
                        ? 'FAIL!'
                        : 'UNCHECKED'}
                  </span>
                </div>
              </div>

              <p className="font-body text-[12px] font-semibold text-[#141619]/75 text-center leading-snug max-w-[290px]">
                {demoStatus === 'pass'
                  ? 'PASS! All 4 cards follow the rule. Re-testing is free.'
                  : demoStatus === 'fail'
                    ? 'FAIL—Card 4 is Coral. Tap it to Mint, then Check Hand!'
                    : 'Tap the Coral card to Mint, then Check Hand.'}
              </p>
            </div>
          </div>
        )}

        {/* Step 3: Interactive 5-Hand Classification Example */}
        {step === 2 && (
          <div className="flex flex-col gap-3">
            <p className="font-body text-[13.5px] font-semibold text-[#141619]/85 leading-snug text-center">
              Sort 5 hands into{' '}
              <strong className="text-[#141619]">PASS or FAIL</strong> in as few
              attempts &amp; tested hands as possible:
            </p>

            <div className="flex flex-col gap-2.5 py-0.5">
              <p className="font-body text-[13px] font-bold text-[#141619] text-center">
                {EXAMPLE_CRYPTIC_CLUE}
              </p>

              {/* Row A */}
              <div className="bg-[#FFFFFF] border-[2px] border-[#141619] rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {DEMO_TARGET_A.map((card, idx) => (
                    <PlayingCard key={idx} card={card} size="tiny" />
                  ))}
                </div>
                <div className="border-[2px] border-[#141619] rounded-lg overflow-hidden flex shrink-0">
                  <button
                    type="button"
                    onClick={() => setPickA('PASS')}
                    className="px-2.5 py-1 font-display text-[11px] font-bold border-r-[2px] border-[#141619] cursor-pointer"
                    style={{
                      backgroundColor:
                        pickA === 'PASS' ? '#6EE798' : '#FFFFFF',
                    }}
                  >
                    PASS
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickA('FAIL')}
                    className="px-2.5 py-1 font-display text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor:
                        pickA === 'FAIL' ? '#FF8080' : '#FFFFFF',
                    }}
                  >
                    FAIL
                  </button>
                </div>
              </div>

              {/* Row B */}
              <div className="bg-[#FFFFFF] border-[2px] border-[#141619] rounded-2xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {DEMO_TARGET_B.map((card, idx) => (
                    <PlayingCard key={idx} card={card} size="tiny" />
                  ))}
                </div>
                <div className="border-[2px] border-[#141619] rounded-lg overflow-hidden flex shrink-0">
                  <button
                    type="button"
                    onClick={() => setPickB('PASS')}
                    className="px-2.5 py-1 font-display text-[11px] font-bold border-r-[2px] border-[#141619] cursor-pointer"
                    style={{
                      backgroundColor:
                        pickB === 'PASS' ? '#6EE798' : '#FFFFFF',
                    }}
                  >
                    PASS
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickB('FAIL')}
                    className="px-2.5 py-1 font-display text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor:
                        pickB === 'FAIL' ? '#FF8080' : '#FFFFFF',
                    }}
                  >
                    FAIL
                  </button>
                </div>
              </div>

              <p className="font-body text-[12px] font-semibold text-[#141619]/75 text-center leading-snug">
                {bothDemoRight
                  ? 'Spot on! Ready to submit.'
                  : bothDemoPicked
                    ? 'Hand 1 is all Blue (PASS). Hand 2 mixes colors (FAIL).'
                    : 'Tap PASS or FAIL on both hands.'}
              </p>
            </div>
          </div>
        )}

        {/* Step 4: Scoring & Leaderboards */}
        {step === 3 && (
          <div className="flex flex-col gap-3">
            <p className="font-body text-[13.5px] font-semibold text-[#141619]/85 leading-snug text-center">
              Sort all 5 hands in{' '}
              <strong className="text-[#141619]">
                minimum attempts &amp; hands tested
              </strong>{' '}
              to score near 1,000:
            </p>

            <div className="flex flex-col gap-2 py-0.5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl border-[2px] border-[#141619] bg-[#FFEB80] flex items-center justify-center shrink-0">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#141619"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <div>
                  <p className="font-display text-[14px] font-bold text-[#141619]">
                    Attempts · Biggest Penalty
                  </p>
                  <p className="font-body text-[12px] font-semibold text-[#141619]/70">
                    Each wrong submit drops your score sharply.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl border-[2px] border-[#141619] bg-[#94CFFF] flex items-center justify-center shrink-0">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#141619"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <div>
                  <p className="font-display text-[14px] font-bold text-[#141619]">
                    Hands Tested · Medium Penalty
                  </p>
                  <p className="font-body text-[12px] font-semibold text-[#141619]/70">
                    Every new hand tested costs points (re-tests are free).
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl border-[2px] border-[#141619] bg-[#80E3BF] flex items-center justify-center shrink-0">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#141619"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <polyline points="12 7 12 12 15.5 14" />
                  </svg>
                </div>
                <div>
                  <p className="font-display text-[14px] font-bold text-[#141619]">
                    Time · Light Penalty
                  </p>
                  <p className="font-body text-[12px] font-semibold text-[#141619]/70">
                    Solve faster for more points. Tap the clock to hide it.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Clean Footer Navigation */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {step > 0 ? (
            <button
              type="button"
              onClick={handlePrevStep}
              className="font-display text-[13px] font-bold text-[#141619]/65 hover:text-[#141619] cursor-pointer px-1"
            >
              ← Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="font-display text-[13px] font-bold text-[#141619]/55 hover:text-[#141619] cursor-pointer px-1"
            >
              Skip
            </button>
          )}

          {/* Step Dots */}
          <div className="flex items-center gap-1.5">
            {GUIDE_STEPS.map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`Guide step ${idx + 1}`}
                className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#141619] cursor-pointer transition-transform"
                style={{
                  backgroundColor: step === idx ? '#A29BFE' : '#FFFFFF',
                  transform: step === idx ? 'scale(1.2)' : 'none',
                }}
              />
            ))}
          </div>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="tactile-button bg-[#FFEB80] hover:bg-[#FCE364] rounded-xl px-4 py-1.5 font-display text-[14px] font-extrabold text-[#141619] cursor-pointer"
            >
              Next →
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="tactile-button bg-[#A29BFE] hover:bg-[#9188FC] rounded-xl px-4 py-1.5 font-display text-[14px] font-extrabold text-[#141619] cursor-pointer"
            >
              Let&apos;s Play! →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
