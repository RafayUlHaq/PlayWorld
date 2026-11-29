// ─── Card & Deck ────────────────────────────────────────────────────────────

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank =
  | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'
  | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  id: string;       // e.g. "A-spades"
  suit: Suit;
  rank: Rank;
}

// ─── Player ──────────────────────────────────────────────────────────────────

export type GameType = '502' | 'rang';

export interface Player {
  id: string;
  name: string;
  isHost: boolean;
  isConnected: boolean;
  seatIndex: number;        // 0-based seat position
  isBot?: boolean;
}

// ─── Match / Lobby ───────────────────────────────────────────────────────────

export type MatchStatus =
  | 'waiting'     // in lobby, waiting for players
  | 'starting'    // host pressed Start, countdown
  | 'in_progress' // game running
  | 'finished';   // game over

export interface Match {
  id: string;
  code: string;             // human-readable join code, e.g. "WOLF-42"
  gameType: GameType;
  hostId: string;
  players: Player[];
  status: MatchStatus;
  createdAt: number;
  gameState?: Game502State | RangGameState;
}

// ─── 502 Game State ──────────────────────────────────────────────────────────

export type Game502Phase =
  | 'dealing'
  | 'playing'
  | 'round_over'
  | 'match_over';

export type PenaltyType = 'two' | 'ace_spades' | 'eight' | null;

export interface Game502PlayerState {
  playerId: string;
  hand: Card[];
  score: number;           // cumulative score across rounds
  eliminated: boolean;
  roundScore: number;      // score earned this round (pending)
}

export interface Game502State {
  phase: Game502Phase;
  players: Game502PlayerState[];
  drawPile: Card[];
  discardPile: Card[];         // top is discardPile[discardPile.length-1]
  currentPlayerIndex: number;
  turnOrder: string[];         // playerIds in play order
  pendingPenalty: {
    type: PenaltyType;
    amount: number;
  };
  declaredSuit: Suit | null;   // active suit after a Jack is played
  roundWinnerId: string | null;
  matchWinnerId: string | null;
  round: number;
  lastAction: string;
}

// ─── Rang Game State ─────────────────────────────────────────────────────────

export type RangPhase =
  | 'dealing_initial'    // 5 cards dealt, bidding begins
  | 'bidding'
  | 'rang_selection'     // winning bidder picks trump suit
  | 'dealing_remaining'  // rest of cards dealt
  | 'playing'
  | 'round_over'
  | 'match_over';

export interface RangBid {
  playerId: string;
  amount: number | null;   // null = pass
}

export interface RangPlayerState {
  playerId: string;
  hand: Card[];
  teamIndex: 0 | 1;        // 0 = Team A, 1 = Team B
  seatIndex: number;       // 0-3
}

export interface RangTrick {
  cards: { playerId: string; card: Card }[];
  ledSuit: Suit;
  winnerId: string | null;
  collected: boolean;      // has this trick been awarded to a team
}

export interface RangGameState {
  phase: RangPhase;
  players: RangPlayerState[];
  bids: RangBid[];
  bidderId: string | null;
  bidAmount: number;
  rangSuit: Suit | null;          // null until bidder selects
  hiddenRangCard: Card | null;    // face-down card placed by bidder
  rangRevealed: boolean;
  turnOrder: string[];            // playerIds clockwise
  currentPlayerIndex: number;
  currentTrick: RangTrick | null;
  centralPile: RangTrick[];       // tricks accumulated after reveal
  teamTricks: [number, number];   // tricks collected by [TeamA, TeamB]
  lastTrickWinnerId: string | null;
  consecutiveTrickWinnerId: string | null;
  consecutiveTrickCount: number;
  scores: [number, number];       // cumulative match scores [TeamA, TeamB]
  lastRoundWinnerTeam: 0 | 1 | null;
  round: number;
  matchWinnerTeam: 0 | 1 | null;
  matchRunId?: string;
  lastAction: string;
}

// ─── Navigation Params ───────────────────────────────────────────────────────

export type RootStackParamList = {
  MainMenu: undefined;
  Rules502: undefined;
  RulesRang: undefined;
  Lobby: { matchId: string; gameType: GameType; myPlayerId: string };
  Game502: { matchId: string; myPlayerId: string };
  GameRang: { matchId: string; myPlayerId: string };
  History: undefined;
  WebView: { url: string; title: string };
};
