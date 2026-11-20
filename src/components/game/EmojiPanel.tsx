import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { COLORS, EMOJIS } from '../../constants';

interface Props {
  onSend?: (emoji: string) => void;
}

export default function EmojiPanel({ onSend }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.toggleBtn}
        onPress={() => setExpanded(e => !e)}
      >
        <Text style={styles.toggleIcon}>😊</Text>
      </TouchableOpacity>
      {expanded && (
        <View style={styles.panel}>
          {EMOJIS.map(emoji => (
            <TouchableOpacity
              key={emoji}
              style={styles.emojiBtn}
              onPress={() => {
                onSend?.(emoji);
                setExpanded(false);
              }}
            >
              <Text style={styles.emoji}>{emoji}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.navyCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleIcon: {
    fontSize: 20,
  },
  panel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: COLORS.navyCard,
    borderRadius: 12,
    padding: 6,
    marginLeft: 6,
    gap: 4,
    maxWidth: 200,
  },
  emojiBtn: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  emoji: {
    fontSize: 18,
  },
});
