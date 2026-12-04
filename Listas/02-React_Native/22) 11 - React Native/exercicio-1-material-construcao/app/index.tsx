import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { produtos } from '../data/produtos';

export default function Home() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Loja de Material de Construção</Text>
      <Text style={styles.subtitle}>Consulte preços e informações dos produtos</Text>

      <FlatList
        data={produtos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          // Navegação passando um objeto no href (pathname + params)
          <Link
            href={{
              pathname: '/detalhes',
              params: { id: item.id, nome: item.nome },
            }}
            asChild
          >
            <Pressable style={styles.card}>
              <Text style={styles.categoria}>{item.categoria}</Text>
              <Text style={styles.nome}>{item.nome}</Text>
              <Text style={styles.preco}>{item.preco}</Text>
              <Text style={styles.verMais}>Ver detalhes →</Text>
            </Pressable>
          </Link>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', paddingTop: 50 },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 10 },
  list: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  categoria: { fontSize: 12, color: '#007AFF', fontWeight: '600', marginBottom: 4 },
  nome: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  preco: { fontSize: 20, color: '#1a8f3c', fontWeight: 'bold', marginTop: 6 },
  verMais: { marginTop: 8, color: '#007AFF', fontSize: 14 },
});
