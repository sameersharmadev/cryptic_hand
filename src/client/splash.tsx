import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DAILY_PUZZLE } from '../shared/puzzle';

export const Splash = () => {
  const player = context?.username ? `u/${context.username}` : 'Detective';
  const rawPostTitle = context?.postData?.title;
  const puzzleTitle =
    typeof rawPostTitle === 'string' && rawPostTitle.trim().length > 0
      ? rawPostTitle
      : DAILY_PUZZLE.title;

  return (
    <div className="paper-canvas min-h-screen w-full flex items-center justify-center p-4">
      <div className="paper-surface w-full max-w-[390px] rounded-[24px] tactile-border tactile-shadow px-5 py-6 flex flex-col items-center text-center gap-5">
        <div className="tactile-border tactile-shadow-sm bg-[#FFEB80] rounded-full px-3.5 py-1">
          <span className="font-display text-[13px] font-bold text-[#141619] uppercase tracking-wider">
            {puzzleTitle}
          </span>
        </div>

        {/* 3-Card Mystery Fan */}
        <div
          className="relative w-[176px] h-[126px] flex items-center justify-center select-none pointer-events-none my-1"
          aria-hidden="true"
        >
          {/* Left Mint Card */}
          <div
            className="absolute w-[74px] h-[106px] rounded-[12px] border-[3px] border-[#141619] bg-[#80E3BF] shadow-[0_3px_0_#141619]"
            style={{
              transform: 'translate(-38px, 6px) rotate(-14deg)',
              zIndex: 1,
            }}
          />

          {/* Right Blue Card */}
          <div
            className="absolute w-[74px] h-[106px] rounded-[12px] border-[3px] border-[#141619] bg-[#94CFFF] shadow-[0_3px_0_#141619]"
            style={{
              transform: 'translate(38px, 6px) rotate(14deg)',
              zIndex: 1,
            }}
          />

          {/* Center Yellow Mystery Card */}
          <div
            className="relative w-[80px] h-[112px] rounded-[12px] border-[3px] border-[#141619] bg-[#FFEB80] shadow-[0_4px_0_#141619] flex items-center justify-center"
            style={{ zIndex: 2 }}
          >
            <svg
              width="42"
              height="56"
              viewBox="0 0 42 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M11.5 18.5C11.5 12.7 15.8 8.5 21.8 8.5C27.5 8.5 31.5 12.1 31.5 17.2C31.5 21.4 28.9 24.1 25.1 26.6C22.4 28.4 21.3 30.1 21.3 33.4V35.2"
                stroke="#141619"
                strokeWidth="6.4"
                strokeLinecap="square"
              />
              <rect x="17.8" y="42.2" width="7.2" height="7.2" fill="#141619" />
            </svg>
          </div>
        </div>

        <p className="font-body text-[12px] font-semibold text-[#141619]/75">
          Ready, {player}? Test hands in the Lab and classify 5 targets.
        </p>

        <button
          type="button"
          onClick={(e) => {
            void requestExpandedMode(e.nativeEvent, 'game');
          }}
          className="tactile-button w-full bg-[#A29BFE] hover:bg-[#9188FC] rounded-[16px] py-3 px-5 font-display text-[18px] font-bold text-[#141619] cursor-pointer"
        >
          Play CrypticHand →
        </button>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
