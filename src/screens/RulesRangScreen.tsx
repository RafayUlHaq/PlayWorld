import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { COLORS, SUIT_SYMBOLS } from '../constants';

export default function RulesRangScreen() {
  const nav = useNavigation();
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Rang Rules</Text>
        <View style={{ width: 60 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>

        <Section title="Overview" defaultOpen>
          <P>Rang (also known as Rung) is a trick-taking card game for <B>exactly 4 players</B> in <B>two teams of 2</B>. Partners sit opposite each other. One team bids a contract; the other defends.</P>
        </Section>

        <Section title="Players & Cards">
          <P>• 4 players, 2 teams (Team A: seats 0 & 2 · Team B: seats 1 & 3).</P>
          <P>• Standard 52-card deck, no jokers.</P>
          <P>• Card ranking: <B>Ace (high) → K → Q → J → 10 → … → 2 (low)</B>.</P>
          <P>• Each hand contains 13 tricks.</P>
          <P>• Partners may not signal or discuss their cards.</P>
        </Section>

        <Section title="Dealing & Bidding">
          <P>1. Each player receives <B>5 cards</B> to begin.</P>
          <P>2. Players examine only these 5 cards before bidding.</P>
          <P>3. Bids range from <B>8 to 13</B>, representing tricks the team will win.</P>
          <P>4. Each player either bids higher than the current high bid, or passes.</P>
          <P>5. The highest bidder wins the contract and their team is the <B>bidding team</B>.</P>
          <P>6. If <B>all four players pass</B>, the first player becomes bidder with a bid of 8.</P>
        </Section>

        <Section title="Rang (Trump) Selection">
          <P>1. The winning bidder selects a trump suit — the <B>Rang</B>.</P>
          <P>2. They place one card of that suit <B>face-down</B> as the hidden Rang card.</P>
          <P>3. Nobody else knows the Rang — not even the bidder's partner.</P>
          <P>4. The remaining cards are dealt until everyone holds <B>13 cards</B>.</P>
          <P>5. The Rang cannot be changed once selected.</P>
        </Section>

        <Section title="Playing Tricks">
          <P>• The bidder leads the first card.</P>
          <P>• Play proceeds clockwise.</P>
          <P>• Each player must <B>follow the led suit</B> if possible.</P>
          <P>• While Rang is hidden, the <B>highest card of the led suit wins</B>.</P>
          <P>• The trick winner leads the next trick.</P>
        </Section>

        <Section title="Revealing the Rang">
          <P>Rang can be revealed in two ways:</P>
          <P>1. The <B>bidder can reveal at any time</B> — strategically or when ready.</P>
          <P>2. Any player who <B>cannot follow the led suit</B> may (and usually must) reveal it by playing a Rang card.</P>
          <P>After reveal:</P>
          <P>• Every Rang card <B>beats every other suit</B> card.</P>
          <P>• Even the 2 of Rang beats the Ace of another suit.</P>
          <P>• If multiple Rang cards appear in one trick, the <B>highest Rang card wins</B>.</P>
        </Section>

        <Section title="Trick Collection After Reveal">
          <P>This rule is critical and differs from most trick games:</P>
          <P><B>Before reveal:</B> each trick goes directly to the winning team.</P>
          <P><B>After reveal:</B></P>
          <P>• Tricks accumulate in a <B>central pile</B> and are not immediately collected.</P>
          <P>• The <B>same player</B> must win <B>two consecutive tricks</B>.</P>
          <P>• When this happens, their team collects <B>every trick in the central pile</B>.</P>
          <Callout text="This requires the same player (not just the same team) to win back-to-back tricks." />
        </Section>

        <Section title="Winning the Round">
          <P>• The <B>bidding team wins</B> by taking at least as many tricks as it bid.</P>
          <P>• If the bidding team falls short of its target, the <B>defending team wins</B>.</P>
          <P>• A successful bid scores the bidding team points equal to the bid; otherwise, the defending team scores points equal to its tricks collected.</P>
          <P>• The first team to reach <B>30 points</B> wins the match.</P>
        </Section>

        <Section title="Important Reminders">
          <P>• The bidding team wins by taking at least their bid tricks; otherwise, the defending team wins.</P>
          <P>• Total tricks in every round: <B>13</B>.</P>
          <P>• The winner of each trick leads the next trick.</P>
          <P>• No teammate communication is allowed.</P>
        </Section>

        <Section title="Beginner Tips">
          <TipRow icon="💡" tip="Bid 8 only with at least two high cards in one suit among your first five." />
          <TipRow icon="🛡️" tip="Defenders should lead suits the bidder is likely short in — this forces an early Rang reveal." />
          <TipRow icon="🃏" tip="Count trumps after reveal: there are 13 cards in each suit." />
          <TipRow icon="🤝" tip="Remember: your partner knows nothing about the Rang suit until it is revealed." />
          <TipRow icon="⚡" tip="As bidder, revealing Rang early lets you use trump power immediately but telegraphs your suit." />
        </Section>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children, defaultOpen = false }: {
  title: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={sStyles.section}>
      <TouchableOpacity style={sStyles.header} onPress={() => setOpen(o => !o)}>
        <Text style={sStyles.sectionTitle}>{title}</Text>
        <Text style={sStyles.chevron}>{open ? '▾' : '▸'}</Text>
      </TouchableOpacity>
      {open && <View style={sStyles.body}>{children}</View>}
    </View>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <Text style={sStyles.p}>{children}</Text>;
}

function B({ children }: { children: React.ReactNode }) {
  return <Text style={sStyles.bold}>{children}</Text>;
}

function Callout({ text }: { text: string }) {
  return (
    <View style={sStyles.callout}>
      <Text style={sStyles.calloutText}>⚠️ {text}</Text>
    </View>
  );
}

function TipRow({ icon, tip }: { icon: string; tip: string }) {
  return (
    <View style={sStyles.tipRow}>
      <Text style={sStyles.tipIcon}>{icon}</Text>
      <Text style={sStyles.tipText}>{tip}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.navy },
  header:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.whiteAlpha30 },
  backBtn: { width: 60 },
  backText: { color: COLORS.red, fontSize: 15 },
  title:   { color: COLORS.white, fontSize: 18, fontWeight: '800' },
  content: { padding: 16, gap: 2 },
});

const sStyles = StyleSheet.create({
  section: { borderRadius: 12, overflow: 'hidden', marginBottom: 8, borderWidth: 1, borderColor: COLORS.whiteAlpha30 },
  header:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, backgroundColor: COLORS.navyLight },
  sectionTitle: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  chevron: { color: COLORS.whiteAlpha60, fontSize: 14 },
  body:    { padding: 14, gap: 6, backgroundColor: COLORS.navyCard },
  p: { color: COLORS.whiteAlpha80, fontSize: 13, lineHeight: 20 },
  bold: { fontWeight: '700', color: COLORS.white },
  callout: { backgroundColor: 'rgba(255,152,0,0.12)', borderLeftWidth: 3, borderLeftColor: COLORS.warning, borderRadius: 6, padding: 10, marginTop: 4 },
  calloutText: { color: COLORS.warning, fontSize: 12, lineHeight: 18 },
  tipRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 6 },
  tipIcon: { fontSize: 18, lineHeight: 22 },
  tipText: { flex: 1, color: COLORS.whiteAlpha80, fontSize: 13, lineHeight: 20 },
});
