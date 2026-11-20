import { Card, Suit, Rank } from '../types';
import { SUITS, RANKS } from '../constants';

/** Build a fresh 52-card deck in standard order. */
export function buildDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}-${suit}`, suit, rank });
    }
  }
  return deck;
}

/** Fisher-Yates in-place shuffle. Returns the same array. */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Deal `count` cards from the top (front) of `pile`. Mutates pile. */
export function deal(pile: Card[], count: number): Card[] {
  if (pile.length < count) {
    throw new Error(`Not enough cards to deal (have ${pile.length}, need ${count})`);
  }
  return pile.splice(0, count);
}

/** Move top card of src to top of dst. Mutates both arrays. */
export function moveTop(src: Card[], dst: Card[]): Card {
  const card = src.shift();
  if (!card) throw new Error('Source pile is empty');
  dst.unshift(card);
  return card;
}

/**
 * Reshuffle the discard pile back into a draw pile,
 * keeping the top discard card in place.
 * Returns a new shuffled draw pile.
 */
export function reshuffleDiscard(discardPile: Card[]): Card[] {
  if (discardPile.length <= 1) return [];
  const topCard = discardPile[discardPile.length - 1];
  const toShuffle = discardPile.slice(0, discardPile.length - 1);
  return shuffle(toShuffle);
  // Caller is responsible for resetting discardPile to [topCard]
}

/** Human-readable label: "A♠", "10♥", etc. */
export function cardLabel(card: Card): string {
  const symbols: Record<Suit, string> = {
    spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣',
  };
  return `${card.rank}${symbols[card.suit]}`;
}

/** Rank index for comparison (higher index = higher card). */
const RANK_ORDER: Record<Rank, number> = {
  '2': 0, '3': 1, '4': 2, '5': 3, '6': 4, '7': 5,
  '8': 6, '9': 7, '10': 8, 'J': 9, 'Q': 10, 'K': 11, 'A': 12,
};

export function rankValue(rank: Rank): number {
  return RANK_ORDER[rank];
}

/** True if a is strictly higher than b (same suit comparison). */
export function isHigher(a: Card, b: Card): boolean {
  return rankValue(a.rank) > rankValue(b.rank);
}
