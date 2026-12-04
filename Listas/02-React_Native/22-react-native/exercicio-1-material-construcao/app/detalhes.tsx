import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, Link } from 'expo-router';
import { produtos } from '../data/produtos';

export default function Detalhes() {
  // Parâmetros enviados pela tela inicial
  const { id, nome } = useLocalSearchParams<{ id: string; nome: string }>();
  const produto = produtos.find((p) => p.id === id);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Detalhes do Produto</Text>

      <View style={styles.card}>
        <Text style={styles.text}>ID do Produto: {id}</Text>
        <Text style={styles.text}>Nome: {nome}</Text>

        {produto ? (
          <>
            <Text style={styles.text}>Categoria: {produto.categoria}</Text>
            <Text style={styles.text}>Marca: {produto.marca}</Text>
            <Text style={styles.text}>Unidade de venda: {produto.unidade}</Text>
            <Text style={styles.text}>Preço: {produto.preco}</Text>
            <Text style={styles.text}>Estoque: {produto.estoque} un.</Text>
            <Text style={styles.text}>Descrição: {produto.descricao}</Text>
          </>
        ) : (
          <Text style={styles.text}>Produto não encontrado.</Text>
        )}
      </View>

      <Link href="/" style={styles.backLink}>
        <Text style={styles.backText}>Voltar para Início</Text>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    paddingVertical: 40,
  },
  title: { fontSize: 24, marginBottom: 20, fontWeight: 'bold' },
  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
    marginBottom: 20,
    width: '85%',
  },
  text: { fontSize: 18, marginBottom: 10, color: '#333' },
  backLink: { marginTop: 10 },
  backText: { color: '#007AFF', fontSize: 16 },
});
