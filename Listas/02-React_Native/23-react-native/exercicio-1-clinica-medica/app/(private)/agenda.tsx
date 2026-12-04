import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { profissionais } from '../../data/clinica';
import { useApp } from '../../context/AppContext';

export default function Agenda() {
  // Parâmetros enviados pela tela de profissionais
  const { profissionalId, nome, especialidade } = useLocalSearchParams<{
    profissionalId: string;
    nome: string;
    especialidade: string;
  }>();

  const { agendar, horarioOcupado } = useApp();
  const profissional = profissionais.find((p) => p.id === profissionalId);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState('');

  function confirmar() {
    if (!selecionado || !profissionalId) return;
    agendar(profissionalId, selecionado);
    setConfirmacao(`Consulta agendada com ${nome} em ${selecionado}.`);
    setSelecionado(null);
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.nome}>{nome}</Text>
        <Text style={styles.info}>{especialidade}</Text>
        <Text style={styles.info}>{profissional?.crm}</Text>
      </View>

      <Text style={styles.secao}>Horários disponíveis</Text>
      <View style={styles.horarios}>
        {profissional?.horarios.map((h) => {
          const ocupado = horarioOcupado(profissionalId, h);
          const ativo = selecionado === h;
          return (
            <Pressable
              key={h}
              disabled={ocupado}
              onPress={() => {
                setSelecionado(h);
                setConfirmacao('');
              }}
              style={[styles.chip, ativo && styles.chipAtivo, ocupado && styles.chipOcupado]}
            >
              <Text style={[styles.chipTexto, ativo && { color: '#fff' }, ocupado && { color: '#999' }]}>
                {h}
                {ocupado ? ' (ocupado)' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={[styles.botao, !selecionado && styles.botaoDesabilitado]}
        disabled={!selecionado}
        onPress={confirmar}
      >
        <Text style={styles.botaoTexto}>Agendar consulta</Text>
      </Pressable>

      {confirmacao !== '' && <Text style={styles.confirmacao}>✅ {confirmacao}</Text>}

      <Link href="/" style={styles.voltar}>
        <Text style={styles.voltarTexto}>Voltar para o início</Text>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#f5f5f5', flexGrow: 1 },
  card: {
    backgroundColor: '#fff', padding: 18, borderRadius: 10, marginBottom: 18,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 3,
  },
  nome: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  info: { fontSize: 15, color: '#666', marginTop: 3 },
  secao: { fontSize: 18, fontWeight: '600', marginBottom: 10 },
  horarios: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  chip: {
    paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1,
    borderColor: '#00897B', backgroundColor: '#fff',
  },
  chipAtivo: { backgroundColor: '#00897B' },
  chipOcupado: { borderColor: '#ccc', backgroundColor: '#eee' },
  chipTexto: { color: '#00897B', fontWeight: '600' },
  botao: { backgroundColor: '#00897B', padding: 14, borderRadius: 8, alignItems: 'center' },
  botaoDesabilitado: { backgroundColor: '#9bc9c4' },
  botaoTexto: { color: '#fff', fontSize: 16, fontWeight: '600' },
  confirmacao: { marginTop: 16, fontSize: 16, color: '#1a8f3c', textAlign: 'center' },
  voltar: { marginTop: 20, alignSelf: 'center' },
  voltarTexto: { color: '#00897B', fontSize: 16 },
});
