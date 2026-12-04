import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Category } from './DataContext';
import { useData } from './DataContext';
import { config } from './config';

export default function CatalogScreen({ category }: { category: Category }) {
  const router = useRouter();
  const { records } = useData();
  const theme = config[category];
  const items = records[category];
  return (
    <View style={styles.page}>
      <View style={[styles.hero, { backgroundColor: theme.color }]}>
        <View style={styles.heroIcon}><Ionicons name={theme.icon} size={25} color="#fff" /></View>
        <Text style={styles.eyebrow}>GERENCIAMENTO</Text>
        <Text style={styles.heading}>{theme.label}</Text>
        <Text style={styles.description}>{theme.description}</Text>
        <View style={styles.counter}><Text style={styles.counterText}>{items.length} {items.length === 1 ? 'registro' : 'registros'} cadastrados</Text></View>
      </View>
      <View style={styles.sectionHeader}>
        <View><Text style={styles.sectionTitle}>Seus registros</Text><Text style={styles.sectionSub}>Consulte e gerencie os dados</Text></View>
        <TouchableOpacity onPress={() => router.push({ pathname: '/(screens)/form', params: { category } })} style={[styles.addButton, { backgroundColor: theme.color }]}>
          <Ionicons name="add" size={20} color="#fff" /><Text style={styles.addText}>Novo</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<View style={styles.empty}><Ionicons name="file-tray-outline" size={38} color="#9CA3AF" /><Text style={styles.emptyTitle}>Nenhum registro ainda</Text><Text style={styles.emptyText}>Toque em “Novo” para adicionar o primeiro.</Text></View>}
        renderItem={({ item }) => (
          <TouchableOpacity activeOpacity={0.8} onPress={() => router.push({ pathname: '/(screens)/detail', params: { category, id: item.id } })} style={styles.item}>
            <View style={[styles.itemIcon, { backgroundColor: theme.color + '18' }]}><Ionicons name={theme.icon} size={22} color={theme.color} /></View>
            <View style={styles.itemBody}><Text style={styles.itemTitle}>{item.title}</Text><Text style={styles.itemSub}>{item.subtitle}</Text></View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F5F7FA' },
  hero: { paddingHorizontal: 22, paddingTop: 54, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  heroIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: '#FFFFFF30', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  eyebrow: { color: '#FFFFFFB8', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  heading: { color: '#fff', fontSize: 29, fontWeight: '800', marginTop: 5 },
  description: { color: '#FFFFFFDD', fontSize: 14, marginTop: 5 },
  counter: { alignSelf: 'flex-start', marginTop: 17, backgroundColor: '#FFFFFF25', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  counterText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  sectionHeader: { paddingHorizontal: 20, paddingTop: 25, paddingBottom: 13, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: '#172033', fontSize: 19, fontWeight: '800' },
  sectionSub: { color: '#7B8494', fontSize: 12, marginTop: 3 },
  addButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12, gap: 4 },
  addText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  list: { paddingHorizontal: 18, paddingBottom: 30, gap: 10 },
  item: { backgroundColor: '#fff', padding: 15, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#E9EDF2' },
  itemIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  itemBody: { flex: 1 },
  itemTitle: { color: '#172033', fontSize: 15, fontWeight: '700' },
  itemSub: { color: '#7B8494', fontSize: 12, marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 55, paddingHorizontal: 20 },
  emptyTitle: { color: '#374151', fontSize: 16, fontWeight: '700', marginTop: 12 },
  emptyText: { color: '#8A93A2', fontSize: 13, marginTop: 5, textAlign: 'center' },
});
