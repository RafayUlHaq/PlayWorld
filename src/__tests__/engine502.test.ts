/**
 * 502 Game Engine Tests
 */

import {
  initGame502, playCard502, drawCard502, canPlayCard, getLegalMoves,
} from '../engines/engine502';
import { buildDeck, shuffle } from '../engines/deckUtils';
import { Card, Game502State, Suit } from '../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeCard(rank: string, suit: string): Card {
  return { id: `${rank}-${suit}`, rank: rank as any, suit: suit as any };
}

const P1 = 'player1';
const P2 = 'player2';
const P3 = 'player3';
const P4 = 'player4';
const names = { [P1]: 'Alice', [P2]: 'Bob', [P3]: 'Carol', [P4]: 'Dave' };

function twoPlayerGame(): Game502State {
  return initGame502([P1, P2], names, P1);
}

function injectCards(state: Game502State, playerId: string, cards: Card[]): Game502State {
  const s: Game502State = JSON.parse(JSON.stringify(state));
  const p = s.players.find(p => p.playerId === playerId)!;
  p.hand = cards;
  return s;
}

function injectDiscard(state: Game502State, card: Card): Game502State {
  const s: Game502State = JSON.parse(JSON.stringify(state));
  s.discardPile = [card];
  s.declaredSuit = null;
  return s;
}

// ─── Deck / Deal ──────────────────────────────────────────────────────────────

test('deck has 52 unique cards', () => {
  const deck = buildDeck();
  expect(deck.length).toBe(52);
  const ids = new Set(deck.map(c => c.id));
  expect(ids.size).toBe(52);
});

test('each player gets 7 cards', () => {
  const state = initGame502([P1, P2, P3], names, P1);
  for (const p of state.players) {
    expect(p.hand.length).toBe(7);
  }
});

test('starting card is never 2, J, A, or 7♥', () => {
  for (let i = 0; i < 50; i++) {
    const state = twoPlayerGame();
    const top = state.discardPile[0];
    expect(top.rank).not.toBe('2');
    expect(top.rank).not.toBe('J');
    expect(top.rank).not.toBe('A');
    expect(top.rank === '7' && top.suit === 'hearts').toBe(false);
  }
});

test('rejects fewer than 2 or more than 6 players', () => {
  expect(() => initGame502([P1], names, P1)).toThrow();
  expect(() => initGame502([P1,P2,P3,P4,'p5','p6','p7'], names, P1)).toThrow();
});

// ─── Normal play ──────────────────────────────────────────────────────────────

test('can play card matching suit', () => {
  const state = twoPlayerGame();
  const top   = state.discardPile[0];
  const sameSuit: Card = makeCard('3', top.suit);
  expect(canPlayCard(state, sameSuit)).toBe(true);
});

test('can play card matching rank', () => {
  const state = twoPlayerGame();
  const top   = state.discardPile[0];
  const differentSuit: Suit = top.suit === 'hearts' ? 'spades' : 'hearts';
  const sameRank: Card = makeCard(top.rank, differentSuit);
  expect(canPlayCard(state, sameRank)).toBe(true);
});

test('cannot play unrelated card', () => {
  let state = twoPlayerGame();
  state = injectDiscard(state, makeCard('3', 'hearts'));
  const unrelated = makeCard('5', 'spades');
  expect(canPlayCard(state, unrelated)).toBe(false);
});

test('draw advances turn to next player', () => {
  const state = twoPlayerGame();
  expect(state.currentPlayerIndex).toBe(0);
  const result = drawCard502(state, P1);
  expect(result.valid).toBe(true);
  if (result.valid) {
    expect(result.state.currentPlayerIndex).toBe(1);
    // P1's hand grew by 1
    const p1 = result.state.players.find(p => p.playerId === P1)!;
    expect(p1.hand.length).toBe(8);
  }
});

test('cannot play when it is not your turn', () => {
  const state = twoPlayerGame(); // P1 starts
  const p2Card = state.players.find(p => p.playerId === P2)!.hand[0];
  const result = playCard502(state, P2, p2Card);
  expect(result.valid).toBe(false);
});

// ─── Jack ──────────────────────────────────────────────────────────────────────

test('Jack is wild — can be played on any card', () => {
  let state = twoPlayerGame();
  state = injectDiscard(state, makeCard('3', 'hearts'));
  const jack = makeCard('J', 'spades');
  expect(canPlayCard(state, jack)).toBe(true);
});

test('playing Jack requires a declared suit', () => {
  let state = twoPlayerGame();
  const jack = makeCard('J', 'spades');
  state = injectCards(state, P1, [jack]);
  const result = playCard502(state, P1, jack); // no declared suit
  expect(result.valid).toBe(false);
});

test('after Jack, next player must follow declared suit', () => {
  let state = twoPlayerGame();
  const jack = makeCard('J', 'spades');
  state = injectCards(state, P1, [jack]);
  const playResult = playCard502(state, P1, jack, 'diamonds');
  expect(playResult.valid).toBe(true);
  if (playResult.valid) {
    const newState = playResult.state;
    expect(newState.declaredSuit).toBe('diamonds');
    // A clubs card should NOT be playable
    expect(canPlayCard(newState, makeCard('5', 'clubs'))).toBe(false);
    // A diamonds card should be playable
    expect(canPlayCard(newState, makeCard('5', 'diamonds'))).toBe(true);
  }
});

// ─── 7 of Hearts ─────────────────────────────────────────────────────────────

test('7♥ ends the round immediately', () => {
  let state = twoPlayerGame();
  const sevenHearts = makeCard('7', 'hearts');
  state = injectCards(state, P1, [sevenHearts, makeCard('3', 'clubs')]);
  const result = playCard502(state, P1, sevenHearts);
  expect(result.valid).toBe(true);
  if (result.valid) {
    expect(result.state.phase).toBe('round_over');
    expect(result.state.roundWinnerId).toBe(P1);
  }
});

// ─── 2 penalty stacking ───────────────────────────────────────────────────────

test('playing a 2 creates a 2-card penalty', () => {
  let state = twoPlayerGame();
  state = injectDiscard(state, makeCard('3', 'spades'));
  const two = makeCard('2', 'spades');
  state = injectCards(state, P1, [two]);
  const result = playCard502(state, P1, two);
  expect(result.valid).toBe(true);
  if (result.valid) {
    expect(result.state.pendingPenalty.type).toBe('two');
    expect(result.state.pendingPenalty.amount).toBe(2);
  }
});

test('stacking two 2s gives 4-card penalty', () => {
  let state = twoPlayerGame();
  state = injectDiscard(state, makeCard('3', 'spades'));
  const two1 = makeCard('2', 'spades');
  state = injectCards(state, P1, [two1]);
  let r = playCard502(state, P1, two1);
  expect(r.valid).toBe(true);
  if (!r.valid) return;

  const two2 = makeCard('2', 'hearts');
  r.state = injectCards(r.state, P2, [two2]);
  const r2 = playCard502(r.state, P2, two2);
  expect(r2.valid).toBe(true);
  if (r2.valid) {
    expect(r2.state.pendingPenalty.amount).toBe(4);
  }
});

test('drawing with pending 2 penalty takes all cards', () => {
  let state = twoPlayerGame();
  state.pendingPenalty = { type: 'two', amount: 4 };
  // advance to P2
  state.currentPlayerIndex = 1;
  const p2Before = state.players.find(p => p.playerId === P2)!.hand.length;
  const result = drawCard502(state, P2);
  expect(result.valid).toBe(true);
  if (result.valid) {
    const p2After = result.state.players.find(p => p.playerId === P2)!.hand.length;
    expect(p2After).toBe(p2Before + 4);
    expect(result.state.pendingPenalty.type).toBeNull();
  }
});

// ─── Ace of Spades ────────────────────────────────────────────────────────────

test('Ace of Spades creates 5-card penalty', () => {
  let state = twoPlayerGame();
  state = injectDiscard(state, makeCard('3', 'spades'));
  const aceSpades = makeCard('A', 'spades');
  state = injectCards(state, P1, [aceSpades]);
  const result = playCard502(state, P1, aceSpades);
  expect(result.valid).toBe(true);
  if (result.valid) {
    expect(result.state.pendingPenalty.type).toBe('ace_spades');
    expect(result.state.pendingPenalty.amount).toBe(5);
  }
});

test('Ace of Hearts can pass the A♠ penalty', () => {
  let state = twoPlayerGame();
  state.pendingPenalty = { type: 'ace_spades', amount: 5 };
  state.currentPlayerIndex = 1;
  const aceHearts = makeCard('A', 'hearts');
  state = injectCards(state, P2, [aceHearts]);
  const result = playCard502(state, P2, aceHearts);
  expect(result.valid).toBe(true);
  if (result.valid) {
    expect(result.state.pendingPenalty.type).toBe('ace_spades');
  }
});

test('A♠ penalty never stacks beyond 5', () => {
  let state = twoPlayerGame();
  state.pendingPenalty = { type: 'ace_spades', amount: 5 };
  state.currentPlayerIndex = 1;
  const ace2 = makeCard('A', 'hearts');
  state = injectCards(state, P2, [ace2]);
  const r = playCard502(state, P2, ace2);
  if (r.valid) {
    expect(r.state.pendingPenalty.amount).toBe(5);
  }
});

// ─── 8 skip ───────────────────────────────────────────────────────────────────

test('playing an 8 sets a skip penalty', () => {
  let state = twoPlayerGame();
  state = injectDiscard(state, makeCard('3', 'spades'));
  const eight = makeCard('8', 'spades');
  state = injectCards(state, P1, [eight]);
  const result = playCard502(state, P1, eight);
  expect(result.valid).toBe(true);
  if (result.valid) {
    expect(result.state.pendingPenalty.type).toBe('eight');
  }
});

test('drawing with pending 8 skip loses turn without drawing', () => {
  let state = twoPlayerGame();
  state.pendingPenalty = { type: 'eight', amount: 1 };
  state.currentPlayerIndex = 1;
  const p2Before = state.players.find(p => p.playerId === P2)!.hand.length;
  const result = drawCard502(state, P2);
  expect(result.valid).toBe(true);
  if (result.valid) {
    const p2After = result.state.players.find(p => p.playerId === P2)!.hand.length;
    expect(p2After).toBe(p2Before); // no draw
    expect(result.state.currentPlayerIndex).toBe(0); // back to P1
  }
});

// ─── Penalty priority ─────────────────────────────────────────────────────────

test('cannot play non-response card during pending 2 penalty', () => {
  let state = twoPlayerGame();
  state.pendingPenalty = { type: 'two', amount: 2 };
  state.currentPlayerIndex = 1;
  const normalCard = makeCard('5', 'hearts');
  expect(canPlayCard(state, normalCard)).toBe(false);
});

test('can only play 2 during pending 2 penalty', () => {
  let state = twoPlayerGame();
  state.pendingPenalty = { type: 'two', amount: 2 };
  state.currentPlayerIndex = 1;
  expect(canPlayCard(state, makeCard('2', 'hearts'))).toBe(true);
  expect(canPlayCard(state, makeCard('J', 'spades'))).toBe(false);
  expect(canPlayCard(state, makeCard('7', 'hearts'))).toBe(false);
});

// ─── Scoring ──────────────────────────────────────────────────────────────────

test('round winner scores 0', () => {
  let state = twoPlayerGame();
  const sevenHearts = makeCard('7', 'hearts');
  state = injectCards(state, P1, [sevenHearts]);
  const result = playCard502(state, P1, sevenHearts);
  expect(result.valid).toBe(true);
  if (result.valid) {
    const p1 = result.state.players.find(p => p.playerId === P1)!;
    expect(p1.roundScore).toBe(0);
  }
});

// ─── Elimination ──────────────────────────────────────────────────────────────

test('player eliminated when score reaches 502', () => {
  let state = twoPlayerGame();
  // Manually set score to above 502 for P2
  state.players.find(p => p.playerId === P2)!.score = 475;
  // End round with P1 winning
  const sevenHearts = makeCard('7', 'hearts');
  state = injectCards(state, P1, [sevenHearts]);
  // Give P2 a 30-point card in hand
  state = injectCards(state, P2, [makeCard('J', 'spades'), makeCard('J', 'hearts')]);
  const result = playCard502(state, P1, sevenHearts);
  expect(result.valid).toBe(true);
  if (result.valid) {
    const p2 = result.state.players.find(p => p.playerId === P2)!;
    expect(p2.score).toBeGreaterThanOrEqual(502);
    expect(p2.eliminated).toBe(true);
  }
});

test('round winner immunity from elimination', () => {
  let state = twoPlayerGame();
  // P1 has 500 pts, plays last card to win
  state.players.find(p => p.playerId === P1)!.score = 500;
  const topCard = state.discardPile[state.discardPile.length - 1];
  // Give P1 exactly one matching card to empty hand
  const matchCard = makeCard(topCard.rank, topCard.suit === 'hearts' ? 'spades' : 'hearts');
  state = injectCards(state, P1, [matchCard]);
  // This card matches by rank — P1 empties hand
  const result = playCard502(state, P1, matchCard);
  if (result.valid && result.state.phase === 'round_over') {
    const p1 = result.state.players.find(p => p.playerId === P1)!;
    // P1 wins, scores 0 this round, total stays 500 — not eliminated
    expect(p1.score).toBe(500);
    expect(p1.eliminated).toBe(false);
  }
});
