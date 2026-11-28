import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  SafeAreaView, Dimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { COLORS } from '../constants';
import GameSelectionModal from '../components/ui/GameSelectionModal';
import Sidebar from './SidebarScreen';

const { width, height } = Dimensions.get('window');

type Nav = NativeStackNavigationProp<RootStackParamList, 'MainMenu'>;

export default function MainMenuScreen() {
  const nav = useNavigation<Nav>();
  const [modalGame, setModalGame] = useState<'502' | 'rang' | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <View style={styles.root}>
      {/* Background — layered views simulate a gradient (no extra package needed) */}
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: COLORS.navy }]} />
      <View style={[StyleSheet.absoluteFillObject, styles.gradientMid]} />
      <View style={[StyleSheet.absoluteFillObject, styles.gradientBottom]} />

      {/* Decorative card pattern */}
      <View style={styles.bgPattern} pointerEvents="none">
        {['♠','♥','♦','♣'].map((s, i) => (
          <Text key={i} style={[styles.bgSuit, { opacity: 0.04 + i * 0.01 }]}>{s}</Text>
        ))}
      </View>

      <SafeAreaView style={styles.safe}>
        {/* Hamburger */}
        <TouchableOpacity
          style={styles.hamburger}
          onPress={() => setSidebarOpen(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <View style={styles.bar} />
          <View style={[styles.bar, { width: 20 }]} />
          <View style={styles.bar} />
        </TouchableOpacity>

        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={styles.logoSuits}>
            {['♠','♥'].map((s, i) => (
              <Text key={i} style={[styles.logoSuit, { color: i === 1 ? COLORS.red : COLORS.white }]}>{s}</Text>
            ))}
          </View>
          <Text style={styles.logoText}>PlayWorld</Text>
          <View style={styles.logoSuits}>
            {['♦','♣'].map((s, i) => (
              <Text key={i} style={[styles.logoSuit, { color: i === 0 ? COLORS.red : COLORS.white }]}>{s}</Text>
            ))}
          </View>
        </View>

        <Text style={styles.tagline}>Multiplayer Card Games</Text>

        {/* CTA Buttons */}
        <View style={styles.ctaArea}>
          <TouchableOpacity
            style={[styles.ctaBtn, styles.cta502]}
            onPress={() => setModalGame('502')}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaBtnSuits}>♠ ♣</Text>
            <Text style={styles.ctaBtnTitle}>PLAY 502</Text>
            <Text style={styles.ctaBtnSub}>2–6 Players</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ctaBtn, styles.ctaRang]}
            onPress={() => setModalGame('rang')}
            activeOpacity={0.85}
          >
            <Text style={[styles.ctaBtnSuits, { color: COLORS.red }]}>♥ ♦</Text>
            <Text style={styles.ctaBtnTitle}>PLAY RANG</Text>
            <Text style={styles.ctaBtnSub}>4 Players • 2 Teams</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.historyBtn}
            onPress={() => nav.navigate('History')}
            activeOpacity={0.85}
          >
            <Text style={styles.historyBtnText}>🏆 GAME HISTORY</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>v1.0.0</Text>
      </SafeAreaView>

      {/* Sidebar */}
      <Sidebar visible={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Game selection modals */}
      <GameSelectionModal
        visible={modalGame === '502'}
        gameType="502"
        onClose={() => setModalGame(null)}
      />
      <GameSelectionModal
        visible={modalGame === 'rang'}
        gameType="rang"
        onClose={() => setModalGame(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.navy,
  },
  safe: {
    flex: 1,
    alignItems: 'center',
  },
  bgPattern: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    alignContent: 'space-around',
  },
  bgSuit: {
    fontSize: 80,
    color: COLORS.white,
  },
  hamburger: {
    position: 'absolute',
    top: 16,
    left: 20,
    gap: 5,
    padding: 6,
    zIndex: 10,
  },
  bar: {
    width: 24,
    height: 2.5,
    backgroundColor: COLORS.white,
    borderRadius: 2,
  },
  logoArea: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: height * 0.12,
    marginBottom: 8,
    gap: 10,
  },
  logoSuits: {
    gap: 4,
    alignItems: 'center',
  },
  logoSuit: {
    fontSize: 22,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  logoText: {
    fontSize: 42,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 8,
  },
  tagline: {
    color: COLORS.whiteAlpha60,
    fontSize: 14,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: height * 0.1,
  },
  ctaArea: {
    width: '100%',
    paddingHorizontal: 24,
    gap: 16,
  },
  ctaBtn: {
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  cta502: {
    backgroundColor: COLORS.navyLight,
    borderWidth: 1.5,
    borderColor: COLORS.teal,
  },
  ctaRang: {
    backgroundColor: COLORS.navyLight,
    borderWidth: 1.5,
    borderColor: COLORS.red,
  },
  historyBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gold,
    padding: 14,
    alignItems: 'center',
    backgroundColor: 'rgba(255,215,0,0.08)',
  },
  historyBtnText: { color: COLORS.gold, fontSize: 13, fontWeight: '800', letterSpacing: 1.5 },
  ctaBtnSuits: {
    fontSize: 20,
    color: COLORS.white,
    marginBottom: 4,
  },
  ctaBtnTitle: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 3,
  },
  ctaBtnSub: {
    color: COLORS.whiteAlpha60,
    fontSize: 12,
    marginTop: 4,
    letterSpacing: 1,
  },
  version: {
    color: COLORS.whiteAlpha30,
    fontSize: 11,
    position: 'absolute',
    bottom: 16,
  },
  gradientMid: {
    top: '30%',
    backgroundColor: COLORS.feltDark,
    opacity: 0.6,
  },
  gradientBottom: {
    top: '65%',
    backgroundColor: COLORS.felt,
    opacity: 0.45,
  },
});
