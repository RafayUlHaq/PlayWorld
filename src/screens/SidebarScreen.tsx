import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  Dimensions, ScrollView, Linking, Alert,
  TouchableWithoutFeedback,
} from 'react-native';
import { COLORS, DRAWER_LINKS } from '../constants';
import { Feather } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(width * 0.78, 300);

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function Sidebar({ visible, onClose }: Props) {
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const opacity    = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0, useNativeDriver: true,
          tension: 65, friction: 11,
        }),
        Animated.timing(opacity, {
          toValue: 1, duration: 200, useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -DRAWER_WIDTH, duration: 220, useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0, duration: 200, useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const openLink = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Cannot open link', 'No browser available to open this link.');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to open the link. Please try again.');
    }
    onClose();
  };

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
      {/* Overlay */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, { opacity }]} />
      </TouchableWithoutFeedback>

      {/* Drawer */}
      <Animated.View style={[styles.drawer, { transform: [{ translateX }] }]}>
        {/* Header */}
        <View style={styles.drawerHeader}>
          <View style={styles.drawerLogo}>
            <Text style={styles.drawerLogoSuits}>♠♥♦♣</Text>
            <Text style={styles.drawerLogoText}>PlayWorld</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Feather name="x" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionLabel}>RESOURCES</Text>

        <ScrollView showsVerticalScrollIndicator={false}>
          {DRAWER_LINKS.map((link, i) => (
            <TouchableOpacity
              key={i}
              style={styles.linkRow}
              onPress={() => openLink(link.url)}
              activeOpacity={0.7}
            >
              <View style={styles.linkIcon}>
                <Feather name={link.icon as any} size={18} color={COLORS.teal} />
              </View>
              <Text style={styles.linkLabel}>{link.label}</Text>
              <Feather name="external-link" size={14} color={COLORS.whiteAlpha30} />
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.drawerFooter}>
          <Text style={styles.footerText}>PlayWorld © 2026</Text>
          <Text style={styles.footerSub}>502 & Rang Multiplayer</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.overlayDark,
  },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: COLORS.navy,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 20,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 52,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.whiteAlpha30,
  },
  drawerLogo: {
    gap: 2,
  },
  drawerLogoSuits: {
    color: COLORS.gold,
    fontSize: 14,
    letterSpacing: 3,
  },
  drawerLogoText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.navyLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionLabel: {
    color: COLORS.whiteAlpha30,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.whiteAlpha30,
  },
  linkIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(0,188,212,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkLabel: {
    color: COLORS.white,
    fontSize: 14,
    flex: 1,
    fontWeight: '500',
  },
  drawerFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.whiteAlpha30,
  },
  footerText: {
    color: COLORS.whiteAlpha30,
    fontSize: 11,
  },
  footerSub: {
    color: COLORS.whiteAlpha30,
    fontSize: 10,
    marginTop: 2,
  },
});
