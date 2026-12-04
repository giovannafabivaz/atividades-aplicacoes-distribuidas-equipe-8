import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { profissionais } from '../../data/clinica';

export default function Profissionais() {
  // Parâmetros enviados pela tela de especialidades
  const { especialidadeId, especialidade } = useLocalSearchParams<{
    especialidadeId: string;
    especialidade: string;
  }>();

  const lista = profissionais.filter((p) => p.especialidadeId === especialidadeId);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{especialidade}</Text>
      <Text style={styles.subtitle}>Escolha um profissional</Text>

      <FlatList
        data={lista}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.vazio}>Nenhum profissional disponível.</Text>}
        renderItem={({ item }) => (
          <Link
            href={{
              pathname: '/agenda',
              params: { profissionalId: item.id, nome: item.nome, especialidade },
            }}
            asChild
          >
            <Pressable style={styles.card}>
              <Text style={styles.avatar}>👨‍⚕️</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.nome}>{item.nome}</Text>
                <Text style={styles.info}>{item.crm}</Text>
                <Text style={styles.info}>{item.horarios.length} horários disponíveis</Text>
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
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginTop: 16 },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center' },
  list: { padding: 16 },
  vazio: { textAlign: 'center', color: '#888', marginTop: 20 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16,
    borderRadius: 10, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.1,
    shadowRadius: 5, elevation: 3,
  },
  avatar: { fontSize: 34, marginRight: 14 },
  nome: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  info: { fontSize: 14, color: '#666', marginTop: 2 },
  seta: { fontSize: 28, color: '#00897B' },
});
