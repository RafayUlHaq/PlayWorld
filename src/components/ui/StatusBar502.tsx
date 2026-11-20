import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Game502State } from '../../types';
import { COLORS, SUIT_SYMBOLS } from '../../constants';

interface Props {
  state: Game502State;
  playerNames: Record<string, string>;
}

export default function StatusBar502({ state, playerNames }: Props) {
  const currentId = state.turnOrder[state.currentPlayerIndex];
  const currentName = playerNames[currentId] ?? currentId;
  const { type, amount } = state.pendingPenalty;

  return (
    <View style={styles.bar}>
      <Chip label="Round" value={String(state.round)} />
      <Chip
        label="Turn"
        value={currentName}
        highlight
      />
      {state.declaredSuit && (
        <Chip
          label="Active Suit"
          value={SUIT_SYMBOLS[state.declaredSuit]}
          color="#fff"
        />
      )}
      {type === 'two' && (
        <Chip label="Penalty" value={`+${amount} cards`} color={COLORS.error} />
      )}
      {type === 'ace_spades' && (
        <Chip label="Penalty" value="+5 (A♠)" color={COLORS.error} />
      )}
      {type === 'eight' && (
        <Chip label="Skip" value="Active" color={COLORS.warning} />
      )}
    </View>
  );
}

function Chip({ label, value, highlight = false, color }: {
  label: string; value: string; highlight?: boolean; color?: string;
}) {
  return (
    <View style={[styles.chip, highlight && styles.chipHighlight]}>
      <Text style={styles.chipLabel}>{label}:</Text>
      <Text style={[styles.chipValue, color ? { color } : {}]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: COLORS.navyCard,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
    flexWrap: 'wrap',
    borderRadius: 8,
  },
  chip: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chipHighlight: {
    backgroundColor: 'rgba(255,215,0,0.15)',
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  chipLabel: {
    color: COLORS.whiteAlpha60,
    fontSize: 11,
  },
  chipValue: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
});
