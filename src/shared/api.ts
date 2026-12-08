import type {
  ClientPuzzle,
  DailyProgressState,
  Hand,
  HandChoice,
  LeaderboardEntry,
  ScoreBreakdown,
} from './types';

export type GameStateResponse = {
  type: 'game-state';
  postId: string;
  puzzle: ClientPuzzle;
  hiddenRuleText: string | null;
  username: string;
  hasSeenGuide: boolean;
  hasSharedComment: boolean;
  progress: DailyProgressState | null;
  leaderboard: LeaderboardEntry[];
};

export type SaveGameStateRequest = {
  progress: DailyProgressState;
};

export type SaveGameStateResponse = {
  type: 'save-game-state';
  ok: true;
  leaderboard: LeaderboardEntry[];
};

export type CheckHandRequest = {
  hand: Hand;
};

export type CheckHandResponse = {
  type: 'check-hand';
  passed: boolean;
};

export type SubmitAnswersRequest = {
  selections: Record<string, HandChoice | null>;
};

export type SubmitAnswersResponse = {
  type: 'submit-answers';
  correctCount: number;
  solved: boolean;
  hiddenRuleText: string | null;
};

export type MarkGuideSeenResponse = {
  type: 'guide-seen';
  ok: true;
};

export type ShareCommentRequest = {
  puzzleTitle: string;
  score: ScoreBreakdown;
};

export type ShareCommentResponse = {
  type: 'share-comment';
  ok: true;
  alreadyShared: boolean;
  commentId: string;
};

export type ApiErrorResponse = {
  status: 'error';
  message: string;
};
