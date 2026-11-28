import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  Alert, BackHandler, TouchableOpacity, Modal,
  Dimensions, ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS, SUIT_SYMBOLS } from '../constants';
import { RootStackParamList, Game502State, Card, Suit } from '../types';
import {
  initGame502, playCard502, drawCard502,
  getLegalMoves, canPlayCard,
} from '../engines/engine502';
import { subscribeToMatch, updateGameState, updateMatchStatus } from '../services/matchService';
import { saveGameHistory } from '../services/historyService';
import CardView from '../components/cards/CardView';
import PlayerHand from '../components/cards/PlayerHand';
import CardPile from '../components/cards/CardPile';
import PlayerBadge from '../components/game/PlayerBadge';
import EmojiPanel from '../components/game/EmojiPanel';
import Scoreboard502 from '../components/ui/Scoreboard502';
import StatusBar502 from '../components/ui/StatusBar502';
import Button from '../components/ui/Button';

type Nav   = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Game502'>;
const { width } = Dimensions.get('window');

export default function Game502Screen() {
  const nav   = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { matchId, myPlayerId } = route.params;

  const [gameState, setGameState]       = useState<Game502State | null>(null);
  const [playerNames, setPlayerNames]   = useState<Record<string, string>>({});
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [suitModal, setSuitModal]       = useState(false);
  const [pendingJack, setPendingJack]   = useState<Card | null>(null);
  const [showScores, setShowScores]     = useState(false);
  const [loading, setLoading]           = useState(true);
  const savedHistoryMatch = useRef<string | null>(null);

  // Bootstrap: on mount, fetch match and initialize/restore game state
  useEffect(() => {
    const unsub = subscribeToMatch(matchId, match => {
      if (!match) return;

      const names: Record<string, string> = {};
      match.players.forEach(p => { names[p.id] = p.name; });
      setPlayerNames(names);

      if (match.gameState) {
        setGameState(match.gameState as Game502State);
        setLoading(false);
      } else if (match.status === 'in_progress' && match.players.length >= 2) {
        // Host initializes game state
        const isHost = match.players[0]?.id === myPlayerId;
        if (isHost) {
          const initialState = initGame502(
            match.players.map(p => p.id),
            names,
            match.players[0].id,
          );
          updateGameState(matchId, initialState).catch(console.error);
          setGameState(initialState);
        }
        setLoading(false);
      }
    });
    return unsub;
  }, [matchId, myPlayerId]);

  useEffect(() => {
    if (!gameState || gameState.phase !== 'match_over' || savedHistoryMatch.current === matchId) return;

    const ownPlayer = gameState.players.find(player => player.playerId === myPlayerId);
    if (!ownPlayer) return;

    savedHistoryMatch.current = matchId;
    saveGameHistory({
      id: matchId,
      matchId,
      gameType: '502',
      ownPlayerId: myPlayerId,
      ownPlayerName: playerNames[myPlayerId] ?? myPlayerId,
      ownScore: ownPlayer.score,
      didWin: gameState.matchWinnerId === myPlayerId,
      players: gameState.players.map(player => ({
        playerId: player.playerId,
        name: playerNames[player.playerId] ?? player.playerId,
        score: player.score,
        isWinner: gameState.matchWinnerId === player.playerId,
      })),
    }).catch(error => {
      console.error('Could not save 502 game history:', error);
      Alert.alert('History not saved', 'Could not save this game to your history. Check your connection and try again later.');
    });
  }, [gameState, matchId, myPlayerId, playerNames]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        confirmLeave();
        return true;
      });
      return () => sub.remove();
    }, [gameState])
  );

  const confirmLeave = () => {
    Alert.alert('Leave Game', 'Are you sure? The match will continue without you.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => nav.navigate('MainMenu') },
    ]);
  };

  const isMyTurn = (): boolean => {
    if (!gameState || !myPlayerId) return false;
    return gameState.turnOrder[gameState.currentPlayerIndex] === myPlayerId;
  };

  const myPlayer = gameState?.players.find(p => p.playerId === myPlayerId);
  const myHand   = myPlayer?.hand ?? [];

  const legalMoves = gameState && isMyTurn()
    ? getLegalMoves(gameState)
    : [];
  const legalIds = new Set(legalMoves.map(c => c.id));

  const handleSelectCard = (card: Card) => {
    if (!isMyTurn() || !gameState) return;
    if (gameState.pendingPenalty.type && !canPlayCard(gameState, card)) return;
    setSelectedCard(prev => prev?.id === card.id ? null : card);
  };

  const handlePlayCard = () => {
    if (!selectedCard || !gameState || !myPlayerId) return;
    if (selectedCard.rank === 'J') {
      setPendingJack(selectedCard);
      setSuitModal(true);
      return;
    }
    applyPlay(selectedCard, undefined);
  };

  const applyPlay = (card: Card, suit?: Suit) => {
    if (!gameState || !myPlayerId) return;
    const result = playCard502(gameState, myPlayerId, card, suit);
    if (!result.valid) {
      Alert.alert('Invalid move', result.reason);
      return;
    }
    setSelectedCard(null);
    setGameState(result.state);
    updateGameState(matchId, result.state).catch(console.error);

    if (result.state.phase === 'round_over' || result.state.phase === 'match_over') {
      setShowScores(true);
    }
  };

  const handleDraw = () => {
    if (!gameState || !myPlayerId || !isMyTurn()) return;
    const result = drawCard502(gameState, myPlayerId);
    if (!result.valid) { Alert.alert('Cannot draw', result.reason); return; }
    setGameState(result.state);
    updateGameState(matchId, result.state).catch(console.error);
  };

  if (loading || !gameState) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.teal} size="large" />
        <Text style={styles.loadingText}>Setting up game…</Text>
      </View>
    );
  }

  const topDiscard = gameState.discardPile[gameState.discardPile.length - 1];
  const opponents  = gameState.players.filter(p => p.playerId !== myPlayerId);
  const currentTurnId = gameState.turnOrder[gameState.currentPlayerIndex];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.root}>
        {/* Left sidebar */}
        <View style={styles.sidebar}>
          <TouchableOpacity onPress={confirmLeave} style={styles.backBtn}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>

          <Scoreboard502
            players={gameState.players}
            playerNames={playerNames}
            currentPlayerId={myPlayerId}
          />

          <View style={styles.roundHistory}>
            <Text style={styles.sectionLabel}>ROUND HISTORY</Text>
            <View style={styles.roundRow}>
              <Text style={styles.roundLabel}>Round</Text>
              <Text style={styles.roundValue}>{gameState.round}</Text>
            </View>
            {gameState.roundWinnerId && (
              <Text style={styles.roundWinner}>
                Last won by {playerNames[gameState.roundWinnerId] ?? gameState.roundWinnerId}
              </Text>
            )}
          </View>
        </View>

        {/* Main area */}
        <View style={styles.main}>
          {/* Status bar */}
          <StatusBar502 state={gameState} playerNames={playerNames} />

          {/* Opponents */}
          <View style={styles.opponents}>
            {opponents.map(opp => (
              <PlayerBadge
                key={opp.playerId}
                name={playerNames[opp.playerId] ?? opp.playerId}
                cardCount={opp.hand.length}
                isCurrentTurn={opp.playerId === currentTurnId}
                score={opp.score}
                isEliminated={opp.eliminated}
                compact
              />
            ))}
          </View>

          {/* Table — draw + discard */}
          <View style={styles.tableArea}>
            <CardPile
              topCard={gameState.drawPile[0]}
              count={gameState.drawPile.length}
              label="Draw Pile"
              faceDown
              highlighted={isMyTurn() && !selectedCard}
              onPress={isMyTurn() ? handleDraw : undefined}
              disabled={!isMyTurn()}
            />
            <CardPile
              topCard={topDiscard}
              label="Middle Pile"
              highlighted={false}
            />
          </View>

          {/* Turn indicator */}
          {isMyTurn() ? (
            <View style={styles.yourTurn}>
              <Text style={styles.yourTurnText}>♦ Your Turn</Text>
            </View>
          ) : (
            <Text style={styles.waitTurn}>
              {playerNames[currentTurnId] ?? currentTurnId}'s turn…
            </Text>
          )}

          {/* Player hand */}
          <View style={styles.handArea}>
            <Text style={styles.handLabel}>YOUR HAND ({myHand.length} CARDS)</Text>
            <PlayerHand
              cards={myHand}
              selectable={isMyTurn()}
              selectedCardId={selectedCard?.id}
              onSelectCard={handleSelectCard}
              disabled={!isMyTurn()}
            />
          </View>

          {/* Play button */}
          {isMyTurn() && selectedCard && (
            <TouchableOpacity
              style={[
                styles.playBtn,
                !legalIds.has(selectedCard.id) && styles.playBtnDisabled,
              ]}
              onPress={handlePlayCard}
              disabled={!legalIds.has(selectedCard.id)}
            >
              <Text style={styles.playBtnText}>
                Play {selectedCard.rank}{SUIT_SYMBOLS[selectedCard.suit]}
              </Text>
            </TouchableOpacity>
          )}

          {/* Emoji panel */}
          <View style={styles.emojiRow}>
            <EmojiPanel />
          </View>
        </View>
      </View>

      {/* Suit declaration modal */}
      <Modal visible={suitModal} transparent animationType="fade">
        <View style={styles.suitOverlay}>
          <View style={styles.suitSheet}>
            <Text style={styles.suitTitle}>Declare a Suit</Text>
            <Text style={styles.suitSub}>You played a Jack — choose the active suit</Text>
            <View style={styles.suitGrid}>
              {(['spades','hearts','diamonds','clubs'] as Suit[]).map(suit => (
                <TouchableOpacity
                  key={suit}
                  style={[
                    styles.suitBtn,
                    (suit === 'hearts' || suit === 'diamonds') && styles.suitBtnRed,
                  ]}
                  onPress={() => {
                    setSuitModal(false);
                    if (pendingJack) applyPlay(pendingJack, suit);
                    setPendingJack(null);
                  }}
                >
                  <Text style={styles.suitBtnSymbol}>{SUIT_SYMBOLS[suit]}</Text>
                  <Text style={styles.suitBtnName}>{suit}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Round over / match over modal */}
      {showScores && (
        <Modal visible transparent animationType="fade">
          <View style={styles.suitOverlay}>
            <View style={styles.suitSheet}>
              <Text style={styles.suitTitle}>
                {gameState.phase === 'match_over' ? '🏆 Match Over!' : '🎴 Round Over'}
              </Text>
              {gameState.matchWinnerId && (
                <Text style={styles.winnerText}>
                  Winner: {playerNames[gameState.matchWinnerId] ?? gameState.matchWinnerId}
                </Text>
              )}
              <Scoreboard502
                players={gameState.players}
                playerNames={playerNames}
                currentPlayerId={myPlayerId}
              />
              <Button
                label={gameState.phase === 'match_over' ? 'Back to Menu' : 'Continue'}
                onPress={() => {
                  setShowScores(false);
                  if (gameState.phase === 'match_over') nav.navigate('MainMenu');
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

const styles = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: COLORS.felt },
  loading:     { flex: 1, backgroundColor: COLORS.felt, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: COLORS.white, fontSize: 14 },
  root:        { flex: 1, flexDirection: 'row' },
  sidebar: {
    width: 120,
    backgroundColor: COLORS.navy,
    padding: 10,
    gap: 12,
    borderRightWidth: 1,
    borderRightColor: COLORS.whiteAlpha30,
  },
  backBtn: { alignItems: 'center', paddingVertical: 4 },
  backIcon: { color: COLORS.white, fontSize: 28, fontWeight: '300' },
  roundHistory: { gap: 6 },
  sectionLabel: { color: COLORS.whiteAlpha30, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  roundRow: { flexDirection: 'row', justifyContent: 'space-between' },
  roundLabel: { color: COLORS.whiteAlpha60, fontSize: 11 },
  roundValue: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  roundWinner: { color: COLORS.gold, fontSize: 10, lineHeight: 14 },
  main:    { flex: 1, padding: 10, gap: 8 },
  opponents: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  tableArea: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 30,
    flex: 1,
  },
  yourTurn: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,215,0,0.2)',
    borderWidth: 1,
    borderColor: COLORS.gold,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  yourTurnText: { color: COLORS.gold, fontSize: 12, fontWeight: '700' },
  waitTurn: { color: COLORS.whiteAlpha60, fontSize: 11, textAlign: 'center' },
  handArea: { gap: 4 },
  handLabel: { color: COLORS.whiteAlpha60, fontSize: 9, fontWeight: '700', letterSpacing: 1.5, textAlign: 'center' },
  playBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  playBtnDisabled: { backgroundColor: COLORS.whiteAlpha30 },
  playBtnText: { color: COLORS.navy, fontSize: 14, fontWeight: '800' },
  emojiRow: { alignItems: 'flex-end' },
  // Suit modal
  suitOverlay: { flex: 1, backgroundColor: COLORS.overlayDark, justifyContent: 'center', alignItems: 'center', padding: 24 },
  suitSheet: { backgroundColor: COLORS.navyLight, borderRadius: 18, padding: 24, width: '100%', maxWidth: 360, gap: 14 },
  suitTitle: { color: COLORS.white, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  suitSub:   { color: COLORS.whiteAlpha60, fontSize: 13, textAlign: 'center' },
  suitGrid:  { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  suitBtn: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.navyCard,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.whiteAlpha30,
  },
  suitBtnRed: { borderColor: COLORS.red },
  suitBtnSymbol: { fontSize: 28, color: COLORS.white },
  suitBtnName: { color: COLORS.whiteAlpha60, fontSize: 11, textTransform: 'capitalize' },
  winnerText: { color: COLORS.gold, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
