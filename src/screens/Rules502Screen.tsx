import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { COLORS, SUIT_SYMBOLS } from '../constants';

export default function Rules502Screen() {
  const nav = useNavigation();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>502 Rules</Text>
        <View style={{ width: 60 }} />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Section title="Overview" defaultOpen>
          <P>502 is a trick-prevention card game for 2–6 players. Players accumulate penalty points and are eliminated when they reach 502. The last player remaining wins.</P>
        </Section>

        <Section title="Setup">
          <P>• Standard 52-card deck, no jokers.</P>
          <P>• Deal <B>7 cards</B> to each player.</P>
          <P>• Remaining cards form the draw pile.</P>
          <P>• Turn over one card to start the discard pile.</P>
          <P>• If the starting card is a 2, Jack, Ace, or 7♥, return it to the bottom and turn another.</P>
          <P>• The player who collected the fewest points in the previous round starts. First round: first player to join.</P>
        </Section>

        <Section title="Turn Sequence">
          <P>On your turn, do exactly one of the following:</P>
          <P>1. Play one card matching the top discard by <B>suit</B> or <B>value</B>.</P>
          <P>2. Draw exactly one card from the draw pile.</P>
          <P>• You may draw even when you have a playable card.</P>
          <P>• A drawn card cannot be played immediately.</P>
        </Section>

        <Section title="Special Cards">
          <SpecialCard
            card="Jack (any suit)"
            symbol="J"
            rules={[
              'Wild — can be played on any card.',
              'You must declare a suit.',
              'The next player must follow that suit.',
              'Next player may respond with another Jack, the 7♥, or draw.',
            ]}
          />
          <SpecialCard
            card="7 of Hearts"
            symbol={`7${SUIT_SYMBOLS.hearts}`}
            isRed
            rules={[
              'Wild — can be played on any card.',
              'Ends the round IMMEDIATELY.',
              'The player who plays it wins the round.',
              'All remaining cards in every hand still count toward score.',
            ]}
          />
          <SpecialCard
            card="2 (any suit)"
            symbol="2"
            rules={[
              'Next player draws 2 cards.',
              'Another 2 can stack the penalty (+2 each time).',
              'First player who cannot or will not play a 2 draws the entire accumulated total.',
            ]}
          />
          <SpecialCard
            card="Ace of Spades"
            symbol={`A${SUIT_SYMBOLS.spades}`}
            rules={[
              'Next player draws 5 cards.',
              'Any other Ace can pass the penalty (always 5, never stacks).',
              'First player who cannot or will not play an Ace draws 5.',
            ]}
          />
          <SpecialCard
            card="8 (any suit)"
            symbol="8"
            rules={[
              'Skips the next player.',
              'The skipped player can pass the skip forward by playing their own 8.',
              'If they cannot or will not, they simply lose their turn (no draw).',
            ]}
          />
        </Section>

        <Section title="Penalty Priority">
          <P>When a penalty or skip is pending, <B>only the response card</B> may be played:</P>
          <P>• Pending 2 penalty → play another 2 (stack) or draw.</P>
          <P>• Pending A♠ penalty → play any Ace (pass) or draw.</P>
          <P>• Pending 8 skip → play another 8 (pass) or lose turn.</P>
          <P>• Jack and 7♥ cannot cancel a pending penalty.</P>
        </Section>

        <Section title="Scoring">
          <P>At round end, each player counts points for cards remaining in their hand:</P>
          <ScoreTable />
          <P>The round winner scores 0 points.</P>
          <P>The 7♥ winner still counts all cards left in their hand.</P>
        </Section>

        <Section title="Round Completion">
          <P>The round ends when:</P>
          <P>• A player plays their last card, OR</P>
          <P>• A player plays the 7♥.</P>
          <P>If the final card is a 2 or A♠, the next player must receive the full penalty before scoring.</P>
        </Section>

        <Section title="Draw Pile Exhaustion">
          <P>When the draw pile runs out, shuffle all discard cards <B>except the top card</B> and use them as a new draw pile.</P>
        </Section>

        <Section title="Elimination & Winning">
          <P>• Players at <B>502 or more</B> points are eliminated after each round.</P>
          <P>• The <B>round winner is never eliminated in that round</B>, even if their cumulative score crosses 502.</P>
          <P>• Multiple players may be eliminated simultaneously.</P>
          <P>• If <B>all</B> remaining players cross 502 in the same round, the player with the lowest score wins.</P>
          <P>• The last player below 502 wins the match.</P>
        </Section>

        <Section title="Example Round">
          <P>Four players: Sara, Ali, Zain, Hina. Starting card: 6♦.</P>
          <P>1. Sara plays 6♠ (matches suit).</P>
          <P>2. Ali plays 2♠ — Zain must draw 2 or stack.</P>
          <P>3. Zain plays 2♥ — penalty grows to 4.</P>
          <P>4. Hina has no 2 — draws 4 cards.</P>
          <P>5. Sara plays 8♥ — Ali is skipped.</P>
          <P>6. Zain plays J♣ and declares Diamonds.</P>
          <P>7. Hina plays 7♥ — round ends immediately! Hina wins.</P>
          <P>Hina counts the 8 cards still in her hand toward her score.</P>
        </Section>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Helper components ────────────────────────────────────────────────────────

function Section({ title, children, defaultOpen = false }: {
  title: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={sStyles.section}>
      <TouchableOpacity style={sStyles.sectionHeader} onPress={() => setOpen(o => !o)}>
        <Text style={sStyles.sectionTitle}>{title}</Text>
        <Text style={sStyles.chevron}>{open ? '▾' : '▸'}</Text>
      </TouchableOpacity>
      {open && <View style={sStyles.sectionBody}>{children}</View>}
    </View>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <Text style={sStyles.p}>{children}</Text>;
}

function B({ children }: { children: React.ReactNode }) {
  return <Text style={sStyles.bold}>{children}</Text>;
}

function SpecialCard({ card, symbol, rules, isRed = false }: {
  card: string; symbol: string; rules: string[]; isRed?: boolean;
}) {
  return (
    <View style={sStyles.specialCard}>
      <View style={sStyles.specialCardHeader}>
        <View style={[sStyles.cardChip, isRed && sStyles.cardChipRed]}>
          <Text style={[sStyles.cardSymbol, isRed && sStyles.cardSymbolRed]}>{symbol}</Text>
        </View>
        <Text style={sStyles.cardName}>{card}</Text>
      </View>
      {rules.map((r, i) => (
        <Text key={i} style={sStyles.cardRule}>• {r}</Text>
      ))}
    </View>
  );
}

function ScoreTable() {
  const rows = [
    ['7 of Hearts', '100'],
    ['Ace of Spades', '100'],
    ['2, 8, Jack (any)', '30'],
    ['Ace of Hearts/Diamonds/Clubs', '20'],
    ['10, Queen, King', '10'],
    ['3, 4, 5, 6, 9, other 7s', '5'],
  ];
  return (
    <View style={sStyles.table}>
      <View style={[sStyles.tableRow, sStyles.tableHeader]}>
        <Text style={[sStyles.tableCell, sStyles.tableHeaderText]}>Card</Text>
        <Text style={[sStyles.tableCell, sStyles.tableHeaderText, sStyles.tableCellRight]}>Points</Text>
      </View>
      {rows.map(([card, pts], i) => (
        <View key={i} style={[sStyles.tableRow, i % 2 === 0 && sStyles.tableRowAlt]}>
          <Text style={sStyles.tableCell}>{card}</Text>
          <Text style={[sStyles.tableCell, sStyles.tableCellRight, sStyles.pts]}>{pts}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.navy },
  header:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.whiteAlpha30 },
  backBtn: { width: 60 },
  backText: { color: COLORS.teal, fontSize: 15 },
  title:   { color: COLORS.white, fontSize: 18, fontWeight: '800' },
  scroll:  { flex: 1 },
  content: { padding: 16, gap: 2 },
});

const sStyles = StyleSheet.create({
  section: { borderRadius: 12, overflow: 'hidden', marginBottom: 8, borderWidth: 1, borderColor: COLORS.whiteAlpha30 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, backgroundColor: COLORS.navyLight },
  sectionTitle: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  chevron: { color: COLORS.whiteAlpha60, fontSize: 14 },
  sectionBody: { padding: 14, gap: 6, backgroundColor: COLORS.navyCard },
  p: { color: COLORS.whiteAlpha80, fontSize: 13, lineHeight: 20 },
  bold: { fontWeight: '700', color: COLORS.white },
  specialCard: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: 12, marginBottom: 8, gap: 4 },
  specialCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  cardChip: { width: 36, height: 48, backgroundColor: COLORS.cardFront, borderRadius: 5, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, elevation: 3 },
  cardChipRed: {},
  cardSymbol: { fontSize: 13, fontWeight: '800', color: COLORS.black },
  cardSymbolRed: { color: COLORS.red },
  cardName: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  cardRule: { color: COLORS.whiteAlpha80, fontSize: 12, lineHeight: 18 },
  table: { borderRadius: 8, overflow: 'hidden', marginVertical: 8 },
  tableRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8 },
  tableRowAlt: { backgroundColor: 'rgba(255,255,255,0.03)' },
  tableHeader: { backgroundColor: COLORS.navyLight },
  tableHeaderText: { color: COLORS.whiteAlpha60, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  tableCell: { flex: 1, color: COLORS.whiteAlpha80, fontSize: 12 },
  tableCellRight: { textAlign: 'right', flex: 0, width: 50 },
  pts: { color: COLORS.orange, fontWeight: '700', fontSize: 13 },
});
