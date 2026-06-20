export interface Country {
  code: string; // 2-letter ISO code, e.g. "us", "br"
  name: string;
  alternatives?: string[]; // alternative spellings for type-in mode
  capital: string;
  region: string;
  difficulty: "easy" | "medium" | "hard";
  funFact: string;
  geography: string;
  culture: string;
}

export interface QuizQuestion {
  id: string;
  countryCode: string;
  question: string;
  options: string[];
  answerIndex: number;
  category: "geography" | "culture" | "landmark";
  explanation: string;
}

export interface MatchHistoryEntry {
  matchId: string;
  opponentName: string;
  opponentAvatar: string;
  outcome: "victory" | "defeat" | "draw";
  yourScore: number;
  opponentScore: number;
  playedAt: string; // ISO string
}

export interface QuizAttempt {
  id: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  playedAt: string; // ISO string
}

export interface UserProfile {
  uid: string;
  displayName: string;
  avatarUrl: string;
  level: number;
  xp: number;
  streak: number;
  lastPlayedDate: string; // YYYY-MM-DD
  badges: Badge[];
  quizHighScore: number;
  coins: number;
  gamesPlayed: number;
  correctGuesses: number;
  matchHistory?: MatchHistoryEntry[];
  quizHistory?: QuizAttempt[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: string; // ISO String
}

export interface Friend {
  uid: string;
  displayName: string;
  avatarUrl: string;
  streak: number;
  xp: number;
  isOnline: boolean;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  avatarUrl: string;
  xp: number;
  level: number;
  badgeCount: number;
  rank?: number;
}

export interface MultiplayerMatch {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  guestId?: string;
  guestName?: string;
  guestAvatar?: string;
  status: "waiting" | "active" | "completed";
  currentTurn: "host" | "guest";
  currentCountryCode: string; // flag to solve
  currentOptionsList: string[]; // for multiple choice
  turnDeadline: number; // timestamp ms
  hostLives: number; // starts at 3
  guestLives: number; // starts at 3
  hostScore: number;
  guestScore: number;
  roundNumber: number;
  winnerId?: string;
  lastActionMessage?: string;
}
