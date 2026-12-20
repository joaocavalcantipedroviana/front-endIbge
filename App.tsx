import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import IbgeScreen from './src/screens/IbgeScreen';
import LocalizacaoScreen from './src/screens/LocalizacaoScreen';
import HistoricoScreen from './src/screens/HistoricoScreen';
import { cores } from './src/ui';

// Menu de abas na parte de baixo (React Navigation).
const Tab = createBottomTabNavigator();

// Cria o ícone de uma aba a partir do nome do ícone (Ionicons).
const icone = (nome: keyof typeof Ionicons.glyphMap) => ({ color, size }: { color: string; size: number }) => (
  <Ionicons name={nome} size={size} color={color} />
);

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Tab.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: cores.azul },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '700' },
          tabBarActiveTintColor: cores.azul,
          tabBarInactiveTintColor: cores.textoClaro,
        }}
      >
        <Tab.Screen
          name="IBGE"
          component={IbgeScreen}
          options={{ title: 'Estados e municípios', tabBarIcon: icone('map-outline') }}
        />
        <Tab.Screen
          name="Localização"
          component={LocalizacaoScreen}
          options={{ title: 'Minha localização', tabBarIcon: icone('location-outline') }}
        />
        <Tab.Screen
          name="Histórico"
          component={HistoricoScreen}
          options={{ title: 'Histórico salvo', tabBarIcon: icone('time-outline') }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
