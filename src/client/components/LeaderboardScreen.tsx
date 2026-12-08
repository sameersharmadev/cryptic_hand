import { useState } from 'react';
import {
  sortEfficiencyLeaderboard,
  sortOverallLeaderboard,
  sortTimedLeaderboard,
} from '../../shared/leaderboard';
import { formatDuration } from '../../shared/scoring';
import type { LeaderboardEntry } from '../../shared/types';

type LeaderboardTab = 'overall' | 'efficiency' | 'timed';

type LeaderboardScreenProps = {
  entries: readonly LeaderboardEntry[];
  hasSolved: boolean;
  onBack: () => void;
};

const getRankBadgeBg = (rank: number): string => {
  if (rank === 1) return '#FFEB80';
  if (rank === 2) return '#94CFFF';
  if (rank === 3) return '#80E3BF';
  return '#FFFFFF';
};

export const LeaderboardScreen = ({
  entries,
  hasSolved,
  onBack,
}: LeaderboardScreenProps) => {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('overall');

  const sortedEntries =
    activeTab === 'efficiency'
      ? sortEfficiencyLeaderboard(entries)
      : activeTab === 'timed'
        ? sortTimedLeaderboard(entries)
        : sortOverallLeaderboard(entries);

  return (
    <div className="flex-1 flex flex-col px-3.5 py-3.5 gap-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="tactile-button bg-[#FFFFFF] hover:bg-[#FDF2D1] rounded-xl px-3 py-1.5 font-display text-[14px] font-bold text-[#141619] cursor-pointer flex items-center gap-1"
        >
          <span aria-hidden="true">←</span>
          <span>Back</span>
        </button>

        <h1 className="font-display text-[20px] font-bold text-[#141619]">
          Leaderboards
        </h1>

        <div className="w-[62px]" aria-hidden="true" />
      </div>

      {/* 3-Tab Segmented Switch */}
      <div
        role="tablist"
        aria-label="Leaderboard views"
        className="tactile-border tactile-shadow-sm bg-[#FFFFFF] rounded-2xl p-1 grid grid-cols-3 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overall'}
          onClick={() => setActiveTab('overall')}
          className="rounded-xl py-2 px-1.5 font-display text-[13px] font-bold text-[#141619] cursor-pointer transition-colors"
          style={{
            backgroundColor:
              activeTab === 'overall' ? '#A29BFE' : 'transparent',
            border:
              activeTab === 'overall'
                ? '2px solid #141619'
                : '2px solid transparent',
          }}
        >
          Points
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'efficiency'}
          onClick={() => setActiveTab('efficiency')}
          className="rounded-xl py-2 px-1.5 font-display text-[13px] font-bold text-[#141619] cursor-pointer transition-colors"
          style={{
            backgroundColor:
              activeTab === 'efficiency' ? '#80E3BF' : 'transparent',
            border:
              activeTab === 'efficiency'
                ? '2px solid #141619'
                : '2px solid transparent',
          }}
        >
          Efficiency
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'timed'}
          onClick={() => setActiveTab('timed')}
          className="rounded-xl py-2 px-1.5 font-display text-[13px] font-bold text-[#141619] cursor-pointer transition-colors"
          style={{
            backgroundColor: activeTab === 'timed' ? '#94CFFF' : 'transparent',
            border:
              activeTab === 'timed'
                ? '2px solid #141619'
                : '2px solid transparent',
          }}
        >
          Time
        </button>
      </div>

      {/* Column Headers */}
      <div className="px-2.5 flex items-center text-[11px] font-body font-bold uppercase tracking-wider text-[#141619]/65">
        <span className="w-12 shrink-0">Rank</span>
        <span className="flex-1 min-w-0">Player</span>
        {activeTab === 'efficiency' && (
          <>
            <span className="w-10 text-center shrink-0" title="Attempts">
              A
            </span>
            <span className="w-10 text-right shrink-0" title="Hands Tested">
              T
            </span>
          </>
        )}
        {activeTab === 'timed' && (
          <>
            <span className="w-16 text-center shrink-0">Time</span>
            <span className="w-14 text-right shrink-0">Score</span>
          </>
        )}
        {activeTab === 'overall' && (
          <>
            <span className="w-7 text-center shrink-0" title="Attempts">
              A
            </span>
            <span className="w-7 text-center shrink-0" title="Hands Tested">
              T
            </span>
            <span className="w-12 text-center shrink-0">Time</span>
            <span className="w-11 text-right shrink-0">Score</span>
          </>
        )}
      </div>

      {/* Leaderboard Rows */}
      <div className="flex flex-col gap-2 flex-1 overflow-y-auto pr-0.5">
        {sortedEntries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8">
            <div className="tactile-border tactile-shadow-sm bg-[#FFFFFF] rounded-2xl px-5 py-5 max-w-[280px]">
              <p className="font-display text-[16px] font-bold text-[#141619]">
                No solves yet today
              </p>
              <p className="font-body text-[12.5px] font-semibold text-[#141619]/70 mt-1">
                Crack today&apos;s rule to claim the #1 spot on the board!
              </p>
            </div>
          </div>
        ) : (
          sortedEntries.map((entry, idx) => {
          const rank = idx + 1;
          const isTop3 = rank <= 3;
          const isMe = entry.isCurrentUser === true;

          return (
            <div
              key={entry.id}
              className="rounded-2xl px-2.5 py-2 flex items-center gap-1 transition-colors"
              style={{
                backgroundColor: isMe ? '#FDF2D1' : '#FFFFFF',
                border: '2.5px solid #141619',
                boxShadow: isMe ? '0 3px 0 #141619' : '0 2px 0 #141619',
              }}
            >
              {/* Rank Badge */}
              <div className="w-11 shrink-0 flex items-center mr-1">
                <span
                  className="font-display text-[13px] font-bold rounded-full px-2 py-0.5 border-2 border-[#141619]"
                  style={{
                    backgroundColor: getRankBadgeBg(rank),
                  }}
                >
                  #{rank}
                </span>
              </div>

              {/* Player Name */}
              <div className="flex-1 min-w-0 flex items-center gap-1.5">
                <span className="font-body text-[13px] font-bold text-[#141619] truncate">
                  {entry.playerName}
                </span>
                {isMe && (
                  <span className="font-display text-[10px] font-bold bg-[#A29BFE] border border-[#141619] rounded-full px-1.5 py-0.2 shrink-0">
                    YOU
                  </span>
                )}
                {!isMe && isTop3 && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill={getRankBadgeBg(rank)}
                    stroke="#141619"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="14" r="6" />
                    <path d="M9 9L7 3h10l-2 6" />
                  </svg>
                )}
              </div>

              {activeTab === 'efficiency' && (
                <>
                  <span className="w-10 text-center font-display text-[14px] font-semibold text-[#141619] shrink-0">
                    {entry.attempts}
                  </span>
                  <span className="w-10 text-right font-display text-[14px] font-bold text-[#141619] shrink-0">
                    {entry.hints}
                  </span>
                </>
              )}

              {activeTab === 'timed' && (
                <>
                  <span className="w-16 text-center font-display text-[14px] font-semibold text-[#141619] shrink-0">
                    {formatDuration(entry.timeSeconds)}
                  </span>
                  <span className="w-14 text-right font-display text-[15px] font-bold text-[#141619] shrink-0">
                    {entry.totalScore}
                  </span>
                </>
              )}

              {activeTab === 'overall' && (
                <>
                  <span className="w-7 text-center font-display text-[13px] font-semibold text-[#141619] shrink-0">
                    {entry.attempts}
                  </span>
                  <span className="w-7 text-center font-display text-[13px] font-semibold text-[#141619] shrink-0">
                    {entry.hints}
                  </span>
                  <span className="w-12 text-center font-display text-[12px] font-semibold text-[#141619] shrink-0">
                    {formatDuration(entry.timeSeconds)}
                  </span>
                  <span className="w-11 text-right font-display text-[14px] font-bold text-[#141619] shrink-0">
                    {entry.totalScore}
                  </span>
                </>
              )}
            </div>
          );
        })
        )}
      </div>

      {!hasSolved && (
        <div className="tactile-border bg-[#FDF2D1] rounded-2xl px-3.5 py-2 text-center">
          <p className="font-body text-[12px] font-bold text-[#141619]">
            Solve today&apos;s puzzle to lock in your score and join the
            leaderboard!
          </p>
        </div>
      )}
    </div>
  );
};
