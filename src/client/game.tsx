import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DeductionLabScreen } from './components/DeductionLabScreen';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { SolvePuzzleScreen } from './components/SolvePuzzleScreen';
import { VictoryScreen } from './components/VictoryScreen';
import { useCipherGame } from './hooks/useCipherGame';

export const App = () => {
  const {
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
  } = useCipherGame();

  return (
    <div className="paper-canvas min-h-dvh sm:h-dvh w-full flex items-stretch sm:items-center justify-center sm:p-3 sm:overflow-hidden">
      <main className="paper-surface relative w-full max-w-[420px] min-h-dvh sm:min-h-0 sm:h-[min(calc(100dvh-24px),740px)] sm:rounded-[28px] sm:border-[2.5px] sm:border-[#141619] sm:shadow-[0_6px_0_#141619] flex flex-col overflow-y-auto">
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 tactile-border tactile-shadow-sm bg-[#141619] text-[#FFFFFF] font-body text-[13px] font-bold px-4 py-2 rounded-full whitespace-nowrap"
          >
            {toastMessage}
          </div>
        )}

        {guideOpen && <HowToPlayModal onClose={closeGuide} />}

        <div className="flex-1 flex flex-col">
          {isHydrating ? (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-3">
              <div className="tactile-border tactile-shadow-sm bg-[#FFEB80] rounded-full px-4 py-1.5">
                <span className="font-display text-[13px] font-bold text-[#141619] uppercase tracking-wider">
                  {puzzle.title}
                </span>
              </div>
              <p className="font-body text-[14px] font-bold text-[#141619]/70">
                Loading today&apos;s puzzle...
              </p>
            </div>
          ) : (
            <>
              {screen === 'lab' && (
                <DeductionLabScreen
                  clue={puzzle.clue}
                  activeColors={puzzle.activeColors}
                  labHand={progress.labHand}
                  labCheckState={progress.labCheckState}
                  hints={progress.hints}
                  attempts={progress.attempts}
                  elapsedSeconds={progress.elapsedSeconds}
                  timerHidden={timerHidden}
                  testedHands={progress.testedHands}
                  solved={progress.solved}
                  onToggleTimerVisibility={toggleTimerVisibility}
                  onOpenGuide={openGuide}
                  onOpenLeaderboard={openLeaderboard}
                  onCycleCardColor={cycleCardColor}
                  onCycleCardShape={cycleCardShape}
                  onCycleCardNumber={cycleCardNumber}
                  onCheckHand={() => {
                    void checkLabHand();
                  }}
                  onLoadTestedHand={loadTestedHand}
                  onGoToSolve={() => setScreen('solve')}
                  onGoToVictory={() => setScreen('victory')}
                />
              )}

              {screen === 'solve' && (
                <SolvePuzzleScreen
                  clue={puzzle.clue}
                  targets={puzzle.targets}
                  selections={progress.solveSelections}
                  hasCompletedFirstSolveWalkthrough={
                    progress.hasCompletedFirstSolveWalkthrough
                  }
                  lastCorrectCount={progress.lastSolveCorrectCount}
                  hints={progress.hints}
                  attempts={progress.attempts}
                  elapsedSeconds={progress.elapsedSeconds}
                  timerHidden={timerHidden}
                  solved={progress.solved}
                  onToggleTimerVisibility={toggleTimerVisibility}
                  onOpenGuide={openGuide}
                  onOpenLeaderboard={openLeaderboard}
                  onBackToLab={() => setScreen('lab')}
                  onSelectChoice={selectTargetChoice}
                  onCompleteWalkthrough={completeFirstSolveWalkthrough}
                  onSubmitAnswers={() => {
                    void submitSolveAnswers();
                  }}
                  onGoToVictory={() => setScreen('victory')}
                />
              )}

              {screen === 'victory' && progress.solvedScore && (
                <VictoryScreen
                  puzzleTitle={puzzle.title}
                  clue={puzzle.clue}
                  hiddenRuleText={puzzle.hiddenRuleText}
                  score={progress.solvedScore}
                  betterThanPercent={betterThanPercent}
                  sharing={sharingResult}
                  hasSharedComment={hasSharedComment}
                  onViewLeaderboards={openLeaderboard}
                  onShareResult={() => {
                    void shareResult();
                  }}
                  onBackToLab={() => setScreen('lab')}
                />
              )}

              {screen === 'leaderboard' && (
                <LeaderboardScreen
                  entries={displayLeaderboard}
                  hasSolved={progress.solved}
                  onBack={closeLeaderboard}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
