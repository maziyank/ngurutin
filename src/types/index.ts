export interface SurveyItem {
    id: string;
    label: string;
    value: number;
    displayValue: string;
}

export interface SurveyQuestion {
    id: string;
    question: string;
    context: string;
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
    | 'MP_LOBBY'
    | 'MP_ROOM'
    | 'MP_PLAYING'
    | 'MP_RESULT';

export interface ScoreBoard {
    correct: number;
    total: number;
    streak: number;
    points: number;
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
    iconName: string;
    color: string;
}

export interface LeaderboardEntry {
    id: string;
    name: string;
    score: number;
    isUser: boolean;
}

export interface MPPlayer {
    id: string;
    name: string;
    isReady: boolean;
    progress: number;
    score: number;
    finished: boolean;
    isHost?: boolean;
}

export interface MPRoom {
    roomId: string;
    players: MPPlayer[];
    status: 'WAITING' | 'PLAYING' | 'FINISHED';
    category: CategoryId;
    questionData?: SurveyQuestion;
}
