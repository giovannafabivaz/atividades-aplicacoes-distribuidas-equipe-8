import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Category, useData } from './DataContext';
import { config } from './config';

export default function CatalogScreen({ category }: { category: Category }) {
  const router = useRouter();
  const { records } = useData();
  const theme = config[category];
  const items = records[category];
  return (
    <View style={styles.page}>
      <View style={[styles.hero, { backgroundColor: theme.color }]}>
        <View style={styles.iconBox}><Ionicons name={theme.icon} size={27} color="#fff" /></View>
        <Text style={styles.eyebrow}>GERENCIAMENTO</Text>
        <Text style={styles.heading}>{theme.title}</Text>
        <Text style={styles.description}>{theme.description}</Text>
        <View style={styles.count}><Text style={styles.countText}>{items.length} {items.length === 1 ? 'registro' : 'registros'}</Text></View>
      </View>
      <View style={styles.header}>
        <View><Text style={styles.sectionTitle}>Registros cadastrados</Text><Text style={styles.sectionSub}>Consulte e gerencie os dados</Text></View>
        <TouchableOpacity style={[styles.add, { backgroundColor: theme.color }]} onPress={() => router.push({ pathname: '/screens/form', params: { category } })}>
          <Ionicons name="add" color="#fff" size={20} /><Text style={styles.addText}>Novo</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={items} keyExtractor={item => item.id} contentContainerStyle={styles.list}
        ListEmptyComponent={<View style={styles.empty}><Ionicons name="file-tray-outline" size={40} color="#9CA3AF" /><Text style={styles.emptyTitle}>Nenhum registro cadastrado</Text><Text style={styles.emptyText}>Toque em Novo para adicionar o primeiro.</Text></View>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} activeOpacity={0.8} onPress={() => router.push({ pathname: '/screens/detalhe', params: { category, id: item.id } })}>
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
  hero: { paddingHorizontal: 22, paddingTop: 28, paddingBottom: 23, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  iconBox: { width: 48, height: 48, borderRadius: 15, backgroundColor: '#FFFFFF30', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  eyebrow: { color: '#FFFFFFB8', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  heading: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 5 },
  description: { color: '#FFFFFFDD', fontSize: 13, marginTop: 5 },
  count: { alignSelf: 'flex-start', marginTop: 15, backgroundColor: '#FFFFFF25', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18 },
  countText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  header: { paddingHorizontal: 18, paddingTop: 23, paddingBottom: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: '#172033', fontSize: 17, fontWeight: '800' }, sectionSub: { color: '#7B8494', fontSize: 12, marginTop: 3 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 11 }, addText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  list: { paddingHorizontal: 16, paddingBottom: 25, gap: 10 },
  item: { backgroundColor: '#fff', padding: 14, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderColor: '#E9EDF2' },
  itemIcon: { width: 43, height: 43, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  itemBody: { flex: 1 }, itemTitle: { color: '#172033', fontSize: 14, fontWeight: '800' }, itemSub: { color: '#7B8494', fontSize: 12, marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 48 }, emptyTitle: { color: '#374151', fontSize: 15, fontWeight: '700', marginTop: 10 }, emptyText: { color: '#8A93A2', fontSize: 12, marginTop: 5, textAlign: 'center' },
});
