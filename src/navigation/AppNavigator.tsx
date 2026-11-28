import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';

import MainMenuScreen  from '../screens/MainMenuScreen';
import LobbyScreen     from '../screens/LobbyScreen';
import Game502Screen   from '../screens/Game502Screen';
import GameRangScreen  from '../screens/GameRangScreen';
import Rules502Screen  from '../screens/Rules502Screen';
import RulesRangScreen from '../screens/RulesRangScreen';
import HistoryScreen   from '../screens/HistoryScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="MainMenu"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="MainMenu"   component={MainMenuScreen} />
        <Stack.Screen name="Lobby"      component={LobbyScreen} />
        <Stack.Screen name="Game502"    component={Game502Screen} />
        <Stack.Screen name="GameRang"   component={GameRangScreen} />
        <Stack.Screen name="Rules502"   component={Rules502Screen} />
        <Stack.Screen name="RulesRang"  component={RulesRangScreen} />
        <Stack.Screen name="History"    component={HistoryScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
