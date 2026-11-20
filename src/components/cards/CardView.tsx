import React, { useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  StyleProp, ViewStyle,
} from 'react-native';
import { Card, Suit } from '../../types';
import { COLORS, CARD_WIDTH, CARD_HEIGHT, SUIT_COLORS, SUIT_SYMBOLS } from '../../constants';

interface Props {
  card: Card;
  faceDown?: boolean;
  selected?: boolean;
  disabled?: boolean;
  small?: boolean;
  onPress?: (card: Card) => void;
  style?: StyleProp<ViewStyle>;
}

export default function CardView({
  card, faceDown = false, selected = false,
  disabled = false, small = false, onPress, style,
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const W = small ? CARD_WIDTH * 0.75 : CARD_WIDTH;
  const H = small ? CARD_HEIGHT * 0.75 : CARD_HEIGHT;

  const handlePress = () => {
    if (disabled || !onPress) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.92, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    onPress(card);
  };

  const suitColor = SUIT_COLORS[card.suit];
  const symbol = SUIT_SYMBOLS[card.suit];

  return (
    <TouchableOpacity
      activeOpacity={disabled ? 1 : 0.85}
      onPress={handlePress}
      disabled={disabled || !onPress}
    >
      <Animated.View
        style={[
          styles.card,
          { width: W, height: H },
          selected && styles.selected,
          faceDown && styles.faceDown,
          style,
        ]}
      >
        {faceDown ? (
          <View style={styles.backPattern}>
            <View style={styles.backInner} />
          </View>
        ) : (
          <>
            <View style={styles.cornerTL}>
              <Text style={[styles.rankSmall, { color: suitColor }]}>{card.rank}</Text>
              <Text style={[styles.suitSmall, { color: suitColor }]}>{symbol}</Text>
            </View>
            <Text style={[styles.suitCenter, { color: suitColor }]}>{symbol}</Text>
            <View style={styles.cornerBR}>
              <Text style={[styles.rankSmall, { color: suitColor }]}>{card.rank}</Text>
              <Text style={[styles.suitSmall, { color: suitColor }]}>{symbol}</Text>
            </View>
          </>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.cardFront,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 4,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  selected: {
    borderColor: COLORS.gold,
    borderWidth: 2,
    transform: [{ translateY: -8 }],
    shadowColor: COLORS.gold,
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 8,
  },
  faceDown: {
    backgroundColor: COLORS.cardBack,
  },
  cornerTL: {
    position: 'absolute',
    top: 3,
    left: 4,
    alignItems: 'center',
  },
  cornerBR: {
    position: 'absolute',
    bottom: 3,
    right: 4,
    alignItems: 'center',
    transform: [{ rotate: '180deg' }],
  },
  rankSmall: {
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
  },
  suitSmall: {
    fontSize: 9,
    lineHeight: 11,
  },
  suitCenter: {
    fontSize: 20,
    fontWeight: '400',
  },
  backPattern: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.cardBack,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backInner: {
    width: '70%',
    height: '75%',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.cardBackLight,
  },
});
