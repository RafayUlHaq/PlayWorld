import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  Alert, Share, TouchableOpacity, ActivityIndicator,
  BackHandler,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants';
import { RootStackParamList, Match, Player, GameType } from '../types';
import {
  subscribeToMatch, updateMatchStatus, startSoloRangMatch, leaveMatch, getMatch,
} from '../services/matchService';
import { isFirebaseConfigured } from '../services/firebase';
import Button from '../components/ui/Button';

type Nav   = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Lobby'>;

const MIN: Record<GameType, number> = { '502': 2, rang: 1 };
const MAX: Record<GameType, number> = { '502': 6, rang: 4 };

export default function LobbyScreen() {
  const nav   = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { matchId, gameType, myPlayerId } = route.params;

  const [match, setMatch]     = useState<Match | null>(null);
  const [copied, setCopied]   = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    getMatch(matchId).then(setMatch);
  }, [matchId]);

  useEffect(() => {
    const unsub = subscribeToMatch(matchId, updatedMatch => {
      if (updatedMatch) {
        setMatch(updatedMatch);
        if (updatedMatch.status === 'in_progress') {
          if (gameType === '502') nav.replace('Game502', { matchId, myPlayerId });
          else nav.replace('GameRang', { matchId, myPlayerId });
        }
      }
    });
    return unsub;
  }, [matchId]);

  // Confirm before leaving
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        confirmLeave();
        return true;
      });
      return () => sub.remove();
    }, [match])
  );

  const confirmLeave = () => {
    Alert.alert(
      'Leave Match',
      'Are you sure you want to leave this lobby?',
      [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Leave', style: 'destructive',
          onPress: async () => {
            if (match) await leaveMatch(matchId, myPlayerId);
            nav.goBack();
          },
        },
      ]
    );
  };

  const copyCode = async () => {
    if (!match) return;
    await Clipboard.setStringAsync(match.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareMatch = async () => {
    if (!match) return;
    await Share.share({
      message: `Join my ${gameType === '502' ? '502' : 'Rang'} game on PlayWorld!\nCode: ${match.code}`,
      title: 'PlayWorld Match Invite',
    });
  };

  const startMatch = async () => {
    if (!match) return;
    const count = match.players.length;
    const min = MIN[gameType];

    if (count < min) {
      Alert.alert('Not enough players', `${gameType === '502' ? '502' : 'Rang'} needs at least ${min} players.`);
      return;
    }
    if (gameType === 'rang' && count !== 1 && count !== 4) {
      Alert.alert('Wrong player count', 'Rang requires exactly 4 players.');
      return;
    }

    setStarting(true);
    try {
      if (gameType === 'rang' && count === 1) {
        await startSoloRangMatch(matchId);
      } else {
        await updateMatchStatus(matchId, 'in_progress');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message);
      setStarting(false);
    }
  };

  if (!match) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.teal} size="large" />
        <Text style={styles.loadingText}>Loading lobby…</Text>
      </View>
    );
  }

  const isHost = match.hostId === myPlayerId;
  const count  = match.players.length;
  const min    = MIN[gameType];
  const max    = MAX[gameType];
  const canStart = count >= min && (gameType !== 'rang' || count === 1 || count === 4);
  const gameColor = gameType === '502' ? COLORS.teal : COLORS.red;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.gameTag, { color: gameColor }]}>
              {gameType === '502' ? '502' : 'RANG'}
            </Text>
            <Text style={styles.heading}>Match Lobby</Text>
          </View>
          <TouchableOpacity style={styles.leaveBtn} onPress={confirmLeave}>
            <Text style={styles.leaveText}>Leave</Text>
          </TouchableOpacity>
        </View>

        {/* Match code card */}
        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>MATCH CODE</Text>
          <Text style={styles.codeValue}>{match.code}</Text>
          <View style={styles.codeActions}>
            <Button
              label={copied ? '✓ Copied!' : 'Copy Code'}
              variant="secondary"
              onPress={copyCode}
              style={{ flex: 1 }}
            />
            <Button
              label="Share Match"
              variant="secondary"
              onPress={shareMatch}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        {!isFirebaseConfigured() && (
          <View style={styles.offlineNotice}>
            <Text style={styles.offlineText}>
              ⚠️ Running in local mode — Firebase not configured. See .env.example to enable real-time multiplayer.
            </Text>
          </View>
        )}

        {/* Players */}
        <View style={styles.playersSection}>
          <View style={styles.playersHeader}>
            <Text style={styles.sectionTitle}>PLAYERS</Text>
            <Text style={styles.playerCount}>
              {count}/{max}
              {count >= min ? ' ✓' : ` (need ${min - count} more)`}
            </Text>
          </View>
          {gameType === 'rang' && count === 1 && (
            <Text style={styles.soloNotice}>Starting solo adds 3 bots automatically.</Text>
          )}

          <ScrollView style={styles.playersList} showsVerticalScrollIndicator={false}>
            {match.players.map((p, i) => (
              <PlayerRow
                key={p.id}
                player={p}
                index={i}
                isMe={p.id === myPlayerId}
                isHost={p.id === match.hostId}
                gameType={gameType}
              />
            ))}
            {/* Empty seats */}
            {Array.from({ length: max - count }).map((_, i) => (
              <View key={`empty-${i}`} style={styles.emptySlot}>
                <View style={styles.emptyDot} />
                <Text style={styles.emptySlotText}>Waiting for player…</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Start button — host only */}
        {isHost && (
          <Button
            label="Start Match"
            variant="gold"
            onPress={startMatch}
            loading={starting}
            disabled={!canStart}
            fullWidth
          />
        )}
        {!isHost && (
          <View style={styles.waitingRow}>
            <ActivityIndicator color={COLORS.teal} size="small" />
            <Text style={styles.waitingText}>Waiting for host to start…</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function PlayerRow({
  player, index, isMe, isHost, gameType,
}: {
  player: Player; index: number; isMe: boolean; isHost: boolean; gameType: string;
}) {
  const teamLabel =
    gameType === 'rang'
      ? index % 2 === 0 ? 'Team A' : 'Team B'
      : null;
  const teamColor = teamLabel === 'Team A' ? COLORS.teal : COLORS.orange;

  return (
    <View style={[styles.playerRow, isMe && styles.meRow]}>
      <View style={[styles.avatar, { backgroundColor: COLORS.navyCard }]}>
        <Text style={styles.avatarText}>{player.name.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.playerInfo}>
        <Text style={styles.playerName}>
          {player.name}{isMe ? ' (You)' : ''}
        </Text>
        <View style={styles.playerTags}>
          {isHost && <Text style={styles.hostTag}>HOST</Text>}
          {teamLabel && (
            <Text style={[styles.teamTag, { color: teamColor }]}>{teamLabel}</Text>
          )}
        </View>
      </View>
      <View style={[styles.connDot, { backgroundColor: player.isConnected ? COLORS.success : COLORS.error }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: COLORS.navy },
  loading:  { flex: 1, backgroundColor: COLORS.navy, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: COLORS.whiteAlpha60, fontSize: 14 },
  container: { flex: 1, padding: 20, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  gameTag: { fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  heading: { color: COLORS.white, fontSize: 24, fontWeight: '800' },
  leaveBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: 'rgba(244,67,54,0.15)', borderWidth: 1, borderColor: COLORS.error },
  leaveText: { color: COLORS.error, fontSize: 13, fontWeight: '700' },
  codeCard: { backgroundColor: COLORS.navyLight, borderRadius: 14, padding: 18, gap: 10, borderWidth: 1, borderColor: COLORS.whiteAlpha30 },
  codeLabel: { color: COLORS.whiteAlpha60, fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  codeValue: { color: COLORS.gold, fontSize: 26, fontWeight: '900', letterSpacing: 3, textAlign: 'center' },
  codeActions: { flexDirection: 'row', gap: 10 },
  offlineNotice: { backgroundColor: 'rgba(255,152,0,0.1)', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: COLORS.warning },
  offlineText: { color: COLORS.warning, fontSize: 12, lineHeight: 17 },
  playersSection: { flex: 1, gap: 10 },
  playersHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: COLORS.whiteAlpha60, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  playerCount: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  soloNotice: { color: COLORS.whiteAlpha60, fontSize: 12 },
  playersList: { flex: 1 },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.whiteAlpha30 },
  meRow: { backgroundColor: 'rgba(255,215,0,0.05)', borderRadius: 8, paddingHorizontal: 6 },
  avatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  playerInfo: { flex: 1, gap: 3 },
  playerName: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  playerTags: { flexDirection: 'row', gap: 6 },
  hostTag: { color: COLORS.gold, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  teamTag: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  connDot: { width: 8, height: 8, borderRadius: 4 },
  emptySlot: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.whiteAlpha30, opacity: 0.4 },
  emptyDot: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: COLORS.whiteAlpha30, borderStyle: 'dashed' },
  emptySlotText: { color: COLORS.whiteAlpha30, fontSize: 13, fontStyle: 'italic' },
  waitingRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingVertical: 12 },
  waitingText: { color: COLORS.whiteAlpha60, fontSize: 13 },
});
