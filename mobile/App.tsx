import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import TabNavigator from './src/navigation/TabNavigator';
import LoginScreen from './src/screens/LoginScreen';
import { useAuthStore } from './src/store/authStore';

export default function App() {
  const { isLoggedIn, restoreSession } = useAuthStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    restoreSession().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: '#0f0f1a', justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator color="#4fc3f7" size="large" />
    </View>;
  }

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      {isLoggedIn ? <TabNavigator /> : <LoginScreen />}
    </NavigationContainer>
  );
}
