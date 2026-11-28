import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants';
import { RootStackParamList } from '../types';
import { GameHistoryRecord, getMyGameHistory } from '../services/historyService';
import { isFirebaseConfigured } from '../services/firebase';

type Nav = NativeStackNavigationProp<RootStackParamList, 'History'>;

export default function HistoryScreen() {
  const navigation = useNavigation<Nav>();
  const [records, setRecords] = useState<GameHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRecords(await getMyGameHistory());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory]),
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Game History</Text>
        <TouchableOpacity onPress={loadHistory} style={styles.refreshButton}>
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {!isFirebaseConfigured() && (
        <Text style={styles.notice}>Connect Firebase to save and view game history.</Text>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.teal} size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity onPress={loadHistory} style={styles.retryButton}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : records.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>No games yet</Text>
          <Text style={styles.emptyText}>Completed games and rounds will appear here.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {records.map(record => (
            <View key={record.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.gameType}>{record.gameType === '502' ? '502' : 'RANG'}</Text>
                <Text style={[styles.result, record.didWin ? styles.win : styles.loss]}>
                  {record.didWin ? 'WIN' : 'LOSS'}
                </Text>
              </View>
              <Text style={styles.date}>
                {new Date(record.completedAt).toLocaleString()}
                {record.round ? ` · Round ${record.round}` : ''}
              </Text>
              <Text style={styles.yourScore}>Your score: {record.ownScore}</Text>
              <View style={styles.players}>
                {record.players.map(player => (
                  <View key={player.playerId} style={styles.playerRow}>
                    <Text style={styles.playerName} numberOfLines={1}>
                      {player.name}{player.playerId === record.ownPlayerId ? ' (you)' : ''}
                    </Text>
                    <Text style={styles.playerScore}>
                      {player.score}{player.isWinner ? '  🏆' : ''}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.whiteAlpha30,
  },
  backButton: { width: 54 },
  backText: { color: COLORS.white, fontSize: 36, lineHeight: 40 },
  title: { color: COLORS.white, fontSize: 20, fontWeight: '800' },
  refreshButton: { width: 54, alignItems: 'flex-end' },
  refreshText: { color: COLORS.teal, fontWeight: '700' },
  notice: { color: COLORS.warning, padding: 16, textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  error: { color: COLORS.error, textAlign: 'center' },
  emptyTitle: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  emptyText: { color: COLORS.whiteAlpha60, textAlign: 'center' },
  retryButton: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8, backgroundColor: COLORS.navyLight },
  retryText: { color: COLORS.teal, fontWeight: '700' },
  list: { padding: 16, gap: 12 },
  card: { backgroundColor: COLORS.navyLight, borderRadius: 12, padding: 16, gap: 8 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gameType: { color: COLORS.gold, fontSize: 16, fontWeight: '800', letterSpacing: 1 },
  result: { fontWeight: '800', fontSize: 12 },
  win: { color: COLORS.success },
  loss: { color: COLORS.whiteAlpha60 },
  date: { color: COLORS.whiteAlpha60, fontSize: 12 },
  yourScore: { color: COLORS.white, fontWeight: '700' },
  players: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.whiteAlpha30, paddingTop: 6 },
  playerRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 12 },
  playerName: { flex: 1, color: COLORS.whiteAlpha80, fontSize: 13 },
  playerScore: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
});
