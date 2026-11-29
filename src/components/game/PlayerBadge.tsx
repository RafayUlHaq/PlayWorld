import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../constants';

interface Props {
  name: string;
  cardCount: number;
  isCurrentTurn: boolean;
  score?: number;
  teamLabel?: string;
  teamColor?: string;
  isHost?: boolean;
  isEliminated?: boolean;
  compact?: boolean;
}

export default function PlayerBadge({
  name, cardCount, isCurrentTurn, score, teamLabel,
  teamColor, isHost = false, isEliminated = false, compact = false,
}: Props) {
  return (
    <View style={[
      styles.container,
      isCurrentTurn && styles.activeTurn,
      isEliminated && styles.eliminated,
      compact && styles.compact,
    ]}>
      <View style={styles.header}>
        <View style={styles.nameRow}>
          {isCurrentTurn && <View style={styles.turnDot} />}
          {teamLabel && (
            <View style={[styles.teamTag, { backgroundColor: teamColor ?? COLORS.purple }]}>
              <Text style={styles.teamText}>{teamLabel}</Text>
            </View>
          )}
          <Text style={[styles.name, isEliminated && styles.eliminatedText]} numberOfLines={1}>
            {name}
          </Text>
          {isHost && <Text style={styles.hostBadge}>HOST</Text>}
        </View>
        {score !== undefined && (
          <Text style={styles.score}>{score} pts</Text>
        )}
      </View>

      {/* Card count dots */}
      <View style={styles.cardDots}>
        {Array.from({ length: Math.min(cardCount, 13) }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              isCurrentTurn && styles.dotActive,
            ]}
          />
        ))}
        {cardCount > 13 && (
          <Text style={styles.dotExtra}>+{cardCount - 13}</Text>
        )}
      </View>

      <Text style={[styles.cardCountText, compact && styles.compactCardCount]}>
        {compact ? cardCount : `${cardCount} cards`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.navyCard,
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    minWidth: 0,
    maxWidth: 160,
    flexShrink: 1,
  },
  activeTurn: {
    borderColor: COLORS.gold,
    shadowColor: COLORS.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 6,
  },
  eliminated: {
    opacity: 0.4,
  },
  compact: {
    padding: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  turnDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.gold,
  },
  teamTag: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  teamText: {
    color: COLORS.white,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  name: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  eliminatedText: {
    textDecorationLine: 'line-through',
    color: COLORS.whiteAlpha30,
  },
  hostBadge: {
    color: COLORS.gold,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  score: {
    color: COLORS.orange,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 0,
  },
  cardDots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    marginBottom: 2,
  },
  dot: {
    width: 8,
    height: 11,
    borderRadius: 2,
    backgroundColor: COLORS.cardBack,
    borderWidth: 1,
    borderColor: COLORS.cardBackLight,
  },
  dotActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.goldDark,
  },
  dotExtra: {
    color: COLORS.whiteAlpha60,
    fontSize: 9,
    alignSelf: 'center',
  },
  cardCountText: {
    color: COLORS.whiteAlpha30,
    fontSize: 9,
    marginTop: 2,
  },
  compactCardCount: {
    fontSize: 8,
  },
});
