/*
 * app/(private)/index.tsx  ->  rota raiz "/" (o nome do grupo é ignorado na URL)
 * Exibe os cards das especialidades médicas.
 */
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { especialidades } from '../../data/clinica';
import { useApp } from '../../context/AppContext';

export default function Especialidades() {
  const { usuario } = useApp();

  return (
    <View style={styles.container}>
      <Text style={styles.ola}>Olá, {usuario?.nome}!</Text>
      <Text style={styles.title}>Escolha uma especialidade</Text>

      <FlatList
        data={especialidades}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Link
            href={{
              pathname: '/profissionais',
              params: { especialidadeId: item.id, especialidade: item.nome },
            }}
            asChild
          >
            <Pressable style={styles.card}>
              <Text style={styles.emoji}>{item.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.nome}>{item.nome}</Text>
                <Text style={styles.descricao}>{item.descricao}</Text>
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
  descricao: { fontSize: 14, color: '#666', marginTop: 2 },
  seta: { fontSize: 28, color: '#00897B' },
});
