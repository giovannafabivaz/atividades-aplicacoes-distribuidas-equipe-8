import { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, Pressable, ScrollView,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../../context/AppContext';

export default function Mensagens() {
  // Parâmetros enviados pela tela de vendedores
  const { vendedorId, vendedor, motoId, moto } = useLocalSearchParams<{
    vendedorId: string;
    vendedor: string;
    motoId: string;
    moto: string;
  }>();

  const { mensagens, enviarMensagem } = useApp();
  const [texto, setTexto] = useState('');

  const conversa = mensagens.filter((m) => m.vendedorId === vendedorId && m.motoId === motoId);

  function enviar() {
    if (!texto.trim() || !vendedorId || !motoId) return;
    enviarMensagem(vendedorId, motoId, texto.trim());
    setTexto('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.cabecalho}>
        <Text style={styles.vendedor}>Conversa com {vendedor}</Text>
        <Text style={styles.moto}>Sobre: {moto}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.lista}>
        {conversa.length === 0 && (
          <Text style={styles.vazio}>Nenhuma mensagem ainda. Escreva a primeira!</Text>
        )}
        {conversa.map((m) => (
          <View key={m.id} style={styles.balao}>
            <Text style={styles.balaoTexto}>{m.texto}</Text>
            <Text style={styles.hora}>{m.hora}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.barra}>
        <TextInput
          style={styles.input}
          placeholder="Digite sua mensagem..."
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={enviar}
        />
        <Pressable style={styles.botao} onPress={enviar}>
          <Text style={styles.botaoTexto}>Enviar</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  cabecalho: { backgroundColor: '#fff', padding: 14, borderBottomWidth: 1, borderBottomColor: '#ddd' },
  vendedor: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  moto: { fontSize: 14, color: '#666', marginTop: 2 },
  lista: { padding: 16, flexGrow: 1 },
  vazio: { textAlign: 'center', color: '#888', marginTop: 20 },
  balao: {
    alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: '#FFE0B2',
    padding: 10, borderRadius: 12, marginBottom: 8,
  },
  balaoTexto: { fontSize: 16, color: '#333' },
  hora: { fontSize: 11, color: '#777', alignSelf: 'flex-end', marginTop: 4 },
  barra: { flexDirection: 'row', padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#ddd' },
  input: {
    flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8, fontSize: 16, marginRight: 8,
  },
  botao: { backgroundColor: '#E65100', borderRadius: 20, paddingHorizontal: 18, justifyContent: 'center' },
  botaoTexto: { color: '#fff', fontWeight: '600' },
});
