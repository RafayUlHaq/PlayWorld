import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { RangGameState } from '../../types';
import { COLORS, SUIT_SYMBOLS } from '../../constants';

interface Props {
  state: RangGameState;
  playerNames: Record<string, string>;
}

export default function StatusBarRang({ state, playerNames }: Props) {
  const phaseLabel: Record<string, string> = {
    bidding:           'Bidding',
    rang_selection:    'Rang Selection',
    dealing_remaining: 'Dealing',
    playing:           'Playing',
    round_over:        'Round Over',
    match_over:        'Match Over',
  };

  const trickDisplay = `Team A: ${state.teamTricks[0]} — Team B: ${state.teamTricks[1]}`;
  const bidDisplay = state.bidderId
    ? `${playerNames[state.bidderId] ?? state.bidderId} @ ${state.bidAmount}`
    : 'Not decided';
  const rangDisplay = state.rangRevealed
    ? (state.rangSuit ? `${SUIT_SYMBOLS[state.rangSuit]} ${state.rangSuit}` : '—')
    : 'Hidden';

  return (
    <View style={styles.bar}>
      <Chip label="Phase" value={phaseLabel[state.phase] ?? state.phase} highlight />
      <Chip label="Tricks" value={trickDisplay} />
      <Chip label="Bidding" value={bidDisplay} />
      <Chip
        label="Rang"
        value={rangDisplay}
        color={state.rangRevealed ? COLORS.gold : COLORS.whiteAlpha60}
      />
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
    gap: 6,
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
    backgroundColor: 'rgba(0, 188, 212, 0.15)',
    borderWidth: 1,
    borderColor: COLORS.teal,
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
