import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { COLORS } from './src/constants';
import { ensureAnonymousUser } from './src/services/firebase';

export default function App() {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    setStatus('loading');
    ensureAnonymousUser().then(
      () => {
        if (active) setStatus('ready');
      },
      error => {
        console.error('Firebase anonymous sign-in failed:', error);
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : String(error));
          setStatus('error');
        }
      },
    );
    return () => { active = false; };
  }, [attempt]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {status === 'ready' ? (
        <AppNavigator />
      ) : (
        <View style={styles.container}>
          {status === 'loading' ? (
            <>
              <ActivityIndicator color={COLORS.teal} size="large" />
              <Text style={styles.message}>Connecting to PlayWorld…</Text>
            </>
          ) : (
            <>
              <Text style={styles.title}>Could not sign in anonymously</Text>
              <Text style={styles.message}>{errorMessage}</Text>
              <Text style={styles.message}>
                Check that Anonymous sign-in is enabled in Firebase Authentication.
              </Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => setAttempt(value => value + 1)}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.navy,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  title: { color: COLORS.white, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  message: { color: COLORS.whiteAlpha60, textAlign: 'center' },
  retryButton: {
    backgroundColor: COLORS.teal,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  retryText: { color: COLORS.navy, fontWeight: '700' },
});
