import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableWithoutFeedback,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../../constants';
import { GameType, Player, RootStackParamList } from '../../types';
import { createMatch, joinMatch, generatePlayerId } from '../../services/matchService';
import Button from './Button';

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface Props {
  visible: boolean;
  gameType: GameType;
  onClose: () => void;
}

type ModalView = 'menu' | 'create' | 'join' | 'name';

export default function GameSelectionModal({ visible, gameType, onClose }: Props) {
  const nav = useNavigation<Nav>();
  const [view, setView]       = useState<ModalView>('menu');
  const [name, setName]       = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState<'create' | 'join' | null>(null);

  const title = gameType === '502' ? '502' : 'Rang';
  const color = gameType === '502' ? COLORS.teal : COLORS.red;

  const reset = () => {
    setView('menu');
    setName('');
    setJoinCode('');
    setLoading(false);
    setPendingAction(null);
  };

  const handleClose = () => { reset(); onClose(); };

  const goToRules = () => {
    handleClose();
    nav.navigate(gameType === '502' ? 'Rules502' : 'RulesRang');
  };

  const proceedWithName = async () => {
    if (!name.trim()) { Alert.alert('Enter your name', 'Please enter a player name.'); return; }
    setLoading(true);

    const player: Player = {
      id: generatePlayerId(),
      name: name.trim(),
      isHost: pendingAction === 'create',
      isConnected: true,
      seatIndex: 0,
    };

    try {
      if (pendingAction === 'create') {
        const match = await createMatch(gameType, player);
        reset();
        onClose();
        nav.navigate('Lobby', { matchId: match.id, gameType, myPlayerId: player.id });
      } else {
        const { match, error } = await joinMatch(joinCode.trim().toUpperCase(), player);
        if (error) {
          Alert.alert('Cannot join', error);
          setLoading(false);
          return;
        }
        reset();
        onClose();
        nav.navigate('Lobby', { matchId: match.id, gameType, myPlayerId: player.id });
      }
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Something went wrong');
      setLoading(false);
    }
  };

  const renderMenu = () => (
    <>
      <Text style={styles.sub}>What would you like to do?</Text>
      <View style={styles.btnGroup}>
        <TouchableOpacity
          style={[styles.optionBtn, { borderColor: color }]}
          onPress={() => { setPendingAction('create'); setView('name'); }}
        >
          <Text style={styles.optionIcon}>🎮</Text>
          <Text style={[styles.optionTitle, { color }]}>Start Match</Text>
          <Text style={styles.optionSub}>Create a new lobby</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionBtn, { borderColor: COLORS.whiteAlpha30 }]}
          onPress={() => { setPendingAction('join'); setView('join'); }}
        >
          <Text style={styles.optionIcon}>🔗</Text>
          <Text style={styles.optionTitle}>Join Match</Text>
          <Text style={styles.optionSub}>Enter a match code</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.rulesLink} onPress={goToRules}>
        <Text style={styles.rulesLinkText}>📖 View Game Rules</Text>
      </TouchableOpacity>
    </>
  );

  const renderJoin = () => (
    <>
      <Text style={styles.sub}>Enter the match code shared by the host</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. BRAVE-LION-42"
        placeholderTextColor={COLORS.whiteAlpha30}
        value={joinCode}
        onChangeText={t => setJoinCode(t.toUpperCase())}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={20}
      />
      <View style={styles.row}>
        <Button label="Back" variant="ghost" onPress={() => setView('menu')} style={{ flex: 1 }} />
        <Button
          label="Continue"
          onPress={() => {
            if (!joinCode.trim()) { Alert.alert('Enter code', 'Please enter a match code.'); return; }
            setView('name');
          }}
          style={{ flex: 1 }}
        />
      </View>
    </>
  );

  const renderName = () => (
    <>
      <Text style={styles.sub}>What should we call you?</Text>
      <TextInput
        style={styles.input}
        placeholder="Your name"
        placeholderTextColor={COLORS.whiteAlpha30}
        value={name}
        onChangeText={setName}
        maxLength={20}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={proceedWithName}
      />
      <View style={styles.row}>
        <Button
          label="Back"
          variant="ghost"
          onPress={() => setView(pendingAction === 'create' ? 'menu' : 'join')}
          style={{ flex: 1 }}
        />
        <Button
          label={pendingAction === 'create' ? 'Create Lobby' : 'Join Match'}
          loading={loading}
          onPress={proceedWithName}
          style={{ flex: 1 }}
        />
      </View>
    </>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoider}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={styles.overlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.sheet}>
                <ScrollView
                  bounces={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={styles.sheetContent}
                  showsVerticalScrollIndicator={false}
                >
                  {/* Handle */}
                  <View style={styles.handle} />

                  {/* Header */}
                  <View style={styles.header}>
                    <Text style={[styles.gameBadge, { backgroundColor: color + '33', color }]}>
                      {title}
                    </Text>
                    <Text style={styles.title}>
                      {view === 'menu'  ? `Play ${title}` :
                       view === 'join'  ? 'Join Match' :
                                         'Your Name'}
                    </Text>
                  </View>

                  {view === 'menu' && renderMenu()}
                  {view === 'join' && renderJoin()}
                  {view === 'name' && renderName()}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlayDark,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.navyLight,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  sheetContent: {
    padding: 24,
    paddingBottom: 36,
    gap: 16,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.whiteAlpha30,
    marginBottom: 4,
  },
  header: {
    gap: 6,
  },
  gameBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '800',
  },
  sub: {
    color: COLORS.whiteAlpha60,
    fontSize: 14,
  },
  btnGroup: {
    gap: 12,
  },
  optionBtn: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 18,
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  optionIcon: {
    fontSize: 24,
    marginBottom: 2,
  },
  optionTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  optionSub: {
    color: COLORS.whiteAlpha60,
    fontSize: 12,
  },
  rulesLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  rulesLinkText: {
    color: COLORS.whiteAlpha60,
    fontSize: 13,
  },
  input: {
    backgroundColor: COLORS.navyCard,
    borderRadius: 10,
    padding: 14,
    color: COLORS.white,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.whiteAlpha30,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
});
