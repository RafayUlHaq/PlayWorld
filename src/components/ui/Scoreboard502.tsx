import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Game502PlayerState } from '../../types';
import { COLORS, GAME_502_ELIMINATION } from '../../constants';

interface Props {
  players: Game502PlayerState[];
  playerNames: Record<string, string>;
  currentPlayerId?: string;
}

export default function Scoreboard502({ players, playerNames, currentPlayerId }: Props) {
  const sorted = [...players].sort((a, b) => a.score - b.score);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SCORES</Text>
      {sorted.map((p, i) => (
        <View
          key={p.playerId}
          style={[
            styles.row,
            p.playerId === currentPlayerId && styles.meRow,
            p.eliminated && styles.eliminatedRow,
          ]}
        >
          <Text style={styles.rank}>#{i + 1}</Text>
          <Text style={[styles.name, p.eliminated && styles.eliminatedText]} numberOfLines={1}>
            {playerNames[p.playerId] ?? p.playerId}
          </Text>
          <View style={styles.scoreContainer}>
            <Text style={[
              styles.score,
              p.score >= GAME_502_ELIMINATION - 50 && !p.eliminated && styles.dangerScore,
              p.eliminated && styles.eliminatedScore,
            ]}>
              {p.score}
            </Text>
            {p.eliminated && <Text style={styles.outBadge}>OUT</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.navyCard,
    borderRadius: 10,
    padding: 10,
  },
  title: {
    color: COLORS.whiteAlpha60,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.whiteAlpha30,
    gap: 6,
  },
  meRow: {
    backgroundColor: 'rgba(255,215,0,0.08)',
    borderRadius: 6,
    paddingHorizontal: 4,
  },
  eliminatedRow: {
    opacity: 0.4,
  },
  rank: {
    color: COLORS.whiteAlpha30,
    fontSize: 10,
    width: 20,
  },
  name: {
    color: COLORS.white,
    fontSize: 12,
    flex: 1,
  },
  eliminatedText: {
    textDecorationLine: 'line-through',
    color: COLORS.whiteAlpha30,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  score: {
    color: COLORS.orange,
    fontSize: 13,
    fontWeight: '700',
  },
  dangerScore: {
    color: COLORS.error,
  },
  eliminatedScore: {
    color: COLORS.whiteAlpha30,
  },
  outBadge: {
    color: COLORS.error,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
