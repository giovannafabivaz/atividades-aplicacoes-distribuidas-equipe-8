/*
 * Segunda aba: CREATE (novo registro) e UPDATE (edição de um registro existente).
 * Quando o usuário clica em "Editar" na lista, o registro chega aqui pelo contexto.
 */
import { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useNavigation, useRouter } from 'expo-router';
import { config, Campo } from '../../data/config';
import { useCrud } from '../../context/CrudContext';

const vazio = () => Object.fromEntries(config.campos.map((c) => [c.chave, ''])) as Record<string, string>;

function tecladoDe(campo: Campo) {
  if (campo.tipo === 'numero') return 'numeric';
  if (campo.tipo === 'telefone') return 'phone-pad';
  return 'default';
}

export default function Cadastro() {
  const router = useRouter();
  const navigation = useNavigation();
  const { editando, adicionar, atualizar, cancelarEdicao } = useCrud();
  const [valores, setValores] = useState<Record<string, string>>(vazio());
  const [erro, setErro] = useState('');

  const nomeItem = config.itemSingular;

  // Carrega os dados no formulário quando entra em modo de edição
  useEffect(() => {
    if (editando) {
      const { id, ...resto } = editando;
      setValores({ ...vazio(), ...resto });
    } else {
      setValores(vazio());
    }
    setErro('');
  }, [editando]);

  // Título do cabeçalho muda conforme o modo
  useEffect(() => {
    navigation.setOptions({
      headerTitle: editando ? `Editar ${nomeItem}` : `Novo ${config.feminino ? 'a' : ''} ${nomeItem}`.replace('Novo a ', 'Nova '),
    });
  }, [editando, navigation, nomeItem]);

  function alterar(chave: string, valor: string) {
    setValores((atual) => ({ ...atual, [chave]: valor }));
  }

  function salvar() {
    for (const campo of config.campos) {
      const v = (valores[campo.chave] ?? '').trim();
      if (campo.obrigatorio && !v) {
        setErro(`Preencha o campo “${campo.rotulo}”.`);
        return;
      }
      if (campo.tipo === 'numero' && v && isNaN(Number(v.replace(',', '.')))) {
        setErro(`O campo “${campo.rotulo}” deve ser um número.`);
        return;
      }
    }

    const dados = Object.fromEntries(
      Object.entries(valores).map(([k, v]) => [k, v.trim()])
    ) as Record<string, string>;

    if (editando) {
      atualizar(editando.id, dados);
    } else {
      adicionar(dados);
    }
    setValores(vazio());
    setErro('');
    router.navigate('/'); // volta para a lista
  }

  function cancelar() {
    cancelarEdicao();
    setValores(vazio());
    setErro('');
    router.navigate('/');
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.titulo}>
        {editando ? `Editando ${nomeItem}` : `Cadastrar ${nomeItem}`}
      </Text>

      {config.campos.map((campo) => (
        <View key={campo.chave} style={styles.grupo}>
          <Text style={styles.rotulo}>
            {campo.rotulo}
            {campo.obrigatorio ? ' *' : ''}
          </Text>

          {campo.tipo === 'opcoes' ? (
            <View style={styles.opcoes}>
              {campo.opcoes?.map((op) => {
                const ativo = valores[campo.chave] === op;
                return (
                  <Pressable
                    key={op}
                    onPress={() => alterar(campo.chave, ativo ? '' : op)}
                    style={[
                      styles.chip,
                      { borderColor: config.cor },
                      ativo && { backgroundColor: config.cor },
                    ]}
                  >
                    <Text style={[styles.chipTexto, { color: ativo ? '#fff' : config.cor }]}>{op}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <TextInput
              style={[styles.input, campo.tipo === 'longo' && styles.inputLongo]}
              placeholder={campo.dica}
              value={valores[campo.chave]}
              onChangeText={(t) => alterar(campo.chave, t)}
              keyboardType={tecladoDe(campo)}
              multiline={campo.tipo === 'longo'}
            />
          )}
        </View>
      ))}

      {erro !== '' && <Text style={styles.erro}>{erro}</Text>}

      <Pressable style={[styles.botao, { backgroundColor: config.cor }]} onPress={salvar}>
        <Text style={styles.botaoTexto}>{editando ? 'Salvar alterações' : 'Cadastrar'}</Text>
      </Pressable>

      {editando && (
        <Pressable style={[styles.botao, { backgroundColor: '#757575' }]} onPress={cancelar}>
          <Text style={styles.botaoTexto}>Cancelar edição</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#efefef', flexGrow: 1 },
  titulo: { fontSize: 20, fontWeight: 'bold', marginBottom: 14, textAlign: 'center' },
  grupo: { marginBottom: 14 },
  rotulo: { fontSize: 15, fontWeight: '600', marginBottom: 6, color: '#333' },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 16,
  },
  inputLongo: { minHeight: 80, textAlignVertical: 'top' },
  opcoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, backgroundColor: '#fff' },
  chipTexto: { fontWeight: '600' },
  erro: { color: '#D32F2F', marginBottom: 10, fontWeight: '600' },
  botao: { padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  botaoTexto: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
