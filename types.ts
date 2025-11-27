export interface SurveyItem {
  id: string;
  label: string;
  value: number; // The statistic value (e.g., percentage, count)
  displayValue: string; // Formatted string (e.g., "45%", "2.5 Billion")
}

export interface SurveyQuestion {
  id: string;
  question: string;
  context: string; // e.g., "Top 5 most populous countries (2023)"
  category: string;
  items: SurveyItem[];
  source?: string;
}

export type GameState = 
  | 'START' 
  | 'LEADERBOARD' 
  | 'LOADING' 
  | 'PLAYING' 
  | 'RESULT' 
  | 'ERROR'
  | 'MP_LOBBY'     // Multiplayer Lobby
  | 'MP_ROOM'      // Waiting in room
  | 'MP_PLAYING'   // Multiplayer Game Active
  | 'MP_RESULT';   // Multiplayer Result

export interface ScoreBoard {
  correct: number;
  total: number;
  streak: number;
  points: number; // Total points for leaderboard
}

export type CategoryId = 
  | 'general' 
  | 'movies' 
  | 'football' 
  | 'basketball' 
  | 'badminton' 
  | 'tennis'
  | 'celebrity' 
  | 'geo_indo' 
  | 'geo_world'
  | 'history'
  | 'politics'
  | 'technology';

export interface Category {
  id: CategoryId;
  label: string;
  description: string;
  iconName: string; // We will map this to Lucide icons in the component
  color: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  isUser: boolean;
}

// --- Multiplayer Types ---

export interface MPPlayer {
  id: string;
  name: string;
  isReady: boolean;
  progress: number; // 0 to 100%
  score: number; // Final score calculated
  finished: boolean;
  isHost?: boolean;
}

export interface MPRoom {
  roomId: string;
  players: MPPlayer[];
  status: 'WAITING' | 'PLAYING' | 'FINISHED';
  category: CategoryId;
  questionData?: SurveyQuestion; // Shared question for all
}
