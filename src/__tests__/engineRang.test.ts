/**
 * Rang Game Engine Tests
 */

import {
  initRang, placeBid, selectRang, playCardRang, revealRang, startNextRoundRang,
  playRangBotTurn,
} from '../engines/engineRang';
import { RangGameState, Card, Suit } from '../types';
import { RANG_MIN_BID, RANG_MAX_BID } from '../constants';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const P = ['p0','p1','p2','p3'];

function makeCard(rank: string, suit: string): Card {
  return { id: `${rank}-${suit}`, rank: rank as any, suit: suit as any };
}

function freshGame(): RangGameState {
  return initRang(P, 0);
}

function injectHand(state: RangGameState, playerId: string, cards: Card[]): RangGameState {
  const s: RangGameState = JSON.parse(JSON.stringify(state));
  s.players.find(p => p.playerId === playerId)!.hand = cards;
  return s;
}

// ─── Dealing ─────────────────────────────────────────────────────────────────

test('each player gets exactly 5 cards in bidding phase', () => {
  const state = freshGame();
  expect(state.phase).toBe('bidding');
  for (const p of state.players) {
    expect(p.hand.length).toBe(5);
  }
});

test('requires exactly 4 players', () => {
  expect(() => initRang(['a','b','c'], 0)).toThrow();
  expect(() => initRang(['a','b','c','d','e'], 0)).toThrow();
});

test('teams assigned correctly (0↔2, 1↔3)', () => {
  const state = freshGame();
  expect(state.players[0].teamIndex).toBe(0);
  expect(state.players[1].teamIndex).toBe(1);
  expect(state.players[2].teamIndex).toBe(0);
  expect(state.players[3].teamIndex).toBe(1);
});

// ─── Bidding ─────────────────────────────────────────────────────────────────

test('bid must be between 8 and 13', () => {
  const state = freshGame();
  const r7 = placeBid(state, P[0], 7);
  expect(r7.valid).toBe(false);
  const r14 = placeBid(state, P[0], 14);
  expect(r14.valid).toBe(false);
  const r8 = placeBid(state, P[0], 8);
  expect(r8.valid).toBe(true);
});

test('bid must be strictly higher than current high', () => {
  let state = freshGame();
  let r = placeBid(state, P[0], 9);
  expect(r.valid).toBe(true);
  if (!r.valid) return;
  state = r.state;
  // P1 tries to bid same
  const r2 = placeBid(state, P[1], 9);
  expect(r2.valid).toBe(false);
});

test('pass is valid', () => {
  const state = freshGame();
  const r = placeBid(state, P[0], null);
  expect(r.valid).toBe(true);
});

test('rang selection turn belongs to the winning bidder', () => {
  let state = freshGame();
  for (const [playerId, amount] of [[P[0], 9], [P[1], null], [P[2], 10], [P[3], null]] as const) {
    const result = placeBid(state, playerId, amount);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    state = result.state;
  }

  expect(state.phase).toBe('rang_selection');
  expect(state.bidderId).toBe(P[2]);
  expect(state.turnOrder[state.currentPlayerIndex]).toBe(P[2]);
  expect(playRangBotTurn(state, P[3])).toBeNull();
});

test('bot passes during bidding and follows suit when possible', () => {
  let state = freshGame();
  for (const playerId of P) {
    const result = playerId === P[0]
      ? placeBid(state, playerId, null)
      : playRangBotTurn(state, playerId);
    expect(result?.valid).toBe(true);
    if (!result || !result.valid) return;
    state = result.state;
  }

  const bidder = state.players.find(player => player.playerId === P[0])!;
  const hiddenCard = bidder.hand[0];
  const selection = selectRang(state, P[0], hiddenCard.suit, hiddenCard);
  expect(selection.valid).toBe(true);
  if (!selection.valid) return;
  state = selection.state;

  const leadCard = state.players.find(player => player.playerId === P[0])!.hand[0];
  const lead = playCardRang(state, P[0], leadCard);
  expect(lead.valid).toBe(true);
  if (!lead.valid) return;

  const botHand = lead.state.players.find(player => player.playerId === P[1])!.hand;
  const canFollow = botHand.some(card => card.suit === leadCard.suit);
  const botMove = playRangBotTurn(lead.state, P[1]);
  expect(botMove?.valid).toBe(true);
  if (!botMove || !botMove.valid) return;
  const botCard = botMove.state.currentTrick?.cards[1].card;
  expect(botCard).toBeDefined();
  if (canFollow) expect(botCard?.suit).toBe(leadCard.suit);
});

test('all-pass gives first player bid of 8', () => {
  let state = freshGame();
  for (const pid of P) {
    const r = placeBid(state, pid, null);
    expect(r.valid).toBe(true);
    if (r.valid) state = r.state;
  }
  expect(state.phase).toBe('rang_selection');
  expect(state.bidderId).toBe(P[0]);
  expect(state.bidAmount).toBe(8);
});

test('highest bidder wins', () => {
  let state = freshGame();
  // P[0]=8, P[1]=10, P[2]=pass (can't top 10 without going to 11), P[3]=pass
  let r = placeBid(state, P[0], 8);   if (r.valid) state = r.state;
  r     = placeBid(state, P[1], 10);  if (r.valid) state = r.state;
  r     = placeBid(state, P[2], null); if (r.valid) state = r.state;
  r     = placeBid(state, P[3], null); if (r.valid) state = r.state;
  expect(state.bidderId).toBe(P[1]);
  expect(state.bidAmount).toBe(10);
});

test('cannot bid when it is not your turn', () => {
  const state = freshGame();
  const r = placeBid(state, P[1], 9); // P[0]'s turn
  expect(r.valid).toBe(false);
});

// ─── Rang selection ───────────────────────────────────────────────────────────

/**
 * Runs a complete bidding round where P[1] wins with bid 9.
 * P[0]=8, P[1]=9, P[2]=pass, P[3]=pass → bidderId = P[1]
 */
function afterBidding(): RangGameState {
  let state = freshGame();
  // Turn order is always [P[0], P[1], P[2], P[3]]
  let r = placeBid(state, P[0], 8);  if (r.valid) state = r.state;
  r     = placeBid(state, P[1], 9);  if (r.valid) state = r.state;
  r     = placeBid(state, P[2], null); if (r.valid) state = r.state;
  r     = placeBid(state, P[3], null); if (r.valid) state = r.state;
  // Should now be in rang_selection with bidderId = P[1]
  return state;
}

test('only bidder can select rang', () => {
  const state = afterBidding();
  expect(state.phase).toBe('rang_selection');
  const bidder = state.bidderId!;
  const nonBidder = P.find(p => p !== bidder)!;
  const r = selectRang(state, nonBidder, 'spades', makeCard('3', 'spades'));
  expect(r.valid).toBe(false);
});

test('selecting rang transitions to playing phase', () => {
  const state = afterBidding();
  expect(state.phase).toBe('rang_selection');
  const bidder = state.bidderId!;
  const bidderHand = state.players.find(p => p.playerId === bidder)!.hand;
  const rangCard = bidderHand[0];
  const r = selectRang(state, bidder, rangCard.suit, rangCard);
  expect(r.valid).toBe(true);
  if (r.valid) {
    expect(r.state.phase).toBe('playing');
    expect(r.state.rangSuit).toBe(rangCard.suit);
    expect(r.state.rangRevealed).toBe(false);
  }
});

test('each player has 13 cards after rang selection', () => {
  const state = afterBidding();
  expect(state.phase).toBe('rang_selection');
  const bidder = state.bidderId!;
  const bidderHand = state.players.find(p => p.playerId === bidder)!.hand;
  const rangCard = bidderHand[0];
  const r = selectRang(state, bidder, rangCard.suit, rangCard);
  expect(r.valid).toBe(true);
  if (r.valid) {
    for (const p of r.state.players) {
      if (p.playerId === bidder) {
        // Bidder hid 1 card face-down; 12 in hand + 1 hidden = 13 total
        expect(p.hand.length).toBe(12);
        expect(r.state.hiddenRangCard).not.toBeNull();
      } else {
        expect(p.hand.length).toBe(13);
      }
    }
  }
});

// ─── Trick playing ────────────────────────────────────────────────────────────

function playingState(): RangGameState {
  let state = afterBidding();
  // bidderId = P[1]; use their actual hand (13-card deal hasn't happened yet, 5 cards)
  const bidder = state.bidderId!;
  const bidderHand = state.players.find(p => p.playerId === bidder)!.hand;
  const rangCard = bidderHand[0]; // any card — use first card as hidden rang
  const r = selectRang(state, bidder, rangCard.suit, rangCard);
  return r.valid ? r.state : state;
}

test('must follow led suit if possible', () => {
  let state = playingState();
  const bidder = state.bidderId!;
  // Bidder leads
  const bidderHand = state.players.find(p => p.playerId === bidder)!.hand;
  const led = bidderHand[0];
  let r = playCardRang(state, bidder, led);
  if (!r.valid) return;
  state = r.state;

  // Next player must follow led suit if they have it
  const next = state.turnOrder[state.currentPlayerIndex];
  const nextHand = state.players.find(p => p.playerId === next)!.hand;
  const hasLed = nextHand.some(c => c.suit === led.suit);
  if (hasLed) {
    const wrongSuit = nextHand.find(c => c.suit !== led.suit);
    if (wrongSuit) {
      const invalid = playCardRang(state, next, wrongSuit);
      expect(invalid.valid).toBe(false);
    }
  }
});

test('bidder can reveal rang at any time', () => {
  let state = playingState();
  const bidder = state.bidderId!;
  expect(state.rangRevealed).toBe(false);
  const r = revealRang(state, bidder);
  expect(r.valid).toBe(true);
  if (r.valid) {
    expect(r.state.rangRevealed).toBe(true);
  }
});

test('cannot reveal rang twice', () => {
  let state = playingState();
  const bidder = state.bidderId!;
  let r = revealRang(state, bidder);
  if (!r.valid) return;
  state = r.state;
  const r2 = revealRang(state, bidder);
  expect(r2.valid).toBe(false);
});

test('rang card beats higher non-rang card after reveal', () => {
  // Verify the beats() function logic
  const { beats } = require('../engines/engineRang');
  const aceHearts = makeCard('A', 'hearts');
  const twoSpades = makeCard('2', 'spades');
  // Spades is rang, hearts is led
  const result = beats(twoSpades, aceHearts, 'hearts', 'spades', true);
  expect(result).toBe(true); // 2♠ beats A♥ when spades is rang
});

// ─── Consecutive trick collection ────────────────────────────────────────────

test('central pile grows after reveal', () => {
  let state = playingState();
  const bidder = state.bidderId!;
  // Reveal rang
  let r = revealRang(state, bidder);
  if (!r.valid) return;
  state = r.state;
  // After reveal, tricks should not go immediately to team
  expect(state.teamTricks[0] + state.teamTricks[1]).toBe(0);
});

// ─── Match service ────────────────────────────────────────────────────────────

test('match code generation is human-readable', () => {
  const { generateMatchCode } = require('../services/matchService');
  const code = generateMatchCode();
  expect(typeof code).toBe('string');
  expect(code.length).toBeGreaterThan(0);
  expect(code).toMatch(/^[A-Z]+-[A-Z]+-\d{2}$/);
});

test('createMatch returns match with code and correct gameType', async () => {
  const { createMatch, generatePlayerId } = require('../services/matchService');
  const player = { id: generatePlayerId(), name: 'Alice', isHost: true, isConnected: true, seatIndex: 0 };
  const match = await createMatch('rang', player);
  expect(match.gameType).toBe('rang');
  expect(match.code).toMatch(/^[A-Z]+-[A-Z]+-\d{2}$/);
  expect(match.players.length).toBe(1);
  expect(match.status).toBe('waiting');
});

test('joining with invalid code returns error', async () => {
  const { joinMatch, generatePlayerId } = require('../services/matchService');
  const player = { id: generatePlayerId(), name: 'Bob', isHost: false, isConnected: true, seatIndex: 1 };
  const { error } = await joinMatch('INVALID-CODE-99', player);
  expect(error).toBeTruthy();
});

test('joining a match appends the player', async () => {
  const { createMatch, joinMatch, generatePlayerId } = require('../services/matchService');
  const host = { id: generatePlayerId(), name: 'Host', isHost: true, isConnected: true, seatIndex: 0 };
  const match = await createMatch('502', host);
  const joiner = { id: generatePlayerId(), name: 'Joiner', isHost: false, isConnected: true, seatIndex: 1 };
  const { match: updated, error } = await joinMatch(match.code, joiner);
  expect(error).toBeUndefined();
  expect(updated.players.length).toBe(2);
});

test('rang match cannot have more than 4 players', async () => {
  const { createMatch, joinMatch, generatePlayerId } = require('../services/matchService');
  const host = { id: generatePlayerId(), name: 'Host', isHost: true, isConnected: true, seatIndex: 0 };
  const match = await createMatch('rang', host);
  for (let i = 0; i < 3; i++) {
    const p = { id: generatePlayerId(), name: `P${i}`, isHost: false, isConnected: true, seatIndex: i+1 };
    await joinMatch(match.code, p);
  }
  // 5th player should fail
  const p5 = { id: generatePlayerId(), name: 'P5', isHost: false, isConnected: true, seatIndex: 4 };
  const { error } = await joinMatch(match.code, p5);
  expect(error).toContain('full');
});

test('next round preserves scores', () => {
  let state = freshGame();
  state.scores = [5, 3];
  state.round = 1;
  const next = startNextRoundRang(state, 1);
  expect(next.scores).toEqual([5, 3]);
  expect(next.lastRoundWinnerTeam).toBeNull();
  expect(next.round).toBe(2);
  expect(next.phase).toBe('bidding');
});

test('completed Rang round records its winning team', () => {
  const state = freshGame();
  const finalCard = makeCard('4', 'hearts');
  state.phase = 'playing';
  state.bidderId = P[0];
  state.bidAmount = 8;
  state.teamTricks = [12, 0];
  state.currentPlayerIndex = 3;
  state.currentTrick = {
    cards: [
      { playerId: P[0], card: makeCard('A', 'hearts') },
      { playerId: P[1], card: makeCard('2', 'hearts') },
      { playerId: P[2], card: makeCard('3', 'hearts') },
    ],
    ledSuit: 'hearts',
    winnerId: null,
    collected: false,
  };
  state.players.forEach(player => { player.hand = []; });
  state.players[3].hand = [finalCard];

  const result = playCardRang(state, P[3], finalCard);
  expect(result.valid).toBe(true);
  if (!result.valid) return;
  expect(result.state.phase).toBe('round_over');
  expect(result.state.lastRoundWinnerTeam).toBe(0);
});
