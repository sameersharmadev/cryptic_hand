import { formatDuration } from '../../shared/scoring';

type TopHudProps = {
  hints: number;
  attempts: number;
  elapsedSeconds: number;
  timerHidden: boolean;
  onToggleTimerVisibility: () => void;
  onOpenGuide: () => void;
  onOpenLeaderboard: () => void;
};

export const TopHud = ({
  hints,
  attempts,
  elapsedSeconds,
  timerHidden,
  onToggleTimerVisibility,
  onOpenGuide,
  onOpenLeaderboard,
}: TopHudProps) => {
  return (
    <header className="flex items-center justify-between gap-2 w-full">
      <div className="flex items-center gap-2.5 flex-wrap">
        <div
          className="py-1 flex items-center gap-1"
          title="Hands tested in the Lab (each new hand lowers your score)"
        >
          <span className="font-body text-[12px] font-bold text-[#141619]/65">
            Tested:
          </span>
          <span className="font-display text-[14px] font-bold text-[#141619]">
            {hints}
          </span>
        </div>

        <div
          className="py-1 flex items-center gap-1"
          title="Solve attempts (extra attempts lower your score)"
        >
          <span className="font-body text-[12px] font-bold text-[#141619]/65">
            Attempts:
          </span>
          <span className="font-display text-[14px] font-bold text-[#141619]">
            {attempts}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTimerVisibility}
          title={timerHidden ? 'Show timer' : 'Hide timer'}
          aria-label={timerHidden ? 'Show live timer' : 'Hide live timer'}
          className="py-1 flex items-center gap-1.5 cursor-pointer text-[#141619]"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#141619"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {timerHidden ? (
              <>
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </>
            ) : (
              <>
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15.5 14" />
              </>
            )}
          </svg>
          <span className="font-display text-[14px] font-bold text-[#141619]">
            {timerHidden ? '••:••' : formatDuration(elapsedSeconds)}
          </span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenGuide}
          aria-label="How to Play"
          title="How to Play"
          className="tactile-button bg-[#94CFFF] hover:bg-[#7EC2FA] rounded-xl w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer font-display text-[17px] font-extrabold text-[#141619]"
        >
          ?
        </button>

        <button
          type="button"
          onClick={onOpenLeaderboard}
          aria-label="Open Leaderboards"
          title="Leaderboards"
          className="tactile-button bg-[#FFEB80] hover:bg-[#FCE364] rounded-xl w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
        >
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
      </div>
    </header>
  );
};
