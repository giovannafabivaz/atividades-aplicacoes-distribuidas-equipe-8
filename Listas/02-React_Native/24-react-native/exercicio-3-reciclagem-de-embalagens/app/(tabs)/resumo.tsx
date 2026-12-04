import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { config } from '../../data/config';
import { useCrud } from '../../context/CrudContext';

export default function Resumo() {
  const { itens, restaurarExemplos, limparTudo, aviso } = useCrud();
  const [confirmando, setConfirmando] = useState(false);

  const campoGrupo = config.campos.find((c) => c.chave === config.campoResumo);
  const contagem: Record<string, number> = {};
  itens.forEach((i) => {
    const chave = i[config.campoResumo] || 'Não informado';
    contagem[chave] = (contagem[chave] ?? 0) + 1;
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {aviso !== '' && <Text style={styles.aviso}>✅ {aviso}</Text>}

      <View style={styles.card}>
        <Text style={styles.emoji}>{config.emoji}</Text>
        <Text style={styles.total}>{itens.length}</Text>
        <Text style={styles.legenda}>
          {itens.length === 1 ? config.itemSingular : config.itemPlural} cadastrad{config.feminino ? 'a' : 'o'}
          {itens.length === 1 ? '' : 's'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.secao}>Por {campoGrupo?.rotulo.toLowerCase()}</Text>
        {Object.keys(contagem).length === 0 && <Text style={styles.legenda}>Sem registros.</Text>}
        {Object.entries(contagem).map(([nome, qtd]) => (
          <View key={nome} style={styles.linha}>
            <Text style={styles.linhaNome}>{nome}</Text>
            <Text style={[styles.linhaQtd, { color: config.cor }]}>{qtd}</Text>
          </View>
        ))}
      </View>

      <Pressable style={[styles.botao, { backgroundColor: config.cor }]} onPress={restaurarExemplos}>
        <Text style={styles.botaoTexto}>Restaurar dados de exemplo</Text>
      </Pressable>

      {confirmando ? (
        <View style={styles.confirma}>
          <Text style={styles.confirmaTexto}>Apagar todos os registros?</Text>
          <Pressable
            style={[styles.botaoPequeno, { backgroundColor: '#D32F2F' }]}
            onPress={() => {
              limparTudo();
              setConfirmando(false);
            }}
          >
            <Text style={styles.botaoTexto}>Sim</Text>
          </Pressable>
          <Pressable
            style={[styles.botaoPequeno, { backgroundColor: '#757575' }]}
            onPress={() => setConfirmando(false)}
          >
            <Text style={styles.botaoTexto}>Não</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable style={[styles.botao, { backgroundColor: '#D32F2F' }]} onPress={() => setConfirmando(true)}>
          <Text style={styles.botaoTexto}>Apagar todos os registros</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#efefef', flexGrow: 1 },
  aviso: { backgroundColor: '#E8F5E9', color: '#1B5E20', padding: 10, textAlign: 'center', fontWeight: '600', marginBottom: 12, borderRadius: 6 },
  card: {
    backgroundColor: '#fff', padding: 18, borderRadius: 10, marginBottom: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 3,
  },
  emoji: { fontSize: 40 },
  total: { fontSize: 44, fontWeight: 'bold', color: '#333' },
  legenda: { fontSize: 15, color: '#666' },
  secao: { fontSize: 17, fontWeight: 'bold', marginBottom: 8, alignSelf: 'flex-start' },
  linha: {
    flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: '#eee',
  },
  linhaNome: { fontSize: 15, color: '#333' },
  linhaQtd: { fontSize: 15, fontWeight: 'bold' },
  botao: { padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  botaoTexto: { color: '#fff', fontSize: 16, fontWeight: '600' },
  confirma: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  confirmaTexto: { flex: 1, color: '#D32F2F', fontWeight: '600' },
  botaoPequeno: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 6 },
});
