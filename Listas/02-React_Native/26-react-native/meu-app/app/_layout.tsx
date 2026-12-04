import React from 'react';
import { Drawer } from 'expo-router/drawer';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DataProvider } from '../src/DataContext';

function DrawerNavigation() {
  return (
    <Drawer screenOptions={{
      headerStyle: { backgroundColor: '#007AFF' },
      headerTintColor: '#fff',
      headerTitleAlign: 'center',
      drawerActiveTintColor: '#007AFF',
      drawerLabelStyle: { fontWeight: '600' },
    }}>
      <Drawer.Screen name="index" options={{ title: 'Início', drawerIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} /> }} />
      <Drawer.Screen name="screens/agricultura" options={{ title: 'Produtos agrícolas', drawerIcon: ({ color, size }) => <Ionicons name="leaf-outline" color={color} size={size} /> }} />
      <Drawer.Screen name="screens/entregas" options={{ title: 'Entregas e-commerce', drawerIcon: ({ color, size }) => <Ionicons name="cube-outline" color={color} size={size} /> }} />
      <Drawer.Screen name="screens/trocas" options={{ title: 'Troca de usados', drawerIcon: ({ color, size }) => <Ionicons name="repeat-outline" color={color} size={size} /> }} />
      <Drawer.Screen name="screens/form" options={{ title: 'Formulário', drawerItemStyle: { display: 'none' }, headerStyle: { backgroundColor: '#243B53' } }} />
      <Drawer.Screen name="screens/detalhe" options={{ title: 'Detalhes', drawerItemStyle: { display: 'none' }, headerStyle: { backgroundColor: '#243B53' } }} />
    </Drawer>
  );
}
export default function RootLayout() {
  return <DataProvider><DrawerNavigation /></DataProvider>;
}
