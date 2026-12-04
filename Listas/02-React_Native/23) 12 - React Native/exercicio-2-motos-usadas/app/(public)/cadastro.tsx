import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';

export default function Cadastro() {
  const router = useRouter();
  const { cadastrar } = useApp();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');

  function salvar() {
    const resultado = cadastrar(nome, email, senha);
    if (resultado) {
      setErro(resultado);
      return;
    }
    setErro('');
    router.replace('/'); // cadastro concluído: entra direto no app
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tela de Cadastro</Text>

      <TextInput style={styles.input} placeholder="Nome completo" value={nome} onChangeText={setNome} />
      <TextInput
        style={styles.input}
        placeholder="E-mail"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Senha (mínimo 6 caracteres)"
        secureTextEntry
        value={senha}
        onChangeText={setSenha}
      />

      {erro !== '' && <Text style={styles.erro}>{erro}</Text>}

      <TouchableOpacity style={styles.button} onPress={salvar}>
        <Text style={styles.buttonText}>Cadastrar</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={() => router.back()}>
        <Text style={styles.buttonText}>Voltar para o Login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', padding: 24 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 24 },
  input: {
    width: '100%', maxWidth: 360, borderWidth: 1, borderColor: '#ccc',
    borderRadius: 6, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 12, fontSize: 16,
  },
  erro: { color: '#D32F2F', marginBottom: 8 },
  button: {
    width: '100%', maxWidth: 360, paddingVertical: 12, marginVertical: 6,
    borderRadius: 6, backgroundColor: '#E65100', alignItems: 'center',
  },
  secondaryButton: { backgroundColor: '#666' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
