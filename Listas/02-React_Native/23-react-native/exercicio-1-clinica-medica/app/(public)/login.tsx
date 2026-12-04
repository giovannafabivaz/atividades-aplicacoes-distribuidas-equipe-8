import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';

export default function Login() {
  const router = useRouter();
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');

  function entrar() {
    const resultado = login(email, senha);
    if (resultado) {
      setErro(resultado);
      return;
    }
    setErro('');
    router.replace('/'); // vai para a área privada
  }

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>🏥</Text>
      <Text style={styles.title}>Clínica Vida</Text>
      <Text style={styles.subtitle}>Tela de Login</Text>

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
        placeholder="Senha"
        secureTextEntry
        value={senha}
        onChangeText={setSenha}
      />

      {erro !== '' && <Text style={styles.erro}>{erro}</Text>}

      <TouchableOpacity style={styles.button} onPress={entrar}>
        <Text style={styles.buttonText}>Entrar</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.secondaryButton]}
        onPress={() => router.push('/cadastro')}
      >
        <Text style={styles.buttonText}>Criar uma conta</Text>
      </TouchableOpacity>

      <Text style={styles.dica}>Usuário de teste: demo@demo.com / 123456</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', padding: 24 },
  emoji: { fontSize: 56, marginBottom: 6 },
  title: { fontSize: 26, fontWeight: 'bold' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 24 },
  input: {
    width: '100%', maxWidth: 360, borderWidth: 1, borderColor: '#ccc',
    borderRadius: 6, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 12, fontSize: 16,
  },
  erro: { color: '#D32F2F', marginBottom: 8 },
  button: {
    width: '100%', maxWidth: 360, paddingVertical: 12, marginVertical: 6,
    borderRadius: 6, backgroundColor: '#00897B', alignItems: 'center',
  },
  secondaryButton: { backgroundColor: '#666' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  dica: { marginTop: 20, color: '#888', fontSize: 13 },
});
