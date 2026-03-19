import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashesesScreen';
import IntroScreen from '../screens/IntresesScreen';
import MainTabNavigator from './MainTabNavigator';
import MatchPlayScreen from '../screens/MatchesesPlayScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Intro" component={IntroScreen} />
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="MatchPlay" component={MatchPlayScreen} />
    </Stack.Navigator>
  );
}