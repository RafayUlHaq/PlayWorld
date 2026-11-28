import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { GameType } from '../types';
import { ensureAnonymousUser, getDb } from './firebase';

export interface GameHistoryPlayer {
  playerId: string;
  name: string;
  score: number;
  team?: 0 | 1;
  isWinner: boolean;
}

export interface GameHistoryRecord {
  id: string;
  matchId: string;
  gameType: GameType;
  completedAt: number;
  round?: number;
  ownPlayerId: string;
  ownPlayerName: string;
  ownScore: number;
  didWin: boolean;
  players: GameHistoryPlayer[];
}

type NewGameHistoryRecord = Omit<GameHistoryRecord, 'completedAt'>;

export async function saveGameHistory(record: NewGameHistoryRecord): Promise<void> {
  const db = getDb();
  if (!db) throw new Error('Firebase is not configured; game history cannot be saved.');

  const user = await ensureAnonymousUser();
  if (!user) throw new Error('Could not identify the current player.');

  await setDoc(doc(db, 'users', user.uid, 'gameHistory', record.id), {
    ...record,
    completedAt: serverTimestamp(),
  });
}

export async function getMyGameHistory(): Promise<GameHistoryRecord[]> {
  const db = getDb();
  if (!db) throw new Error('Firebase is not configured; game history is unavailable.');

  const user = await ensureAnonymousUser();
  if (!user) throw new Error('Could not identify the current player.');

  const historyQuery = query(
    collection(db, 'users', user.uid, 'gameHistory'),
    orderBy('completedAt', 'desc'),
  );
  const snapshot = await getDocs(historyQuery);

  return snapshot.docs.map(historyDoc => {
    const data = historyDoc.data();
    if (!(data.completedAt instanceof Timestamp)) {
      throw new Error(`Game history record ${historyDoc.id} has an invalid completion date.`);
    }
    return {
      ...data,
      id: historyDoc.id,
      completedAt: data.completedAt.toMillis(),
    } as GameHistoryRecord;
  });
}
