import React, { useRef } from 'react';
import {
  TouchableOpacity, Text, StyleSheet, Animated,
  ActivityIndicator, StyleProp, ViewStyle,
} from 'react-native';
import { COLORS } from '../../constants';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'gold';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

const BG: Record<Variant, string> = {
  primary:   COLORS.teal,
  secondary: COLORS.navyCard,
  danger:    COLORS.error,
  ghost:     'transparent',
  gold:      COLORS.gold,
};

const TEXT_COLOR: Record<Variant, string> = {
  primary:   COLORS.white,
  secondary: COLORS.white,
  danger:    COLORS.white,
  ghost:     COLORS.whiteAlpha80,
  gold:      COLORS.navy,
};

export default function Button({
  label, onPress, variant = 'primary',
  disabled = false, loading = false, style, fullWidth = false,
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    if (disabled || loading) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.95, duration: 70, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1,    duration: 70, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale }], width: fullWidth ? '100%' : undefined }}>
      <TouchableOpacity
        onPress={handlePress}
        disabled={disabled || loading}
        activeOpacity={0.85}
        style={[
          styles.btn,
          { backgroundColor: BG[variant] },
          variant === 'ghost' && styles.ghostBorder,
          variant === 'secondary' && styles.secondaryBorder,
          disabled && styles.disabled,
          fullWidth && styles.fullWidth,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={TEXT_COLOR[variant]} size="small" />
        ) : (
          <Text style={[styles.text, { color: TEXT_COLOR[variant] }]}>{label}</Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  text: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  ghostBorder: {
    borderWidth: 1.5,
    borderColor: COLORS.whiteAlpha30,
  },
  secondaryBorder: {
    borderWidth: 1,
    borderColor: COLORS.whiteAlpha30,
  },
  disabled: {
    opacity: 0.4,
  },
  fullWidth: {
    width: '100%',
  },
});
