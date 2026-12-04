import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { config } from '../../data/config';

export default function LayoutAbas() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: config.cor,
        headerStyle: { backgroundColor: config.cor },
        headerTintColor: '#fff',
        headerTitleAlign: 'center',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Lista',
          headerTitle: `${config.emoji} ${config.nomeApp}`,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="list-outline" size={size * 0.75} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cadastro"
        options={{
          title: 'Cadastro',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="add-circle-outline" size={size * 0.75} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="resumo"
        options={{
          title: 'Resumo',
          headerTitle: 'Resumo',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="stats-chart-outline" size={size * 0.75} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
