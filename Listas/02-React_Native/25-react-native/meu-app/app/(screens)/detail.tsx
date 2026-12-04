import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Category, useData } from '../../src/DataContext';
import { config } from '../../src/config';

export default function DetailScreen() {
  const { category: rawCategory, id } = useLocalSearchParams<{ category?: string; id?: string }>();
  const category = (rawCategory || 'agricultura') as Category;
  const theme = config[category];
  const { records, remove } = useData();
  const item = records[category].find(r => r.id === id);
  const router = useRouter();
  if (!item) return <View style={styles.notFound}><Text style={styles.notFoundText}>Registro não encontrado.</Text></View>;
  const confirmDelete = () => Alert.alert('Excluir registro', 'Tem certeza de que deseja excluir este cadastro?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => { remove(category, item.id); router.back(); } },
  ]);
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `Detalhes • ${theme.singular}` }} />
      <View style={[styles.banner, { backgroundColor: theme.color }]}>
        <View style={styles.bannerIcon}><Ionicons name={theme.icon} size={27} color="#fff" /></View>
        <Text style={styles.eyebrow}>DETALHES DO CADASTRO</Text>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.subtitle}>{item.subtitle}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Informações</Text>
        {Object.entries(item.fields).map(([key, value]) => (
          <View key={key} style={styles.row}><Text style={styles.key}>{key}</Text><Text style={styles.value}>{value || '—'}</Text></View>
        ))}
      </View>
      <TouchableOpacity style={[styles.edit, { backgroundColor: theme.color }]} onPress={() => router.push({ pathname: '/(screens)/form', params: { category, id: item.id } })}>
        <Ionicons name="create-outline" size={19} color="#fff" /><Text style={styles.actionText}>Editar cadastro</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.delete} onPress={confirmDelete}>
        <Ionicons name="trash-outline" size={19} color="#C24141" /><Text style={styles.deleteText}>Excluir cadastro</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F5F7FA' }, content: { padding: 18, paddingBottom: 35 },
  banner: { borderRadius: 18, padding: 20, marginBottom: 16 }, bannerIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: '#FFFFFF30', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  eyebrow: { color: '#FFFFFFB8', fontSize: 10, fontWeight: '800', letterSpacing: 1.3 }, title: { color: '#fff', fontSize: 23, fontWeight: '800', marginTop: 6 }, subtitle: { color: '#FFFFFFD9', fontSize: 13, marginTop: 5 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#E9EDF2', marginBottom: 16 }, cardTitle: { color: '#172033', fontSize: 16, fontWeight: '800', marginBottom: 8 },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F2F5' }, key: { color: '#8992A0', fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }, value: { color: '#263244', fontSize: 14, fontWeight: '600', marginTop: 4 },
  edit: { borderRadius: 12, padding: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, actionText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  delete: { borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 9, backgroundColor: '#FDECEC' }, deleteText: { color: '#C24141', fontWeight: '800', fontSize: 14 },
  notFound: { flex: 1, justifyContent: 'center', alignItems: 'center' }, notFoundText: { color: '#555', fontSize: 16 },
});
