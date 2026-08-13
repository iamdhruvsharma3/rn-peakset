import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, useColorScheme, View } from 'react-native';

import { AppDataProvider, useAppData } from '@/data/AppDataProvider';
import { PeakThemeProvider } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

function AppShell() {
  const systemScheme = useColorScheme();
  const { ready, themePreference } = useAppData();
  const scheme = themePreference === 'system'
    ? systemScheme === 'light' ? 'light' : 'dark'
    : themePreference;

  if (!ready) {
    return (
      <View style={styles.loading} accessibilityLabel="Loading PeakSet">
        <View style={styles.loadingMark} />
        <ActivityIndicator color="#B7F34A" size="small" />
      </View>
    );
  }

  return (
    <PeakThemeProvider scheme={scheme}>
      <NavigationThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="log" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="exercise/new" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="workout/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="workout-coach" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="insights" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="recommendations" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="measurements" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="exercise/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        </Stack>
      </NavigationThemeProvider>
    </PeakThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;
  return <AppDataProvider><AppShell /></AppDataProvider>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: '#070B0F', alignItems: 'center', justifyContent: 'center', gap: 24 },
  loadingMark: { width: 54, height: 54, borderRadius: 18, borderWidth: 8, borderColor: '#B7F34A', transform: [{ rotate: '45deg' }] },
});
