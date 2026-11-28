import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  Alert, BackHandler, Modal, ScrollView, ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS, SUIT_SYMBOLS, RANG_MIN_BID, RANG_MAX_BID } from '../constants';
import { RootStackParamList, RangGameState, Card, Suit } from '../types';
import {
  initRang, placeBid, selectRang, playCardRang, revealRang, startNextRoundRang,
  playRangBotTurn,
} from '../engines/engineRang';
import { subscribeToMatch, updateGameState } from '../services/matchService';
import { saveGameHistory } from '../services/historyService';
import CardView from '../components/cards/CardView';
import PlayerHand from '../components/cards/PlayerHand';
import PlayerBadge from '../components/game/PlayerBadge';
import EmojiPanel from '../components/game/EmojiPanel';
import StatusBarRang from '../components/ui/StatusBarRang';
import Button from '../components/ui/Button';

type Nav   = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'GameRang'>;
const { width } = Dimensions.get('window');

const TEAM_COLORS: ['#00bcd4', '#ff6b35'] = [COLORS.teal as any, COLORS.orange as any];

export default function GameRangScreen() {
  const nav   = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { matchId } = route.params;

  const [gameState, setGameState]       = useState<RangGameState | null>(null);
  const [playerNames, setPlayerNames]   = useState<Record<string, string>>({});
  const [botIds, setBotIds]             = useState<string[]>([]);
  const [myPlayerId]                    = useState(route.params.myPlayerId);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [suitModal, setSuitModal]       = useState(false);
  const [pendingRangCard, setPendingRangCard] = useState<Card | null>(null);
  const [loading, setLoading]           = useState(true);
  const savedHistoryRound = useRef<string | null>(null);
  const pendingBotTurn = useRef<string | null>(null);
  const handledBotTurn = useRef<string | null>(null);

  useEffect(() => {
    const unsub = subscribeToMatch(matchId, match => {
      if (!match) return;
      const names: Record<string, string> = {};
      match.players.forEach(p => { names[p.id] = p.name; });
      setPlayerNames(names);
      setBotIds(match.players.filter(p => p.isBot).map(p => p.id));

      if (match.gameState) {
        setGameState(match.gameState as RangGameState);
        setLoading(false);
      } else if (match.status === 'in_progress' && match.players.length === 4) {
        const isHost = match.hostId === myPlayerId;
        if (isHost) {
          const init = initRang(match.players.map(p => p.id), 0);
          updateGameState(matchId, init).catch(console.error);
          setGameState(init);
        }
        setLoading(false);
      }
    });
    return unsub;
  }, [matchId, myPlayerId]);

  useEffect(() => {
    if (!gameState || gameState.phase !== 'round_over') return;
    const historyId = `${matchId}_round_${gameState.round}`;
    if (savedHistoryRound.current === historyId) return;

    const ownPlayer = gameState.players.find(player => player.playerId === myPlayerId);
    if (!ownPlayer || gameState.lastRoundWinnerTeam === null) return;

    savedHistoryRound.current = historyId;
    saveGameHistory({
      id: historyId,
      matchId,
      gameType: 'rang',
      round: gameState.round,
      ownPlayerId: myPlayerId,
      ownPlayerName: playerNames[myPlayerId] ?? myPlayerId,
      ownScore: gameState.scores[ownPlayer.teamIndex],
      didWin: ownPlayer.teamIndex === gameState.lastRoundWinnerTeam,
      players: gameState.players.map(player => ({
        playerId: player.playerId,
        name: playerNames[player.playerId] ?? player.playerId,
        score: gameState.scores[player.teamIndex],
        team: player.teamIndex,
        isWinner: player.teamIndex === gameState.lastRoundWinnerTeam,
      })),
    }).catch(error => {
      console.error('Could not save Rang round history:', error);
      Alert.alert('History not saved', 'Could not save this Rang round to your history. Check your connection and try again later.');
    });
  }, [gameState, matchId, myPlayerId, playerNames]);

  useEffect(() => {
    if (!gameState) return;
    if (!['bidding', 'rang_selection', 'playing'].includes(gameState.phase)) return;
    const botId = gameState.phase === 'rang_selection'
      ? gameState.bidderId
      : gameState.turnOrder[gameState.currentPlayerIndex];
    if (!botId) return;
    if (!botIds.includes(botId)) return;

    const turnKey = [
      gameState.round,
      gameState.phase,
      gameState.currentPlayerIndex,
      gameState.bids.length,
      gameState.currentTrick?.cards.length ?? 0,
      gameState.players.reduce((total, player) => total + player.hand.length, 0),
    ].join(':');
    if (handledBotTurn.current === turnKey || pendingBotTurn.current === turnKey) return;

    pendingBotTurn.current = turnKey;
    const timeout = setTimeout(() => {
      pendingBotTurn.current = null;
      handledBotTurn.current = turnKey;
      const result = playRangBotTurn(gameState, botId);
      if (!result) {
        console.error(`Bot ${botId} could not make a move during ${gameState.phase}`);
      } else if (result.valid) {
        setGameState(result.state);
        updateGameState(matchId, result.state).catch(console.error);
      } else {
        console.error(`Bot ${botId} made an invalid move: ${result.reason}`);
      }
    }, 500);

    return () => {
      clearTimeout(timeout);
      if (pendingBotTurn.current === turnKey) pendingBotTurn.current = null;
    };
  }, [gameState, matchId, botIds]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        Alert.alert('Leave Game', 'Are you sure?', [
          { text: 'Stay', style: 'cancel' },
          { text: 'Leave', style: 'destructive', onPress: () => nav.navigate('MainMenu') },
        ]);
        return true;
      });
      return () => sub.remove();
    }, [])
  );

  const push = (newState: RangGameState) => {
    setGameState(newState);
    updateGameState(matchId, newState).catch(console.error);
  };

  const isMyTurn = (): boolean => {
    if (!gameState || !myPlayerId) return false;
    if (gameState.phase === 'rang_selection') return gameState.bidderId === myPlayerId;
    return gameState.turnOrder[gameState.currentPlayerIndex] === myPlayerId;
  };

  const isBidder = gameState?.bidderId === myPlayerId;
  const myPlayer = gameState?.players.find(p => p.playerId === myPlayerId);
  const myHand   = myPlayer?.hand ?? [];

  // ── Bidding ───────────────────────────────────────────────────────────────

  const handleBid = (amount: number | null) => {
    if (!gameState || !myPlayerId) return;
    const result = placeBid(gameState, myPlayerId, amount);
    if (!result.valid) { Alert.alert('Invalid bid', result.reason); return; }
    push(result.state);
  };

  // ── Rang selection ────────────────────────────────────────────────────────

  const handleRangCardSelect = (card: Card) => {
    setPendingRangCard(card);
    setSuitModal(true);
  };

  const handleRangSuitConfirm = (suit: Suit) => {
    if (!gameState || !myPlayerId || !pendingRangCard) return;
    if (pendingRangCard.suit !== suit) {
      Alert.alert('Wrong suit', 'The card you selected must match the declared suit.');
      return;
    }
    const result = selectRang(gameState, myPlayerId, suit, pendingRangCard);
    if (!result.valid) { Alert.alert('Error', result.reason); return; }
    setSuitModal(false);
    setPendingRangCard(null);
    push(result.state);
  };

  // ── Playing tricks ────────────────────────────────────────────────────────

  const handlePlayCard = (card: Card) => {
    if (!gameState || !myPlayerId || !isMyTurn()) return;
    if (gameState.phase === 'rang_selection') {
      handleRangCardSelect(card);
      return;
    }
    const result = playCardRang(gameState, myPlayerId, card);
    if (!result.valid) { Alert.alert('Invalid move', result.reason); return; }
    push(result.state);
  };

  const handleRevealRang = () => {
    if (!gameState || !myPlayerId) return;
    const result = revealRang(gameState, myPlayerId);
    if (!result.valid) { Alert.alert('Cannot reveal', result.reason); return; }
    push(result.state);
  };

  if (loading || !gameState) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.teal} size="large" />
        <Text style={styles.loadingText}>Setting up Rang…</Text>
      </View>
    );
  }

  const opponents  = gameState.players.filter(p => p.playerId !== myPlayerId);
  const currentTurnId = gameState.turnOrder[gameState.currentPlayerIndex];
  const myTeam     = myPlayer?.teamIndex ?? 0;

  // Position opponents: top (across), right, left based on seat
  const mySeat    = myPlayer?.seatIndex ?? 0;
  const topSeat   = (mySeat + 2) % 4;
  const rightSeat = (mySeat + 1) % 4;
  const leftSeat  = (mySeat + 3) % 4;
  const topOpp    = gameState.players.find(p => p.seatIndex === topSeat);
  const rightOpp  = gameState.players.find(p => p.seatIndex === rightSeat);
  const leftOpp   = gameState.players.find(p => p.seatIndex === leftSeat);

  const isBiddingPhase = gameState.phase === 'bidding';
  const isRangSelectPhase = gameState.phase === 'rang_selection';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.root}>
        {/* Left sidebar */}
        <View style={styles.sidebar}>
          <View style={styles.teamBox}>
            <View style={[styles.teamBadge, { backgroundColor: TEAM_COLORS[0] + '33' }]}>
              <Text style={[styles.teamLabel, { color: TEAM_COLORS[0] }]}>TEAM A</Text>
              <Text style={styles.teamMembers}>
                {gameState.players.filter(p => p.teamIndex === 0)
                  .map(p => playerNames[p.playerId] ?? p.playerId).join(', ')}
              </Text>
            </View>
            <View style={[styles.teamBadge, { backgroundColor: TEAM_COLORS[1] + '33' }]}>
              <Text style={[styles.teamLabel, { color: TEAM_COLORS[1] }]}>TEAM B</Text>
              <Text style={styles.teamMembers}>
                {gameState.players.filter(p => p.teamIndex === 1)
                  .map(p => playerNames[p.playerId] ?? p.playerId).join(', ')}
              </Text>
            </View>
          </View>

          <View style={styles.infoGrid}>
            <InfoRow label="Bid Team"  value={gameState.bidderId ? (gameState.players.find(p=>p.playerId===gameState.bidderId)?.teamIndex === 0 ? 'Team A' : 'Team B') : 'Not set'} />
            <InfoRow label="Target"    value={gameState.bidAmount ? String(gameState.bidAmount) : '—'} />
            <InfoRow label="Progress"  value={gameState.bidderId ? String(gameState.teamTricks[gameState.players.find(p=>p.playerId===gameState.bidderId)?.teamIndex ?? 0]) : '—'} />
            <InfoRow label="Defenders" value={gameState.bidderId ? String(gameState.teamTricks[gameState.players.find(p=>p.playerId===gameState.bidderId)?.teamIndex === 0 ? 1 : 0]) : '—'} />
            <InfoRow label="Tricks Left" value={String(13 - gameState.teamTricks[0] - gameState.teamTricks[1] - gameState.centralPile.length)} />
          </View>

          {/* Player scores */}
          {gameState.players.map(p => (
            <View key={p.playerId} style={[
              styles.playerScoreRow,
              p.playerId === myPlayerId && styles.meHighlight,
              p.playerId === currentTurnId && styles.currentTurnHighlight,
            ]}>
              <View>
                <Text style={styles.pName} numberOfLines={1}>
                  {p.playerId === currentTurnId && '♦ '}
                  {playerNames[p.playerId] ?? p.playerId}
                </Text>
                <Text style={styles.pCards}>{p.hand.length} cards</Text>
              </View>
              <Text style={styles.pScore}>{gameState.scores[p.teamIndex]} pts</Text>
            </View>
          ))}
        </View>

        {/* Main area */}
        <View style={styles.main}>
          <StatusBarRang state={gameState} playerNames={playerNames} />

          {/* Top opponent */}
          {topOpp && (
            <View style={styles.topOpponent}>
              <PlayerBadge
                name={playerNames[topOpp.playerId] ?? topOpp.playerId}
                cardCount={topOpp.hand.length}
                isCurrentTurn={topOpp.playerId === currentTurnId}
                teamLabel={topOpp.teamIndex === 0 ? 'A' : 'B'}
                teamColor={TEAM_COLORS[topOpp.teamIndex]}
                compact
              />
            </View>
          )}

          {/* Side opponents + table */}
          <View style={styles.tableRow}>
            {leftOpp && (
              <PlayerBadge
                name={playerNames[leftOpp.playerId] ?? leftOpp.playerId}
                cardCount={leftOpp.hand.length}
                isCurrentTurn={leftOpp.playerId === currentTurnId}
                teamLabel={leftOpp.teamIndex === 0 ? 'A' : 'B'}
                teamColor={TEAM_COLORS[leftOpp.teamIndex]}
                compact
              />
            )}

            {/* Trick area / central pile */}
            <View style={styles.trickArea}>
              {gameState.currentTrick?.cards.map(({ playerId, card }) => (
                <View key={card.id} style={styles.trickCardWrapper}>
                  <CardView card={card} small />
                  <Text style={styles.trickCardName}>
                    {playerNames[playerId]?.slice(0, 4) ?? playerId}
                  </Text>
                </View>
              ))}
              {gameState.centralPile.length > 0 && (
                <View style={styles.centralPileBadge}>
                  <Text style={styles.centralPileText}>Pile: {gameState.centralPile.length}</Text>
                </View>
              )}
              {!gameState.rangRevealed && gameState.phase === 'playing' && isBidder && (
                <TouchableOpacity style={styles.revealBtn} onPress={handleRevealRang}>
                  <Text style={styles.revealBtnText}>Reveal Rang</Text>
                </TouchableOpacity>
              )}
            </View>

            {rightOpp && (
              <PlayerBadge
                name={playerNames[rightOpp.playerId] ?? rightOpp.playerId}
                cardCount={rightOpp.hand.length}
                isCurrentTurn={rightOpp.playerId === currentTurnId}
                teamLabel={rightOpp.teamIndex === 0 ? 'A' : 'B'}
                teamColor={TEAM_COLORS[rightOpp.teamIndex]}
                compact
              />
            )}
          </View>

          {/* Turn/phase indicator */}
          {isMyTurn() && gameState.phase === 'playing' && (
            <View style={styles.yourTurn}>
              <Text style={styles.yourTurnText}>♦ Your Turn</Text>
            </View>
          )}
          {isMyTurn() && isRangSelectPhase && (
            <Text style={styles.instructionText}>Select a card to place face-down as your hidden Rang card</Text>
          )}
          {!isMyTurn() && (
            <Text style={styles.waitText}>
              {playerNames[currentTurnId] ?? currentTurnId}'s turn…
            </Text>
          )}

          {/* Bidding panel */}
          {isBiddingPhase && isMyTurn() && (
            <View style={styles.biddingPanel}>
              <Text style={styles.biddingTitle}>Bidding Phase</Text>
              <Text style={styles.biddingSub}>Your turn to bid.</Text>
              <View style={styles.bidGrid}>
                <TouchableOpacity style={styles.passBtn} onPress={() => handleBid(null)}>
                  <Text style={styles.passBtnText}>Pass</Text>
                </TouchableOpacity>
                {[8,9,10,11,12,13].map(n => (
                  <TouchableOpacity key={n} style={styles.bidBtn} onPress={() => handleBid(n)}>
                    <Text style={styles.bidBtnText}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
          {isBiddingPhase && !isMyTurn() && (
            <View style={styles.waitPanel}>
              <Text style={styles.waitPanelText}>
                Waiting for {playerNames[currentTurnId] ?? currentTurnId} to bid…
              </Text>
            </View>
          )}

          {/* Player hand */}
          <View style={styles.handArea}>
            <Text style={styles.handLabel}>YOUR HAND ({myHand.length} CARDS)</Text>
            <PlayerHand
              cards={myHand}
              selectable={isMyTurn() && (gameState.phase === 'playing' || isRangSelectPhase)}
              onSelectCard={handlePlayCard}
              disabled={!isMyTurn()}
            />
          </View>

          <View style={styles.emojiRow}>
            <EmojiPanel />
          </View>
        </View>
      </View>

      {/* Rang suit selection modal (during rang_selection) */}
      <Modal visible={suitModal} transparent animationType="fade">
        <View style={styles.suitOverlay}>
          <View style={styles.suitSheet}>
            <Text style={styles.suitTitle}>Select Rang Suit</Text>
            <Text style={styles.suitSub}>
              {pendingRangCard
                ? `You chose ${pendingRangCard.rank} of ${pendingRangCard.suit}. Confirm suit:`
                : 'Choose the trump suit'}
            </Text>
            <View style={styles.suitGrid}>
              {(['spades','hearts','diamonds','clubs'] as Suit[]).map(suit => (
                <TouchableOpacity
                  key={suit}
                  style={[
                    styles.suitBtn,
                    pendingRangCard && pendingRangCard.suit !== suit && styles.suitBtnDisabled,
                  ]}
                  onPress={() => handleRangSuitConfirm(suit)}
                  disabled={pendingRangCard ? pendingRangCard.suit !== suit : false}
                >
                  <Text style={[styles.suitBtnSymbol, (suit === 'hearts' || suit === 'diamonds') && { color: COLORS.red }]}>
                    {SUIT_SYMBOLS[suit]}
                  </Text>
                  <Text style={styles.suitBtnName}>{suit}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Button label="Cancel" variant="ghost" onPress={() => { setSuitModal(false); setPendingRangCard(null); }} fullWidth />
          </View>
        </View>
      </Modal>

      {/* Round over modal */}
      {gameState.phase === 'round_over' && (
        <Modal visible transparent animationType="fade">
          <View style={styles.suitOverlay}>
            <View style={styles.suitSheet}>
              <Text style={styles.suitTitle}>Round Over</Text>
              <Text style={styles.suitSub}>{gameState.lastAction}</Text>
              <View style={styles.teamScoreRow}>
                <TeamScoreBox team={0} score={gameState.scores[0]} tricks={gameState.teamTricks[0]} color={TEAM_COLORS[0]} />
                <TeamScoreBox team={1} score={gameState.scores[1]} tricks={gameState.teamTricks[1]} color={TEAM_COLORS[1]} />
              </View>
              <Button
                label="Next Round"
                variant="gold"
                onPress={() => {
                  const newState = startNextRoundRang(gameState, 0);
                  push(newState);
                }}
                fullWidth
                style={{ marginTop: 12 }}
              />
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function TeamScoreBox({ team, score, tricks, color }: {
  team: 0 | 1; score: number; tricks: number; color: string;
}) {
  return (
    <View style={[styles.teamScoreBox, { borderColor: color }]}>
      <Text style={[styles.teamScoreLabel, { color }]}>Team {team === 0 ? 'A' : 'B'}</Text>
      <Text style={styles.teamScoreValue}>{score} pts</Text>
      <Text style={styles.teamTricks}>{tricks} tricks</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: COLORS.felt },
  loading:     { flex: 1, backgroundColor: COLORS.felt, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: COLORS.white, fontSize: 14 },
  root:        { flex: 1, flexDirection: 'row' },
  sidebar: { width: 120, backgroundColor: COLORS.navy, padding: 8, gap: 10, borderRightWidth: 1, borderRightColor: COLORS.whiteAlpha30 },
  teamBox: { gap: 6 },
  teamBadge: { borderRadius: 8, padding: 6 },
  teamLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  teamMembers: { color: COLORS.whiteAlpha60, fontSize: 9, marginTop: 1 },
  infoGrid: { gap: 4 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoLabel: { color: COLORS.whiteAlpha30, fontSize: 9 },
  infoValue: { color: COLORS.white, fontSize: 9, fontWeight: '700' },
  playerScoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.whiteAlpha30 },
  meHighlight: { backgroundColor: 'rgba(255,215,0,0.05)', borderRadius: 4, paddingHorizontal: 2 },
  currentTurnHighlight: { backgroundColor: 'rgba(0,188,212,0.08)', borderRadius: 4, paddingHorizontal: 2 },
  pName: { color: COLORS.white, fontSize: 10, fontWeight: '600', maxWidth: 70 },
  pCards: { color: COLORS.whiteAlpha30, fontSize: 8 },
  pScore: { color: COLORS.orange, fontSize: 10, fontWeight: '700' },
  main: { flex: 1, padding: 10, gap: 8 },
  topOpponent: { alignItems: 'center' },
  tableRow: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 },
  trickArea: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', alignItems: 'center', minHeight: 80 },
  trickCardWrapper: { alignItems: 'center', gap: 2 },
  trickCardName: { color: COLORS.whiteAlpha60, fontSize: 8 },
  centralPileBadge: { backgroundColor: COLORS.navyCard, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  centralPileText: { color: COLORS.gold, fontSize: 11, fontWeight: '700' },
  revealBtn: { backgroundColor: COLORS.orange, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  revealBtnText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  yourTurn: { alignSelf: 'center', backgroundColor: 'rgba(255,215,0,0.2)', borderWidth: 1, borderColor: COLORS.gold, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5 },
  yourTurnText: { color: COLORS.gold, fontSize: 12, fontWeight: '700' },
  instructionText: { color: COLORS.teal, fontSize: 11, textAlign: 'center', fontStyle: 'italic' },
  waitText: { color: COLORS.whiteAlpha60, fontSize: 11, textAlign: 'center' },
  biddingPanel: { backgroundColor: COLORS.navyCard, borderRadius: 12, padding: 14, gap: 8 },
  biddingTitle: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  biddingSub: { color: COLORS.whiteAlpha60, fontSize: 12 },
  bidGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  passBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, backgroundColor: COLORS.navyLight, borderWidth: 1, borderColor: COLORS.whiteAlpha30 },
  passBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  bidBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, backgroundColor: COLORS.error },
  bidBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  waitPanel: { backgroundColor: COLORS.navyCard, borderRadius: 10, padding: 12, alignItems: 'center' },
  waitPanelText: { color: COLORS.whiteAlpha60, fontSize: 12 },
  handArea: { gap: 4 },
  handLabel: { color: COLORS.whiteAlpha60, fontSize: 9, fontWeight: '700', letterSpacing: 1.5, textAlign: 'center' },
  emojiRow: { alignItems: 'flex-end' },
  // Suit modal
  suitOverlay: { flex: 1, backgroundColor: COLORS.overlayDark, justifyContent: 'center', alignItems: 'center', padding: 24 },
  suitSheet: { backgroundColor: COLORS.navyLight, borderRadius: 18, padding: 24, width: '100%', maxWidth: 360, gap: 14 },
  suitTitle: { color: COLORS.white, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  suitSub: { color: COLORS.whiteAlpha60, fontSize: 13, textAlign: 'center' },
  suitGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  suitBtn: { flex: 1, minWidth: '45%', backgroundColor: COLORS.navyCard, borderRadius: 12, padding: 16, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: COLORS.whiteAlpha30 },
  suitBtnDisabled: { opacity: 0.3 },
  suitBtnSymbol: { fontSize: 28, color: COLORS.white },
  suitBtnName: { color: COLORS.whiteAlpha60, fontSize: 11, textTransform: 'capitalize' },
  teamScoreRow: { flexDirection: 'row', gap: 12 },
  teamScoreBox: { flex: 1, borderRadius: 10, borderWidth: 1.5, padding: 14, alignItems: 'center', gap: 4 },
  teamScoreLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  teamScoreValue: { color: COLORS.white, fontSize: 20, fontWeight: '900' },
  teamTricks: { color: COLORS.whiteAlpha60, fontSize: 10 },
});
