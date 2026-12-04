import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, Link } from 'expo-router';
import { eventos } from '../data/eventos';

export default function Detalhes() {
  // Parâmetros enviados pela tela inicial
  const { id, titulo } = useLocalSearchParams<{ id: string; titulo: string }>();
  const evento = eventos.find((e) => e.id === id);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Detalhes do Evento</Text>

      <View style={styles.card}>
        <Text style={styles.text}>ID do Evento: {id}</Text>
        <Text style={styles.text}>Título: {titulo}</Text>

        {evento ? (
          <>
            <Text style={styles.text}>Local: {evento.local}</Text>
            <Text style={styles.text}>Dia: {evento.dia}</Text>
            <Text style={styles.text}>Horário: {evento.horario}</Text>
            <Text style={styles.text}>Valor: {evento.valor}</Text>
            <Text style={styles.text}>Sobre: {evento.descricao}</Text>
          </>
        ) : (
          <Text style={styles.text}>Evento não encontrado.</Text>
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
