/**
 * Rang Game Engine
 * All authoritative game logic — no UI dependencies.
 */

import { Card, Suit, RangGameState, RangPlayerState, RangBid, RangTrick } from '../types';
import { buildDeck, shuffle, rankValue } from './deckUtils';
import {
  RANG_PLAYER_COUNT,
  RANG_INITIAL_DEAL,
  RANG_MIN_BID,
  RANG_MAX_BID,
  RANG_TRICKS_PER_HAND,
  RANG_TARGET_SCORE,
} from '../constants';

function createMatchRunId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

// ─── State clone (preserves _remainingDeck) ──────────────────────────────────

function cloneState(state: RangGameState): RangGameState {
  const remaining = (state as any)._remainingDeck as Card[] | undefined;
  const clone = JSON.parse(JSON.stringify(state)) as RangGameState;
  if (remaining) (clone as any)._remainingDeck = [...remaining];
  return clone;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function currentPlayer(state: RangGameState): RangPlayerState {
  const id = state.turnOrder[state.currentPlayerIndex];
  const p = state.players.find(p => p.playerId === id);
  if (!p) throw new Error(`Current player ${id} not found`);
  return p;
}

function nextPlayerIndex(state: RangGameState): number {
  return (state.currentPlayerIndex + 1) % RANG_PLAYER_COUNT;
}

function playerById(state: RangGameState, id: string): RangPlayerState {
  const p = state.players.find(p => p.playerId === id);
  if (!p) throw new Error(`Player ${id} not found`);
  return p;
}

function teamOf(state: RangGameState, playerId: string): 0 | 1 {
  return playerById(state, playerId).teamIndex;
}

/** Highest bidder from current bids array. null if no bids yet. */
function highestBidder(bids: RangBid[]): (RangBid & { amount: number }) | null {
  const actual = bids.filter(
    (bid): bid is RangBid & { amount: number } => bid.amount !== null,
  );
  if (actual.length === 0) return null;
  return actual.reduce((a, b) => (b.amount > a.amount ? b : a));
}

// ─── Init ─────────────────────────────────────────────────────────────────────

/**
 * Initialise a Rang game.
 * playerIds[0] & [2] = Team A; playerIds[1] & [3] = Team B.
 * Seats: 0=bottom, 1=right, 2=top, 3=left (clockwise).
 */
export function initRang(
  playerIds: string[],
  dealerIndex: number = 0,
): RangGameState {
  if (playerIds.length !== RANG_PLAYER_COUNT) {
    throw new Error('Rang requires exactly 4 players');
  }

  const deck = shuffle(buildDeck());

  // Assign teams: opposite seats are partners (0↔2, 1↔3)
  const players: RangPlayerState[] = playerIds.map((id, i) => ({
    playerId: id,
    hand: [],
    teamIndex: (i % 2 === 0 ? 0 : 1) as 0 | 1,
    seatIndex: i,
  }));

  // Deal initial 5 cards to each player (clockwise from dealer+1)
  const startSeat = (dealerIndex + 1) % RANG_PLAYER_COUNT;
  const dealOrder = [...Array(RANG_PLAYER_COUNT)].map(
    (_, i) => players[(startSeat + i) % RANG_PLAYER_COUNT],
  );
  for (const p of dealOrder) {
    p.hand = deck.splice(0, RANG_INITIAL_DEAL);
  }

  // Bidding always starts from playerIds[0] (seat 0 / first to join).
  // This keeps the turn order stable regardless of who dealt.
  const turnOrder = playerIds; // [p0, p1, p2, p3] always

  // Store remaining deck for after rang selection
  const remainingDeck = [...deck];

  const state: RangGameState = {
    phase: 'bidding',
    players,
    bids: [],
    bidderId: null,
    bidAmount: 0,
    rangSuit: null,
    hiddenRangCard: null,
    rangRevealed: false,
    turnOrder,
    currentPlayerIndex: 0,  // P[0] bids first
    currentTrick: null,
    centralPile: [],
    teamTricks: [0, 0],
    lastTrickWinnerId: null,
    consecutiveTrickWinnerId: null,
    consecutiveTrickCount: 0,
    scores: [0, 0],
    lastRoundWinnerTeam: null,
    round: 1,
    matchWinnerTeam: null,
    matchRunId: createMatchRunId(),
    lastAction: 'Bidding phase started',
  };

  // Attach remaining deck as a non-enumerable internal field
  (state as any)._remainingDeck = remainingDeck;
  return state;
}

// ─── Bidding ─────────────────────────────────────────────────────────────────

export type RangMoveResult =
  | { valid: true; state: RangGameState }
  | { valid: false; reason: string };

export function placeBid(
  state: RangGameState,
  playerId: string,
  amount: number | null, // null = pass
): RangMoveResult {
  if (state.phase !== 'bidding') {
    return { valid: false, reason: 'Not in bidding phase' };
  }
  const cp = currentPlayer(state);
  if (cp.playerId !== playerId) {
    return { valid: false, reason: 'Not your turn to bid' };
  }
  if (amount !== null && (amount < RANG_MIN_BID || amount > RANG_MAX_BID)) {
    return { valid: false, reason: `Bid must be between ${RANG_MIN_BID} and ${RANG_MAX_BID}` };
  }
  // Bid must be strictly higher than the current highest
  const best = highestBidder(state.bids);
  if (amount !== null && best && amount <= best.amount) {
    return { valid: false, reason: `Bid must be higher than current high of ${best.amount}` };
  }

  const s: RangGameState = cloneState(state);
  s.bids.push({ playerId, amount });

  const action = amount === null ? `${playerId} passes` : `${playerId} bids ${amount}`;

  // Check if all 4 players have bid/passed
  if (s.bids.length === RANG_PLAYER_COUNT) {
    const winner = highestBidder(s.bids);
    if (winner) {
      s.bidderId = winner.playerId;
      s.bidAmount = winner.amount;
      s.currentPlayerIndex = s.turnOrder.indexOf(winner.playerId);
      s.phase = 'rang_selection';
      s.lastAction = `${action}. ${winner.playerId} wins bid at ${winner.amount}`;
    } else {
      // All passed — first player becomes bidder with bid 8
      s.bidderId = s.turnOrder[0];
      s.bidAmount = RANG_MIN_BID;
      s.currentPlayerIndex = 0;
      s.phase = 'rang_selection';
      s.lastAction = `All players passed. ${s.bidderId} becomes bidder with bid 8`;
    }
    return { valid: true, state: s };
  }

  s.currentPlayerIndex = nextPlayerIndex(s);
  s.lastAction = action;
  return { valid: true, state: s };
}

// ─── Rang selection ───────────────────────────────────────────────────────────

export function selectRang(
  state: RangGameState,
  playerId: string,
  suit: Suit,
  cardToHide: Card,
): RangMoveResult {
  if (state.phase !== 'rang_selection') {
    return { valid: false, reason: 'Not in rang selection phase' };
  }
  if (state.bidderId !== playerId) {
    return { valid: false, reason: 'Only the bidder can select rang' };
  }

  const s: RangGameState = cloneState(state);

  // Deal remaining cards first so everyone has 13
  const remaining = (s as any)._remainingDeck as Card[] | undefined;
  if (remaining && remaining.length > 0) {
    for (const p of s.players) {
      const needed = RANG_TRICKS_PER_HAND - p.hand.length;
      if (needed > 0) p.hand.push(...remaining.splice(0, needed));
    }
    delete (s as any)._remainingDeck;
  }

  // Now validate the hide card against the full 13-card hand
  const bidderState = playerById(s, playerId);
  if (!bidderState.hand.find(c => c.id === cardToHide.id)) {
    return { valid: false, reason: 'Card to hide not in your hand' };
  }
  if (cardToHide.suit !== suit) {
    return { valid: false, reason: 'Hidden card must match the declared rang suit' };
  }

  // Remove hidden card from bidder's hand (placed face-down)
  bidderState.hand = bidderState.hand.filter(c => c.id !== cardToHide.id);

  s.rangSuit = suit;
  s.hiddenRangCard = cardToHide;
  s.rangRevealed = false;

  // Bidder leads first trick
  const bidderIndex = s.turnOrder.indexOf(playerId);
  s.currentPlayerIndex = bidderIndex;
  s.phase = 'playing';
  s.currentTrick = {
    cards: [],
    ledSuit: 'spades',
    winnerId: null,
    collected: false,
  };

  s.lastAction = `${playerId} selected rang suit: ${suit} (hidden)`;
  return { valid: true, state: s };
}

// ─── Reveal rang ──────────────────────────────────────────────────────────────

export function revealRang(
  state: RangGameState,
  playerId: string,
): RangMoveResult {
  if (state.phase !== 'playing') {
    return { valid: false, reason: 'Not in playing phase' };
  }
  if (state.rangRevealed) {
    return { valid: false, reason: 'Rang already revealed' };
  }

  // Bidder can reveal any time, OR current player can reveal when they can't follow suit
  const cp = currentPlayer(state);
  const isBidder = state.bidderId === playerId;
  const isCurrentPlayer = cp.playerId === playerId;

  if (!isBidder && !isCurrentPlayer) {
    return { valid: false, reason: 'Only the bidder or current player can reveal rang' };
  }

  const s: RangGameState = cloneState(state);
  s.rangRevealed = true;

  // Add hidden rang card back to bidder's hand (it comes into play now)
  if (s.hiddenRangCard) {
    const bidderState = playerById(s, s.bidderId!);
    bidderState.hand.push(s.hiddenRangCard);
    s.hiddenRangCard = null;
  }

  s.lastAction = `Rang revealed! Trump suit: ${s.rangSuit}`;
  return { valid: true, state: s };
}

// ─── Play card (trick-taking) ─────────────────────────────────────────────────

export function canFollowSuit(state: RangGameState, playerId: string, ledSuit: Suit): boolean {
  const player = playerById(state, playerId);
  return player.hand.some(c => c.suit === ledSuit);
}

export function playCardRang(
  state: RangGameState,
  playerId: string,
  card: Card,
): RangMoveResult {
  if (state.phase !== 'playing') {
    return { valid: false, reason: 'Not in playing phase' };
  }
  const cp = currentPlayer(state);
  if (cp.playerId !== playerId) {
    return { valid: false, reason: 'Not your turn' };
  }
  const player = playerById(state, playerId);
  if (!player.hand.find(c => c.id === card.id)) {
    return { valid: false, reason: 'Card not in your hand' };
  }

  let s: RangGameState = cloneState(state);
  const trick = s.currentTrick!;

  // First card of the trick sets the led suit
  if (trick.cards.length === 0) {
    trick.ledSuit = card.suit;
  } else {
    // Must follow led suit if possible
    const playerState = playerById(s, playerId);
    const hasLedSuit = playerState.hand.some(c => c.suit === trick.ledSuit);
    if (hasLedSuit && card.suit !== trick.ledSuit) {
      return { valid: false, reason: `Must follow led suit: ${trick.ledSuit}` };
    }

    // If can't follow suit and rang is hidden, player may reveal
    if (!hasLedSuit && !s.rangRevealed && card.suit === s.rangSuit) {
      // Auto-reveal rang when player plays a rang card while rang is hidden
      s.rangRevealed = true;
      if (s.hiddenRangCard) {
        const bidderState = playerById(s, s.bidderId!);
        bidderState.hand.push(s.hiddenRangCard);
        s.hiddenRangCard = null;
      }
      s.lastAction = `Rang revealed by ${playerId}! Trump: ${s.rangSuit}`;
    }
  }

  // Remove card from hand
  const playerState = playerById(s, playerId);
  playerState.hand = playerState.hand.filter(c => c.id !== card.id);
  trick.cards.push({ playerId, card });

  // All 4 players have played — resolve the trick
  if (trick.cards.length === RANG_PLAYER_COUNT) {
    const winnerId = resolveTrick(s, trick);
    trick.winnerId = winnerId;
    trick.collected = false;
    s.lastTrickWinnerId = winnerId;

    s.lastAction = `Trick won by ${winnerId}`;

    if (s.rangRevealed) {
      // Tricks accumulate in central pile until same player wins consecutively
      s.centralPile.push({ ...trick });
      const resolved = resolveConsecutive(s, winnerId);
      s = resolved;
    } else {
      // Before reveal — trick goes directly to winning team
      const winTeam = teamOf(s, winnerId);
      s.teamTricks[winTeam] += 1;
    }

    // Start next trick
    const winnerIndex = s.turnOrder.indexOf(winnerId);
    s.currentPlayerIndex = winnerIndex;
    s.currentTrick = {
      cards: [],
      ledSuit: 'spades',
      winnerId: null,
      collected: false,
    };

    // Check if all 13 tricks played
    const totalTricksPlayed = s.teamTricks[0] + s.teamTricks[1] + s.centralPile.length;
    if (totalTricksPlayed === RANG_TRICKS_PER_HAND) {
      return { valid: true, state: finalizeRound(s) };
    }
  } else {
    s.currentPlayerIndex = nextPlayerIndex(s);
    s.lastAction = `${playerId} played ${card.rank} of ${card.suit}`;
  }

  return { valid: true, state: s };
}

export function playRangBotTurn(state: RangGameState, playerId: string): RangMoveResult | null {
  if (state.phase === 'rang_selection') {
    if (state.bidderId !== playerId) return null;
  } else if (state.turnOrder[state.currentPlayerIndex] !== playerId) {
    return null;
  }

  if (state.phase === 'bidding') {
    return placeBid(state, playerId, null);
  }

  const player = playerById(state, playerId);
  if (state.phase === 'rang_selection') {
    const suitCounts = player.hand.reduce<Partial<Record<Suit, number>>>((counts, card) => {
      counts[card.suit] = (counts[card.suit] ?? 0) + 1;
      return counts;
    }, {});
    const suit = (Object.keys(suitCounts) as Suit[])
      .sort((a, b) => (suitCounts[b] ?? 0) - (suitCounts[a] ?? 0))[0];
    if (!suit) return null;
    const cardToHide = player.hand
      .filter(card => card.suit === suit)
      .sort((a, b) => rankValue(a.rank) - rankValue(b.rank))[0];
    return selectRang(state, playerId, suit, cardToHide);
  }

  if (state.phase === 'playing') {
    const ledSuit = state.currentTrick?.cards[0]?.card.suit;
    const followingSuit = ledSuit
      ? player.hand.filter(card => card.suit === ledSuit)
      : [];
    const legalCards = followingSuit.length > 0 ? followingSuit : player.hand;
    const card = [...legalCards].sort((a, b) => rankValue(a.rank) - rankValue(b.rank))[0];
    if (card) return playCardRang(state, playerId, card);
    if (playerId === state.bidderId && state.hiddenRangCard) {
      return revealRang(state, playerId);
    }
    return null;
  }

  return null;
}

// ─── Trick resolution ─────────────────────────────────────────────────────────

function resolveTrick(state: RangGameState, trick: RangTrick): string {
  const { ledSuit, cards } = trick;
  const rang = state.rangSuit;

  let winner = cards[0];

  for (let i = 1; i < cards.length; i++) {
    const challenger = cards[i];
    if (beats(challenger.card, winner.card, ledSuit, rang, state.rangRevealed)) {
      winner = challenger;
    }
  }

  return winner.playerId;
}

/** Returns true if `a` beats `b` given ledSuit and rang (trump). */
function beats(
  a: Card,
  b: Card,
  ledSuit: Suit,
  rangSuit: Suit | null,
  rangRevealed: boolean,
): boolean {
  if (rangRevealed && rangSuit) {
    const aIsRang = a.suit === rangSuit;
    const bIsRang = b.suit === rangSuit;
    if (aIsRang && !bIsRang) return true;
    if (!aIsRang && bIsRang) return false;
    if (aIsRang && bIsRang) return rankValue(a.rank) > rankValue(b.rank);
  }

  // No rang or neither is rang — higher card of led suit wins
  const aIsLed = a.suit === ledSuit;
  const bIsLed = b.suit === ledSuit;
  if (aIsLed && !bIsLed) return true;
  if (!aIsLed && bIsLed) return false;
  if (aIsLed && bIsLed) return rankValue(a.rank) > rankValue(b.rank);

  // Neither follows led suit — first played holds
  return false;
}

// ─── Consecutive trick collection ────────────────────────────────────────────

/**
 * After rang is revealed, the same PLAYER (not team) must win two consecutive
 * tricks for their team to collect the entire central pile.
 */
function resolveConsecutive(state: RangGameState, winnerId: string): RangGameState {
  const s = state;

  if (s.consecutiveTrickWinnerId === winnerId) {
    s.consecutiveTrickCount += 1;
  } else {
    s.consecutiveTrickWinnerId = winnerId;
    s.consecutiveTrickCount = 1;
  }

  if (s.consecutiveTrickCount >= 2) {
    // Collect all tricks in central pile
    const winTeam = teamOf(s, winnerId);
    s.teamTricks[winTeam] += s.centralPile.length;
    s.centralPile = [];
    s.consecutiveTrickWinnerId = null;
    s.consecutiveTrickCount = 0;
    s.lastAction = `${winnerId} wins consecutive trick — Team ${winTeam === 0 ? 'A' : 'B'} collects the pile!`;
  }

  return s;
}

// ─── Round finalization ───────────────────────────────────────────────────────

function finalizeRound(state: RangGameState): RangGameState {
  const s: RangGameState = cloneState(state);

  // Any remaining tricks in central pile go to whichever team won the last trick
  if (s.centralPile.length > 0) {
    if (!s.lastTrickWinnerId) {
      throw new Error('Cannot award the central pile without a last trick winner');
    }
    const winTeam = teamOf(s, s.lastTrickWinnerId);
    s.teamTricks[winTeam] += s.centralPile.length;
    s.centralPile = [];
  }

  const totalTricks = s.teamTricks[0] + s.teamTricks[1];
  if (totalTricks !== RANG_TRICKS_PER_HAND) {
    throw new Error(`Expected ${RANG_TRICKS_PER_HAND} tricks at round end, got ${totalTricks}`);
  }

  const bidTeam = teamOf(s, s.bidderId!);
  const defTeam: 0 | 1 = bidTeam === 0 ? 1 : 0;
  const bidMet = s.teamTricks[bidTeam] >= s.bidAmount;

  if (bidMet) {
    s.scores[bidTeam] += s.bidAmount;
    s.lastRoundWinnerTeam = bidTeam;
    s.lastAction = `Bidding team wins round! Collected ${s.teamTricks[bidTeam]}/${s.bidAmount} tricks.`;
  } else {
    s.scores[defTeam] += s.teamTricks[defTeam];
    s.lastRoundWinnerTeam = defTeam;
    s.lastAction = `Defending team wins round! Bidding team only got ${s.teamTricks[bidTeam]}/${s.bidAmount} tricks.`;
  }

  const matchWinnerTeam = s.scores[bidTeam] >= RANG_TARGET_SCORE
    ? bidTeam
    : s.scores[defTeam] >= RANG_TARGET_SCORE
      ? defTeam
      : null;

  if (matchWinnerTeam !== null) {
    s.matchWinnerTeam = matchWinnerTeam;
    s.phase = 'match_over';
    s.lastAction = `Team ${matchWinnerTeam === 0 ? 'A' : 'B'} wins the match!`;
  } else {
    s.phase = 'round_over';
  }
  return s;
}

// ─── Next round ───────────────────────────────────────────────────────────────

export function startNextRoundRang(
  state: RangGameState,
  newDealerIndex: number,
): RangGameState {
  const prevScores = state.scores;
  const newState = initRang(
    state.players.map(p => p.playerId),
    newDealerIndex,
  ) as any;

  newState.scores = prevScores;
  newState.round = state.round + 1;
  newState.matchRunId = state.matchRunId ?? newState.matchRunId;
  newState.lastAction = `Round ${state.round + 1} started`;
  return newState as RangGameState;
}

// ─── Utility ─────────────────────────────────────────────────────────────────

export { currentPlayer, playerById, teamOf, highestBidder, beats, resolveTrick };
