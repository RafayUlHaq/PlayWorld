import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text } from 'react-native';
import CardView from './CardView';
import { Card } from '../../types';
import { COLORS, CARD_WIDTH } from '../../constants';

interface Props {
  cards: Card[];
  label?: string;
  selectable?: boolean;
  selectedCardId?: string | null;
  onSelectCard?: (card: Card) => void;
  disabled?: boolean;
  faceDown?: boolean;
}

export default function PlayerHand({
  cards, label, selectable = false,
  selectedCardId, onSelectCard, disabled = false, faceDown = false,
}: Props) {
  const overlap = Math.max(16, Math.min(28, (CARD_WIDTH * 0.45)));

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {cards.map((card, i) => (
          <View
            key={card.id}
            style={[
              styles.cardWrapper,
              i > 0 && { marginLeft: -overlap },
            ]}
          >
            <CardView
              card={card}
              faceDown={faceDown}
              selected={selectable && selectedCardId === card.id}
              disabled={disabled || !selectable}
              onPress={selectable ? onSelectCard : undefined}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  label: {
    color: COLORS.whiteAlpha60,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'flex-end',
  },
  cardWrapper: {
    zIndex: 1,
  },
});
