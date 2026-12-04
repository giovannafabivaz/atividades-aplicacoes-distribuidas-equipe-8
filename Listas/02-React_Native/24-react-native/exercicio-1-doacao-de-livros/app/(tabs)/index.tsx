/*
 * Primeira aba: READ (listagem) + acesso ao UPDATE (Editar) e DELETE (Excluir).
 */
import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, FlatList, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { config } from '../../data/config';
import { useCrud } from '../../context/CrudContext';

export default function Lista() {
  const router = useRouter();
  const { itens, aviso, excluir, iniciarEdicao } = useCrud();
  const [busca, setBusca] = useState('');
  const [confirmando, setConfirmando] = useState<string | null>(null); // id aguardando confirmação

  const filtrados = itens.filter((i) =>
    (i[config.campoTitulo] ?? '').toLowerCase().includes(busca.trim().toLowerCase())
  );

  function editar(id: string) {
    iniciarEdicao(id);
    router.navigate('/cadastro'); // abre a aba de cadastro já preenchida
  }

  return (
    <View style={styles.container}>
      {aviso !== '' && <Text style={styles.aviso}>✅ {aviso}</Text>}

      <TextInput
        style={styles.busca}
        placeholder={`Buscar ${config.itemSingular} por ${config.campos.find((c) => c.chave === config.campoTitulo)?.rotulo.toLowerCase()}...`}
        value={busca}
        onChangeText={setBusca}
      />

      <Text style={styles.contador}>
        {filtrados.length} {filtrados.length === 1 ? config.itemSingular : config.itemPlural}
      </Text>

      <FlatList
        data={filtrados}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.vazio}>
            Nenhum registro encontrado. Use a aba “Cadastro” para adicionar.
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.titulo}>{item[config.campoTitulo]}</Text>

            {config.camposCard.map((chave) => {
              const campo = config.campos.find((c) => c.chave === chave);
              const valor = item[chave];
              if (!campo || !valor) return null;
              return (
                <Text key={chave} style={styles.linha}>
                  <Text style={styles.rotulo}>{campo.rotulo}: </Text>
                  {campo.prefixo ?? ''}
                  {valor}
                  {campo.sufixo ?? ''}
                </Text>
              );
            })}

            {confirmando === item.id ? (
              <View style={styles.acoes}>
                <Text style={styles.confirmaTexto}>Excluir este registro?</Text>
                <Pressable
                  style={[styles.botao, { backgroundColor: '#D32F2F' }]}
                  onPress={() => {
                    excluir(item.id);
                    setConfirmando(null);
                  }}
                >
                  <Text style={styles.botaoTexto}>Sim</Text>
                </Pressable>
                <Pressable
                  style={[styles.botao, { backgroundColor: '#757575' }]}
                  onPress={() => setConfirmando(null)}
                >
                  <Text style={styles.botaoTexto}>Não</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.acoes}>
                <Pressable
                  style={[styles.botao, { backgroundColor: config.cor }]}
                  onPress={() => editar(item.id)}
                >
                  <Ionicons name="create-outline" size={16} color="#fff" />
                  <Text style={styles.botaoTexto}> Editar</Text>
                </Pressable>
                <Pressable
                  style={[styles.botao, { backgroundColor: '#D32F2F' }]}
                  onPress={() => setConfirmando(item.id)}
                >
                  <Ionicons name="trash-outline" size={16} color="#fff" />
                  <Text style={styles.botaoTexto}> Excluir</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#efefef' },
  aviso: { backgroundColor: '#E8F5E9', color: '#1B5E20', padding: 10, textAlign: 'center', fontWeight: '600' },
  busca: {
    backgroundColor: '#fff', margin: 12, marginBottom: 4, borderRadius: 8,
    borderWidth: 1, borderColor: '#ccc', paddingHorizontal: 12, paddingVertical: 9, fontSize: 15,
  },
  contador: { marginHorizontal: 14, marginTop: 4, color: '#666' },
  list: { padding: 12 },
  vazio: { textAlign: 'center', color: '#888', marginTop: 30 },
  card: {
    backgroundColor: '#fff', padding: 16, borderRadius: 10, marginBottom: 12,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 3,
  },
  titulo: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  linha: { fontSize: 14, color: '#444', marginTop: 2 },
  rotulo: { fontWeight: '600', color: '#222' },
  acoes: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 10 },
  confirmaTexto: { flex: 1, color: '#D32F2F', fontWeight: '600' },
  botao: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 6,
  },
  botaoTexto: { color: '#fff', fontWeight: '600' },
});
