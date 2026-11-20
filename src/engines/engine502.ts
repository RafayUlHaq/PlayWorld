/**
 * 502 Game Engine
 * All authoritative game logic lives here — no UI dependencies.
 */

import { Card, Suit, Game502State, Game502PlayerState, PenaltyType } from '../types';
import {
  buildDeck, shuffle, reshuffleDiscard, rankValue,
} from './deckUtils';
import {
  GAME_502_HAND_SIZE,
  GAME_502_ELIMINATION,
  CARD_POINTS_502,
} from '../constants';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function cardPoints(card: Card): number {
  const specific = CARD_POINTS_502[`${card.rank}-${card.suit}`];
  if (specific !== undefined) return specific;
  const byRank = CARD_POINTS_502[card.rank];
  if (byRank !== undefined) return byRank;
  return 5;
}

function topDiscard(state: Game502State): Card | null {
  const p = state.discardPile;
  return p.length > 0 ? p[p.length - 1] : null;
}

function currentPlayer(state: Game502State): Game502PlayerState {
  const id = state.turnOrder[state.currentPlayerIndex];
  const p = state.players.find(p => p.playerId === id);
  if (!p) throw new Error(`Current player ${id} not found`);
  return p;
}

function nextIndex(state: Game502State): number {
  return (state.currentPlayerIndex + 1) % state.turnOrder.length;
}

function activePlayers(state: Game502State): Game502PlayerState[] {
  return state.players.filter(p => !p.eliminated);
}

function ensureDrawPile(state: Game502State): void {
  if (state.drawPile.length === 0) {
    const recycled = reshuffleDiscard(state.discardPile);
    // Keep the top discard card in place
    const top = state.discardPile[state.discardPile.length - 1];
    state.discardPile = [top];
    state.drawPile = recycled;
  }
}

/** Returns true if the given card is a "forbidden" first discard. */
function isForbiddenStartCard(card: Card): boolean {
  if (card.rank === '2') return true;
  if (card.rank === 'J') return true;
  if (card.rank === 'A') return true;
  if (card.rank === '7' && card.suit === 'hearts') return true;
  return false;
}

// ─── Initialise ──────────────────────────────────────────────────────────────

export function initGame502(
  playerIds: string[],
  playerNames: Record<string, string>,
  startingPlayerId: string,
): Game502State {
  if (playerIds.length < 2 || playerIds.length > 6) {
    throw new Error('502 requires 2–6 players');
  }

  const deck = shuffle(buildDeck());

  // Deal 7 cards to each player
  const players: Game502PlayerState[] = playerIds.map(id => ({
    playerId: id,
    hand: deck.splice(0, GAME_502_HAND_SIZE),
    score: 0,
    eliminated: false,
    roundScore: 0,
  }));

  // Turn over starting discard — skip forbidden cards
  let startCard: Card;
  do {
    if (deck.length === 0) throw new Error('Deck exhausted finding start card');
    startCard = deck.shift()!;
    if (isForbiddenStartCard(startCard)) {
      deck.push(startCard); // put it at the bottom
    } else {
      break;
    }
  } while (true);

  const startIndex = playerIds.indexOf(startingPlayerId);

  return {
    phase: 'playing',
    players,
    drawPile: deck,
    discardPile: [startCard],
    currentPlayerIndex: startIndex >= 0 ? startIndex : 0,
    turnOrder: playerIds,
    pendingPenalty: { type: null, amount: 0 },
    declaredSuit: null,
    roundWinnerId: null,
    matchWinnerId: null,
    round: 1,
    lastAction: `Round started. First card: ${startCard.rank} of ${startCard.suit}`,
  };
}

// ─── Move validation ──────────────────────────────────────────────────────────

export type MoveResult =
  | { valid: true; state: Game502State }
  | { valid: false; reason: string };

/**
 * Can the given card be played on the current discard top?
 * Accounts for declared suit (after a Jack), and pending penalties.
 */
export function canPlayCard(state: Game502State, card: Card): boolean {
  const top = topDiscard(state);
  if (!top) return true;

  const { type, amount } = state.pendingPenalty;

  // During a pending penalty, only specific responses are allowed
  if (type === 'two') {
    return card.rank === '2';
  }
  if (type === 'ace_spades') {
    return card.rank === 'A';
  }
  if (type === 'eight') {
    return card.rank === '8';
  }

  // Jack is wild — always playable
  if (card.rank === 'J') return true;
  // 7 of Hearts is wild — always playable
  if (card.rank === '7' && card.suit === 'hearts') return true;

  // If a Jack was just played, must follow declared suit
  const activeSuit = state.declaredSuit ?? top.suit;
  if (card.suit === activeSuit) return true;
  if (card.rank === top.rank) return true;

  return false;
}

export function getLegalMoves(state: Game502State): Card[] {
  const player = currentPlayer(state);
  return player.hand.filter(c => canPlayCard(state, c));
}

// ─── Play card ────────────────────────────────────────────────────────────────

/**
 * Apply a "play card" action. For Jack, also pass `declaredSuit`.
 */
export function playCard502(
  state: Game502State,
  playerId: string,
  card: Card,
  declaredSuit?: Suit,
): MoveResult {
  if (state.phase !== 'playing') {
    return { valid: false, reason: 'Not in playing phase' };
  }
  const player = currentPlayer(state);
  if (player.playerId !== playerId) {
    return { valid: false, reason: 'Not your turn' };
  }
  if (!player.hand.find(c => c.id === card.id)) {
    return { valid: false, reason: 'Card not in hand' };
  }
  if (!canPlayCard(state, card)) {
    return { valid: false, reason: 'Card cannot be played on current discard' };
  }
  if (card.rank === 'J' && !declaredSuit) {
    return { valid: false, reason: 'Must declare a suit when playing a Jack' };
  }

  // Deep clone state
  const s: Game502State = JSON.parse(JSON.stringify(state));

  // Remove card from hand
  const p = s.players.find(p => p.playerId === playerId)!;
  p.hand = p.hand.filter(c => c.id !== card.id);

  // Push onto discard
  s.discardPile.push(card);

  // Reset declared suit
  s.declaredSuit = null;

  let action = `${playerId} played ${card.rank} of ${card.suit}`;

  // ── Handle special cards ──────────────────────────────────────────────────

  // 7 of Hearts — instant round win
  if (card.rank === '7' && card.suit === 'hearts') {
    s.roundWinnerId = playerId;
    s.pendingPenalty = { type: null, amount: 0 };
    s.phase = 'round_over';
    s.lastAction = `${action}. ROUND OVER — ${playerId} wins with 7♥!`;
    return { valid: true, state: computeRoundScores(s) };
  }

  // Clear any pending penalty that was answered
  const { type: pendType } = s.pendingPenalty;
  if (pendType === 'two' && card.rank === '2') {
    s.pendingPenalty.amount += 2;
    s.pendingPenalty.type = 'two';
    action += ` — stacking 2 penalty (now ${s.pendingPenalty.amount})`;
  } else if (pendType === 'ace_spades' && card.rank === 'A') {
    // Penalty passed — keep at 5, change type so the person behind now holds it
    s.pendingPenalty = { type: 'ace_spades', amount: 5 };
    action += ' — Ace penalty passed on';
  } else if (pendType === 'eight' && card.rank === '8') {
    // Skip passed forward
    s.pendingPenalty = { type: 'eight', amount: 1 };
    action += ' — 8 skip passed forward';
  } else {
    // Not answering a penalty — apply fresh special card effects
    s.pendingPenalty = { type: null, amount: 0 };

    if (card.rank === '2') {
      s.pendingPenalty = { type: 'two', amount: 2 };
      action += ' — next player draws 2';
    } else if (card.rank === 'A' && card.suit === 'spades') {
      s.pendingPenalty = { type: 'ace_spades', amount: 5 };
      action += ' — next player draws 5';
    } else if (card.rank === '8') {
      s.pendingPenalty = { type: 'eight', amount: 1 };
      action += ' — next player is skipped';
    } else if (card.rank === 'J') {
      s.declaredSuit = declaredSuit!;
      action += ` — declared suit: ${declaredSuit}`;
    }
  }

  // ── Check if player has emptied hand ─────────────────────────────────────
  if (p.hand.length === 0) {
    // If the final card is a 2 or Ace of Spades, next player must take penalty first
    if (s.pendingPenalty.type === 'two' || s.pendingPenalty.type === 'ace_spades') {
      // Advance to next player to receive penalty before round ends
      s.currentPlayerIndex = nextIndex(s);
      s.lastAction = `${action}. Last card played — but penalty must be collected first!`;
      s.roundWinnerId = playerId;   // mark winner now; round ends after penalty
      return { valid: true, state: s };
    }
    s.roundWinnerId = playerId;
    s.phase = 'round_over';
    s.lastAction = `${action}. ${playerId} played last card — ROUND OVER!`;
    return { valid: true, state: computeRoundScores(s) };
  }

  // ── Advance turn ──────────────────────────────────────────────────────────

  // If the pending type was 'eight' and we just played it to pass, the NEXT player gets skipped
  // The advance below will land on the next player; they will be force-skipped when it's their turn
  s.currentPlayerIndex = nextIndex(s);

  // If an 8 skip was pending and was NOT answered by another 8, skip was resolved by forcing the player to lose turn
  // That resolution already happened (player couldn't/didn't play an 8), and we just moved on.

  s.lastAction = action;
  return { valid: true, state: s };
}

// ─── Draw card ────────────────────────────────────────────────────────────────

export function drawCard502(
  state: Game502State,
  playerId: string,
): MoveResult {
  if (state.phase !== 'playing') {
    return { valid: false, reason: 'Not in playing phase' };
  }
  const player = currentPlayer(state);
  if (player.playerId !== playerId) {
    return { valid: false, reason: 'Not your turn' };
  }

  const s: Game502State = JSON.parse(JSON.stringify(state));
  ensureDrawPile(s);

  const p = s.players.find(p => p.playerId === playerId)!;
  const { type, amount } = s.pendingPenalty;

  if (type === 'two') {
    // Player cannot or will not answer — draw accumulated penalty
    const drawCount = Math.min(amount, s.drawPile.length);
    p.hand.push(...s.drawPile.splice(0, drawCount));
    if (drawCount < amount) {
      ensureDrawPile(s);
      const remaining = amount - drawCount;
      p.hand.push(...s.drawPile.splice(0, Math.min(remaining, s.drawPile.length)));
    }
    s.pendingPenalty = { type: null, amount: 0 };
    s.currentPlayerIndex = nextIndex(s);
    s.lastAction = `${playerId} draws ${amount} cards (2 penalty)`;
    return { valid: true, state: s };
  }

  if (type === 'ace_spades') {
    const drawCount = Math.min(5, s.drawPile.length);
    p.hand.push(...s.drawPile.splice(0, drawCount));
    s.pendingPenalty = { type: null, amount: 0 };
    s.currentPlayerIndex = nextIndex(s);
    s.lastAction = `${playerId} draws 5 cards (Ace of Spades penalty)`;
    return { valid: true, state: s };
  }

  if (type === 'eight') {
    // Player is skipped — no draw, just lose turn
    s.pendingPenalty = { type: null, amount: 0 };
    s.currentPlayerIndex = nextIndex(s);
    s.lastAction = `${playerId} is skipped (8 penalty)`;
    return { valid: true, state: s };
  }

  // Normal draw — exactly one card, cannot play it immediately
  ensureDrawPile(s);
  if (s.drawPile.length === 0) {
    return { valid: false, reason: 'No cards left to draw' };
  }
  p.hand.push(s.drawPile.shift()!);
  s.currentPlayerIndex = nextIndex(s);
  s.lastAction = `${playerId} draws a card`;
  return { valid: true, state: s };
}

// ─── Skip turn (forced by 8) ──────────────────────────────────────────────────

/**
 * Call when the current player is force-skipped by an 8 and cannot answer.
 * This is equivalent to drawing (which resolves the skip without drawing).
 */
export function skipTurn502(
  state: Game502State,
  playerId: string,
): MoveResult {
  if (state.pendingPenalty.type !== 'eight') {
    return { valid: false, reason: 'No skip pending' };
  }
  return drawCard502(state, playerId);
}

// ─── Round scoring ────────────────────────────────────────────────────────────

function computeRoundScores(state: Game502State): Game502State {
  const s: Game502State = JSON.parse(JSON.stringify(state));

  for (const p of s.players) {
    if (p.eliminated) continue;
    const roundScore = p.hand.reduce((acc, c) => acc + cardPoints(c), 0);
    p.roundScore = roundScore;
    // Round winner scores 0
    if (p.playerId === s.roundWinnerId) {
      p.roundScore = 0;
    }
    p.score += p.roundScore;
  }

  // Eliminate players at/above 502, but NOT the round winner
  for (const p of s.players) {
    if (p.eliminated) continue;
    if (p.playerId === s.roundWinnerId) continue;
    if (p.score >= GAME_502_ELIMINATION) {
      p.eliminated = true;
    }
  }

  // Check match over
  const remaining = s.players.filter(p => !p.eliminated);
  if (remaining.length === 1) {
    s.matchWinnerId = remaining[0].playerId;
    s.phase = 'match_over';
  } else if (remaining.length === 0) {
    // Everyone eliminated simultaneously — lowest score wins
    const lowest = s.players.reduce((a, b) => a.score < b.score ? a : b);
    lowest.eliminated = false;
    s.matchWinnerId = lowest.playerId;
    s.phase = 'match_over';
  }

  return s;
}

// ─── Start next round ─────────────────────────────────────────────────────────

export function startNextRound502(
  state: Game502State,
  startingPlayerId: string,
): Game502State {
  const activePIds = state.players
    .filter(p => !p.eliminated)
    .map(p => p.playerId);

  // Re-init for active players; preserve cumulative scores
  const prevScores: Record<string, number> = {};
  for (const p of state.players) {
    prevScores[p.playerId] = p.score;
  }

  const deck = shuffle(buildDeck());

  const players: Game502PlayerState[] = activePIds.map(id => ({
    playerId: id,
    hand: deck.splice(0, GAME_502_HAND_SIZE),
    score: prevScores[id] ?? 0,
    eliminated: false,
    roundScore: 0,
  }));

  let startCard: Card;
  do {
    startCard = deck.shift()!;
    if (isForbiddenStartCard(startCard)) {
      deck.push(startCard);
    } else {
      break;
    }
  } while (true);

  const startIndex = activePIds.indexOf(startingPlayerId);

  return {
    phase: 'playing',
    players,
    drawPile: deck,
    discardPile: [startCard],
    currentPlayerIndex: startIndex >= 0 ? startIndex : 0,
    turnOrder: activePIds,
    pendingPenalty: { type: null, amount: 0 },
    declaredSuit: null,
    roundWinnerId: null,
    matchWinnerId: state.matchWinnerId,
    round: state.round + 1,
    lastAction: `Round ${state.round + 1} started`,
  };
}

// ─── Utility exports ──────────────────────────────────────────────────────────

export { cardPoints, topDiscard, currentPlayer, activePlayers };
