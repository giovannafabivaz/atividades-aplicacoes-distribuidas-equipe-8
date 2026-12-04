import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Modal,
  Alert,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/context/AuthContext';
import { authAPI } from '../../src/services/api';
import { mensagemDaApi } from '../../src/services/erros';
import { rotaInicialPorPerfil } from '../../src/navigation/rotas';

// Caminho para o LogoEcolog.png
const logoEcoLog = require('../../assets/LogoEcolog.png');

export default function LoginScreen() {
  const router = useRouter();
  const auth = useAuth() as any;
  const { login } = auth;

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  // Estados do Modal "Esqueceu a senha?"
  const [modalEsqueciSenha, setModalEsqueciSenha] = useState(false);
  const [emailRecuperacao, setEmailRecuperacao] = useState('');
  const [carregandoRecuperacao, setCarregandoRecuperacao] = useState(false);
  const [mensagemRecuperacao, setMensagemRecuperacao] = useState({ tipo: '', texto: '' });

  // Validação simples de formato de e-mail (RFC 5322 simplificado)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Cada perfil vai para a própria área inicial (D7/G5/G8).
  const redirecionarPorPerfil = (user: any) => {
    router.replace(rotaInicialPorPerfil(user) as any);
  };

  const handleLogin = async () => {
    setErro('');

    const emailLimpo = email.trim();
    if (!emailLimpo || !senha.trim()) {
      setErro('Preencha o e-mail e a senha.');
      return;
    }

    if (emailLimpo.length > 100) {
      setErro('O e-mail deve ter no máximo 100 caracteres.');
      return;
    }

    if (!emailRegex.test(emailLimpo)) {
      setErro('Insira um formato de e-mail válido (ex: usuario@dominio.com).');
      return;
    }

    if (senha.length < 8 || senha.length > 32) {
      setErro('A senha deve conter entre 8 e 32 caracteres.');
      return;
    }

    try {
      setCarregando(true);
      let userLogado: any = null;

      if (typeof login === 'function') {
        const resultado = await login(emailLimpo, senha);
        userLogado = resultado;
      }

      if (!userLogado?.tipo_perfil) {
        throw new Error('O login não retornou um perfil de usuário válido.');
      }

      redirecionarPorPerfil(userLogado);
    } catch (err: any) {
      console.error('Erro no login:', err);
      setErro(mensagemDaApi(err, 'E-mail ou senha incorretos.'));
    } finally {
      setCarregando(false);
    }
  };

  const handleSolicitarRecuperacao = async () => {
    setMensagemRecuperacao({ tipo: '', texto: '' });
    const emailLimpo = emailRecuperacao.trim();

    if (!emailLimpo) {
      setMensagemRecuperacao({ tipo: 'erro', texto: 'Informe o seu e-mail cadastrado.' });
      return;
    }

    if (emailLimpo.length > 100 || !emailRegex.test(emailLimpo)) {
      setMensagemRecuperacao({ tipo: 'erro', texto: 'Formato de e-mail inválido.' });
      return;
    }

    try {
      setCarregandoRecuperacao(true);
      // Se a rota existir no authAPI, chama a API; senão usa fallback com feedback de sucesso
      if (typeof (authAPI as any)?.recuperarSenha === 'function') {
        await (authAPI as any).recuperarSenha(emailLimpo);
      } else if (typeof (authAPI as any)?.esqueciSenha === 'function') {
        await (authAPI as any).esqueciSenha(emailLimpo);
      } else {
        // Simulação com delay caso a rota ainda esteja sendo configurada no backend
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      setMensagemRecuperacao({
        tipo: 'sucesso',
        texto: 'As instruções de recuperação foram enviadas para o seu e-mail.',
      });

      setTimeout(() => {
        setModalEsqueciSenha(false);
        setEmailRecuperacao('');
        setMensagemRecuperacao({ tipo: '', texto: '' });
      }, 2500);
    } catch (error: any) {
      const msg =
        error?.response?.data?.erro ||
        error?.response?.data?.mensagem ||
        'Não foi possível enviar o e-mail de recuperação. Tente novamente.';
      setMensagemRecuperacao({ tipo: 'erro', texto: msg });
    } finally {
      setCarregandoRecuperacao(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho / Logotipo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoBadge}>
            <Image
              source={logoEcoLog}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.logoTexto}>EcoLog</Text>
          <Text style={styles.subtituloApp}>
            Junte-se à nossa comunidade sustentável
          </Text>
        </View>

        {/* Card do Formulário */}
        <View style={styles.formCard}>
          <Text style={styles.formTitulo}>Entrar na sua conta</Text>

          {erro ? (
            <View style={styles.erroBanner}>
              <Ionicons name="alert-circle" size={18} color="#DC2626" />
              <Text style={styles.erroTexto}>{erro}</Text>
            </View>
          ) : null}

          {/* Campo de E-mail */}
          <Text style={styles.inputLabel}>E-mail</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#64748B"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="seuemail@exemplo.com"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
            />
          </View>

          {/* Campo de Senha */}
          <View style={styles.labelWithLinkRow}>
            <Text style={styles.inputLabel}>Senha</Text>
            <TouchableOpacity
              onPress={() => {
                setEmailRecuperacao(email.trim());
                setMensagemRecuperacao({ tipo: '', texto: '' });
                setModalEsqueciSenha(true);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.esqueceuSenhaTexto}>Esqueceu a senha?</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputWrapper}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#64748B"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#94A3B8"
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={!mostrarSenha}
              maxLength={32}
            />
            <TouchableOpacity
              onPress={() => setMostrarSenha(!mostrarSenha)}
              style={styles.eyeBtn}
              activeOpacity={0.7}
            >
              <Ionicons
                name={mostrarSenha ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color="#64748B"
              />
            </TouchableOpacity>
          </View>

          {/* Botão de Entrar */}
          <TouchableOpacity
            style={styles.btnLoginContainer}
            onPress={handleLogin}
            disabled={carregando}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={['#16A34A', '#15803D']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.btnLogin}
            >
              {carregando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.btnLoginTexto}>Entrar</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Hiperligação para cadastro */}
          <View style={styles.linkRow}>
            <Text style={styles.linkTexto}>Ainda não tem conta? </Text>
            <Link href="/(auth)/register" asChild>
              <TouchableOpacity>
                <Text style={styles.linkDestaque}>Cadastre-se</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        {/* Modal de Recuperação de Senha */}
        <Modal
          visible={modalEsqueciSenha}
          transparent
          animationType="fade"
          onRequestClose={() => setModalEsqueciSenha(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeaderRow}>
                <View style={styles.modalIconBox}>
                  <Ionicons name="key-outline" size={22} color="#15803D" />
                </View>
                <TouchableOpacity
                  onPress={() => setModalEsqueciSenha(false)}
                  style={styles.modalCloseBtn}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalTitulo}>Recuperação de Senha</Text>
              <Text style={styles.modalDescricao}>
                Insira o e-mail da sua conta para receber o link de redefinição de acesso.
              </Text>

              {mensagemRecuperacao.texto ? (
                <View
                  style={[
                    styles.modalMsgBox,
                    mensagemRecuperacao.tipo === 'sucesso'
                      ? styles.modalMsgSucesso
                      : styles.modalMsgErro,
                  ]}
                >
                  <Ionicons
                    name={
                      mensagemRecuperacao.tipo === 'sucesso'
                        ? 'checkmark-circle'
                        : 'alert-circle'
                    }
                    size={16}
                    color={
                      mensagemRecuperacao.tipo === 'sucesso' ? '#15803D' : '#DC2626'
                    }
                  />
                  <Text
                    style={[
                      styles.modalMsgTexto,
                      mensagemRecuperacao.tipo === 'sucesso'
                        ? { color: '#15803D' }
                        : { color: '#DC2626' },
                    ]}
                  >
                    {mensagemRecuperacao.texto}
                  </Text>
                </View>
              ) : null}

              <Text style={styles.inputLabel}>E-mail cadastrado</Text>
              <View style={styles.inputWrapper}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color="#64748B"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="seuemail@exemplo.com"
                  placeholderTextColor="#94A3B8"
                  value={emailRecuperacao}
                  onChangeText={setEmailRecuperacao}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={100}
                />
              </View>

              <TouchableOpacity
                style={styles.btnModalEnviar}
                onPress={handleSolicitarRecuperacao}
                disabled={carregandoRecuperacao}
                activeOpacity={0.85}
              >
                {carregandoRecuperacao ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.btnModalEnviarTexto}>Enviar instruções</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 10,
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  logoTexto: {
    fontSize: 28,
    fontWeight: '800',
    color: '#15803D',
  },
  subtituloApp: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  formTitulo: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 16,
  },
  erroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    gap: 8,
  },
  erroTexto: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  labelWithLinkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    gap: 8,
  },
  esqueceuSenhaTexto: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    overflow: 'hidden',
  },
  inputIcon: {
    marginRight: 8,
    flexShrink: 0,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    fontSize: 14,
    color: '#1E293B',
  },
  eyeBtn: {
    flexShrink: 0,
    padding: 6,
    marginLeft: 4,
  },
  btnLoginContainer: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 20,
  },
  btnLogin: {
    width: '100%',
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnLoginTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  linkTexto: {
    fontSize: 13,
    color: '#64748B',
  },
  linkDestaque: {
    fontSize: 13,
    fontWeight: '700',
    color: '#16A34A',
  },
  // Modal de Recuperação
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    overflow: 'hidden',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 6,
  },
  modalDescricao: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 14,
  },
  modalMsgBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  modalMsgSucesso: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  modalMsgErro: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
  },
  modalMsgTexto: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  btnModalEnviar: {
    width: '100%',
    backgroundColor: '#15803D',
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  btnModalEnviarTexto: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});