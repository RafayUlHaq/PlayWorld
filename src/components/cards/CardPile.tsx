import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import CardView from './CardView';
import { Card } from '../../types';
import { COLORS, CARD_WIDTH, CARD_HEIGHT } from '../../constants';

interface Props {
  topCard?: Card | null;
  count?: number;
  label: string;
  faceDown?: boolean;
  highlighted?: boolean;
  badge?: string | number;
  onPress?: () => void;
  disabled?: boolean;
}

export default function CardPile({
  topCard, count, label, faceDown = false,
  highlighted = false, badge, onPress, disabled = false,
}: Props) {
  const W = CARD_WIDTH + 10;
  const H = CARD_HEIGHT + 10;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || !onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.wrapper, highlighted && styles.highlighted]}>
        {topCard ? (
          <View>
            {/* Stack depth illusion */}
            <View style={[styles.stackCard, { width: W, height: H, top: -3, left: -3 }]} />
            <View style={[styles.stackCard, { width: W, height: H, top: -1.5, left: -1.5 }]} />
            <CardView card={topCard} faceDown={faceDown} />
          </View>
        ) : (
          <View style={[styles.emptySlot, { width: W, height: H }]}>
            <Text style={styles.emptyText}>?</Text>
          </View>
        )}
        {badge !== undefined && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={styles.label}>{label}</Text>
      {count !== undefined && (
        <Text style={styles.count}>{count} cards</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignItems: 'center',
  },
  highlighted: {
    shadowColor: COLORS.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 12,
  },
  stackCard: {
    position: 'absolute',
    backgroundColor: COLORS.cardFront,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  emptySlot: {
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.whiteAlpha30,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.whiteAlpha30,
    fontSize: 24,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  label: {
    color: COLORS.whiteAlpha60,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 6,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  count: {
    color: COLORS.whiteAlpha30,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 2,
  },
});
