import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { eventos } from '../data/eventos';

export default function Home() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Feira de Livros</Text>
      <Text style={styles.subtitle}>Confira a programação dos eventos</Text>

      <FlatList
        data={eventos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          // Navegação passando um objeto no href (pathname + params)
          <Link
            href={{
              pathname: '/detalhes',
              params: { id: item.id, titulo: item.titulo },
            }}
            asChild
          >
            <Pressable style={styles.card}>
              <Text style={styles.nome}>{item.titulo}</Text>
              <Text style={styles.info}>📅 {item.dia} às {item.horario}</Text>
              <Text style={styles.info}>📍 {item.local}</Text>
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
  title: { fontSize: 26, fontWeight: 'bold', textAlign: 'center' },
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
  nome: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  info: { fontSize: 14, color: '#555', marginBottom: 2 },
  verMais: { marginTop: 8, color: '#007AFF', fontSize: 14 },
});
