import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { motos, vendedores } from '../../data/motos';

export default function Vendedores() {
  // Parâmetros enviados pela tela de motos
  const { motoId, moto } = useLocalSearchParams<{ motoId: string; moto: string }>();

  const motoSelecionada = motos.find((m) => m.id === motoId);
  const lista = vendedores.filter((v) => motoSelecionada?.vendedorIds.includes(v.id));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{moto}</Text>
      <Text style={styles.subtitle}>Escolha um vendedor para conversar</Text>

      <FlatList
        data={lista}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Link
            href={{
              pathname: '/mensagens',
              params: { vendedorId: item.id, vendedor: item.nome, motoId, moto },
            }}
            asChild
          >
            <Pressable style={styles.card}>
              <Text style={styles.avatar}>🧑‍💼</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.nome}>{item.nome}</Text>
                <Text style={styles.info}>{item.loja}</Text>
                <Text style={styles.info}>📞 {item.telefone}</Text>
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
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16,
    borderRadius: 10, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.1,
    shadowRadius: 5, elevation: 3,
  },
  avatar: { fontSize: 34, marginRight: 14 },
  nome: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  info: { fontSize: 14, color: '#666', marginTop: 2 },
  seta: { fontSize: 28, color: '#E65100' },
});
