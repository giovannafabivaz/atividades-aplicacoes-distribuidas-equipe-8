/*
 * app/(private)/index.tsx  ->  rota raiz "/" (o nome do grupo é ignorado na URL)
 * Exibe os cards das motos.
 */
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { motos } from '../../data/motos';
import { useApp } from '../../context/AppContext';

export default function ListaMotos() {
  const { usuario } = useApp();

  return (
    <View style={styles.container}>
      <Text style={styles.ola}>Olá, {usuario?.nome}!</Text>
      <Text style={styles.title}>Motos disponíveis</Text>

      <FlatList
        data={motos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Link
            href={{ pathname: '/vendedores', params: { motoId: item.id, moto: item.modelo } }}
            asChild
          >
            <Pressable style={styles.card}>
              <Text style={styles.emoji}>{item.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.nome}>{item.modelo}</Text>
                <Text style={styles.info}>
                  {item.ano} • {item.km} • {item.cilindradas}
                </Text>
                <Text style={styles.info}>Cor: {item.cor}</Text>
                <Text style={styles.preco}>{item.preco}</Text>
              </View>
              <Text style={styles.seta}>›</Text>
            </Pressable>
          </Link>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  ola: { fontSize: 16, color: '#555', textAlign: 'center', marginTop: 16 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginTop: 4 },
  list: { padding: 16 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16,
    borderRadius: 10, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.1,
    shadowRadius: 5, elevation: 3,
  },
  emoji: { fontSize: 34, marginRight: 14 },
  nome: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  info: { fontSize: 14, color: '#666', marginTop: 2 },
  preco: { fontSize: 18, fontWeight: 'bold', color: '#1a8f3c', marginTop: 6 },
  seta: { fontSize: 28, color: '#E65100' },
});
