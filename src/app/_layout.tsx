import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black';
import { CourierPrime_400Regular, CourierPrime_700Bold } from '@expo-google-fonts/courier-prime';
import {
  DMSerifDisplay_400Regular,
  DMSerifDisplay_400Regular_Italic,
} from '@expo-google-fonts/dm-serif-display';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/lib/auth';
import { registerServiceWorker } from '@/lib/serviceWorker';
import { colors } from '@/theme/tokens';

registerServiceWorker();

function RootStack() {
  const { session, loading } = useAuth();

  // Wait for the stored session so you don't see the sign-in screen flash.
  if (loading) return null;

  const signedIn = !!session;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ajout" />
        <Stack.Screen name="livre/[id]" />
        <Stack.Screen name="progression/[id]" />
        <Stack.Screen name="termine/[id]" />
        <Stack.Screen name="avis/[id]" />
        <Stack.Screen name="mot-de-passe" />
        <Stack.Screen name="import" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="connexion" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    DMSerifDisplay_400Regular,
    DMSerifDisplay_400Regular_Italic,
    ArchivoBlack_400Regular,
    CourierPrime_400Regular,
    CourierPrime_700Bold,
  });

  // Wait for the brand fonts so the first frame already has the Corne look.
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
