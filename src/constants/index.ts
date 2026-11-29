import { Suit, Rank } from '../types';

// ─── Visual ───────────────────────────────────────────────────────────────────

export const COLORS = {
  // Backgrounds
  felt: '#1a5c38',
  feltDark: '#0f3d26',
  feltLight: '#1e6940',
  navy: '#0a1628',
  navyLight: '#112240',
  navyCard: '#162032',

  // Cards
  cardFront: '#fafafa',
  cardBack: '#1a3a8c',
  cardBackLight: '#1e45a8',
  cardBorder: '#e0e0e0',
  cardShadow: 'rgba(0,0,0,0.5)',

  // Suits
  red: '#d32f2f',
  black: '#1a1a2e',

  // UI
  gold: '#ffd700',
  goldDark: '#c8a600',
  orange: '#ff6b35',
  teal: '#00bcd4',
  purple: '#7c3aed',

  // Text
  white: '#ffffff',
  whiteAlpha80: 'rgba(255,255,255,0.8)',
  whiteAlpha60: 'rgba(255,255,255,0.6)',
  whiteAlpha30: 'rgba(255,255,255,0.3)',

  // Status
  success: '#4caf50',
  error: '#f44336',
  warning: '#ff9800',
  info: '#2196f3',

  // Overlay
  overlayDark: 'rgba(0,0,0,0.7)',
  overlayLight: 'rgba(0,0,0,0.4)',
};

export const FONTS = {
  heading: 'System',
  body: 'System',
};

export const CARD_WIDTH = 56;
export const CARD_HEIGHT = 80;
export const CARD_WIDTH_LG = 70;
export const CARD_HEIGHT_LG = 100;

// ─── Game constants ───────────────────────────────────────────────────────────

export const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
export const RANKS: Rank[] = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];

export const SUIT_SYMBOLS: Record<Suit, string> = {
  spades:   '♠',
  hearts:   '♥',
  diamonds: '♦',
  clubs:    '♣',
};

export const SUIT_COLORS: Record<Suit, string> = {
  spades:   '#1a1a2e',
  hearts:   '#d32f2f',
  diamonds: '#d32f2f',
  clubs:    '#1a1a2e',
};

// 502 card point values
export const CARD_POINTS_502: Record<string, number> = {
  // Special
  '7-hearts':     100,
  'A-spades':     100,
  '2':             30,
  '8':             30,
  'J':             30,
  // Aces (non-spades)
  'A-hearts':      20,
  'A-diamonds':    20,
  'A-clubs':       20,
  // Face / 10
  '10':            10,
  'Q':             10,
  'K':             10,
  // Low
  '3':              5,
  '4':              5,
  '5':              5,
  '6':              5,
  '9':              5,
  '7':              5,  // non-hearts 7
};

export const GAME_502_MIN_PLAYERS = 2;
export const GAME_502_MAX_PLAYERS = 6;
export const GAME_502_HAND_SIZE    = 7;
export const GAME_502_ELIMINATION  = 502;

export const RANG_PLAYER_COUNT    = 4;
export const RANG_INITIAL_DEAL    = 5;
export const RANG_MIN_BID         = 8;
export const RANG_MAX_BID         = 13;
export const RANG_TRICKS_PER_HAND = 13;
export const RANG_TARGET_SCORE    = 30;

export const DRAWER_LINKS = [
  { label: '502 Rules',      url: 'https://502-game.vercel.app/rules',          icon: 'book-open' },
  { label: 'Strategy',       url: 'https://502-game.vercel.app/strategy',       icon: 'trending-up' },
  { label: 'Rang Rules',     url: 'https://502-game.vercel.app/rang-rules',     icon: 'book' },
  { label: 'Site Guide',     url: 'https://502-game.vercel.app/game-guide',     icon: 'map' },
  { label: 'FAQ',            url: 'https://502-game.vercel.app/faq',            icon: 'help-circle' },
  { label: 'About',          url: 'https://502-game.vercel.app/about',          icon: 'info' },
  { label: 'Contact',        url: 'https://502-game.vercel.app/contact',        icon: 'mail' },
  { label: 'Privacy Policy', url: 'https://502-game.vercel.app/privacy-policy', icon: 'shield' },
];

export const EMOJIS = ['👍','😂','😮','😢','😡','🎉','🃏','🔥'];
