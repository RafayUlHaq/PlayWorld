/**
 * Match service — handles lobby creation, joining, and real-time sync.
 * Uses Firebase Firestore when configured, falls back to in-memory local mode.
 *
 * Collection: matches/{matchId}
 */

import {
  doc, setDoc, getDoc, updateDoc, onSnapshot,
  serverTimestamp, Timestamp, Unsubscribe,
  collection, query, where,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from './firebase';
import { Match, Player, GameType, MatchStatus } from '../types';

// ─── Code generation ──────────────────────────────────────────────────────────

const ADJECTIVES = ['BRAVE','SWIFT','BOLD','IRON','WILD','DARK','GOLD','JADE','RUBY'];
const NOUNS      = ['LION','HAWK','WOLF','BEAR','CRANE','FOX','TIGER','OWL','SHARK'];

export function generateMatchCode(): string {
  const adj  = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num  = Math.floor(Math.random() * 90) + 10;
  return `${adj}-${noun}-${num}`;
}

export function generatePlayerId(): string {
  return `p_${Math.random().toString(36).substr(2, 9)}`;
}

export function generateMatchId(): string {
  return `m_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
}

// ─── In-memory fallback ───────────────────────────────────────────────────────

const localMatches: Record<string, Match> = {};
const localListeners: Record<string, ((m: Match) => void)[]> = {};

function notifyLocalListeners(matchId: string, match: Match) {
  (localListeners[matchId] ?? []).forEach(fn => fn(match));
}

// ─── Create match ─────────────────────────────────────────────────────────────

export async function createMatch(
  gameType: GameType,
  host: Player,
): Promise<Match> {
  const matchId = generateMatchId();
  const code = generateMatchCode();

  const match: Match = {
    id: matchId,
    code,
    gameType,
    hostId: host.id,
    players: [host],
    status: 'waiting',
    createdAt: Date.now(),
  };

  const db = getDb();
  if (db) {
    await setDoc(doc(db, 'matches', matchId), {
      ...match,
      createdAt: serverTimestamp(),
    });
  } else {
    localMatches[matchId] = match;
  }

  return match;
}

// ─── Join match ───────────────────────────────────────────────────────────────

export async function joinMatch(
  code: string,
  player: Player,
): Promise<{ match: Match; error?: string }> {
  const db = getDb();

  if (db) {
    // Find match by code
    const matchesRef = collection(db, 'matches');
    const q = query(matchesRef, where('code', '==', code), where('status', '==', 'waiting'));
    const { getDocs } = await import('firebase/firestore');
    const snap = await getDocs(q);

    if (snap.empty) {
      return { match: {} as Match, error: 'Match not found or already started' };
    }

    const matchDoc = snap.docs[0];
    const match = matchDoc.data() as Match;
    match.id = matchDoc.id;

    // Check player limit
    const maxPlayers = match.gameType === 'rang' ? 4 : 6;
    if (match.players.length >= maxPlayers) {
      return { match, error: 'Match is full' };
    }
    if (match.players.some(p => p.id === player.id)) {
      return { match, error: 'Already in this match' };
    }

    const newPlayer = { ...player, seatIndex: match.players.length };
    const updatedPlayers = [...match.players, newPlayer];
    await updateDoc(doc(db, 'matches', match.id), { players: updatedPlayers });
    return { match: { ...match, players: updatedPlayers } };
  }

  // Local fallback
  const match = Object.values(localMatches).find(
    m => m.code === code && m.status === 'waiting',
  );
  if (!match) {
    return { match: {} as Match, error: 'Match not found or already started' };
  }

  const maxPlayers = match.gameType === 'rang' ? 4 : 6;
  if (match.players.length >= maxPlayers) {
    return { match, error: 'Match is full' };
  }

  const newPlayer = { ...player, seatIndex: match.players.length };
  match.players = [...match.players, newPlayer];
  localMatches[match.id] = match;
  notifyLocalListeners(match.id, match);
  return { match };
}

// ─── Update match state ───────────────────────────────────────────────────────

export async function updateMatchStatus(
  matchId: string,
  status: MatchStatus,
  gameState?: object,
): Promise<void> {
  const db = getDb();
  const update: any = { status };
  if (gameState !== undefined) {
    update.gameState = gameState;
  }

  if (db) {
    await updateDoc(doc(db, 'matches', matchId), update);
  } else {
    if (localMatches[matchId]) {
      localMatches[matchId] = { ...localMatches[matchId], ...update };
      notifyLocalListeners(matchId, localMatches[matchId]);
    }
  }
}

export async function startSoloRangMatch(matchId: string): Promise<void> {
  const match = await getMatch(matchId);
  if (!match) throw new Error('Match not found');
  if (match.gameType !== 'rang' || match.status !== 'waiting' || match.players.length !== 1) {
    throw new Error('Solo Rang can only start from a one-player waiting lobby');
  }

  const players: Player[] = [
    ...match.players,
    ...Array.from({ length: 3 }, (_, index) => ({
      id: `${matchId}_bot_${index + 1}`,
      name: `Bot ${index + 1}`,
      isHost: false,
      isConnected: true,
      seatIndex: index + 1,
      isBot: true,
    })),
  ];
  const update = { players, status: 'in_progress' as MatchStatus };
  const db = getDb();

  if (db) {
    await updateDoc(doc(db, 'matches', matchId), update);
  } else {
    localMatches[matchId] = { ...match, ...update };
    notifyLocalListeners(matchId, localMatches[matchId]);
  }
}

export async function updateGameState(
  matchId: string,
  gameState: object,
): Promise<void> {
  const db = getDb();
  if (db) {
    await updateDoc(doc(db, 'matches', matchId), { gameState });
  } else {
    if (localMatches[matchId]) {
      localMatches[matchId].gameState = gameState as any;
      notifyLocalListeners(matchId, localMatches[matchId]);
    }
  }
}

// ─── Get match ────────────────────────────────────────────────────────────────

export async function getMatch(matchId: string): Promise<Match | null> {
  const db = getDb();
  if (db) {
    const snap = await getDoc(doc(db, 'matches', matchId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Match;
  }
  return localMatches[matchId] ?? null;
}

// ─── Real-time subscription ───────────────────────────────────────────────────

export function subscribeToMatch(
  matchId: string,
  callback: (match: Match | null) => void,
): () => void {
  const db = getDb();

  if (db) {
    const unsub: Unsubscribe = onSnapshot(
      doc(db, 'matches', matchId),
      snap => {
        if (!snap.exists()) {
          callback(null);
        } else {
          callback({ id: snap.id, ...snap.data() } as Match);
        }
      },
      err => {
        console.warn('Match subscription error:', err);
        callback(null);
      },
    );
    return unsub;
  }

  // Local fallback
  if (!localListeners[matchId]) localListeners[matchId] = [];
  localListeners[matchId].push(callback);

  // Emit current state immediately
  if (localMatches[matchId]) {
    setTimeout(() => callback(localMatches[matchId]), 0);
  }

  return () => {
    localListeners[matchId] = localListeners[matchId].filter(fn => fn !== callback);
  };
}

// ─── Leave match ──────────────────────────────────────────────────────────────

export async function leaveMatch(matchId: string, playerId: string): Promise<void> {
  const match = await getMatch(matchId);
  if (!match) return;

  const updatedPlayers = match.players.filter(p => p.id !== playerId);
  const db = getDb();

  if (db) {
    if (updatedPlayers.length === 0) {
      // Delete empty match
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'matches', matchId));
    } else {
      const newHostId = match.hostId === playerId
        ? updatedPlayers[0].id
        : match.hostId;
      await updateDoc(doc(db, 'matches', matchId), {
        players: updatedPlayers,
        hostId: newHostId,
      });
    }
  } else {
    if (updatedPlayers.length === 0) {
      delete localMatches[matchId];
      delete localListeners[matchId];
    } else {
      const newHostId = match.hostId === playerId
        ? updatedPlayers[0].id
        : match.hostId;
      localMatches[matchId] = {
        ...match,
        players: updatedPlayers,
        hostId: newHostId,
      };
      notifyLocalListeners(matchId, localMatches[matchId]);
    }
  }
}
