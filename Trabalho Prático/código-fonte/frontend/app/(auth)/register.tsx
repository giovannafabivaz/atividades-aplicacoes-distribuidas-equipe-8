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
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authAPI } from '../../src/services/api';
import { cpfValido, cnpjValido } from '../../src/utils/documentos';
import { mensagemDaApi } from '../../src/services/erros';

type TipoPerfil = 'CIDADAO' | 'GESTOR';

export default function RegisterScreen() {
  const router = useRouter();

  const [perfilSelecionado, setPerfilSelecionado] = useState<TipoPerfil>('CIDADAO');
  const [nome, setNome] = useState('');
  const [documento, setDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);

  const [carregando, setCarregando] = useState(false);
  const [mensagemErro, setMensagemErro] = useState('');

  const formatarCPF = (valor: string) =>
    valor
      .replace(/\D/g, '')
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');

  const formatarCNPJ = (valor: string) =>
    valor
      .replace(/\D/g, '')
      .slice(0, 14)
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d{1,2})$/, '$1-$2');

  const handleDocumentoChange = (texto: string) => {
    setDocumento(perfilSelecionado === 'CIDADAO' ? formatarCPF(texto) : formatarCNPJ(texto));
  };

  const alternarPerfil = (novoPerfil: TipoPerfil) => {
    setPerfilSelecionado(novoPerfil);
    setDocumento('');
    setMensagemErro('');
  };

  // Requisitos de validação da senha com limites rigorosos
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const temMinimo8 = senha.length >= 8;
  const temMaximo32 = senha.length <= 32;
  const temMaiuscula = /[A-Z]/.test(senha);
  const temMinuscula = /[a-z]/.test(senha);
  const temNumero = /[0-9]/.test(senha);
  const temEspecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(senha);

  const senhasBatem = senha.length > 0 && senha === confirmarSenha;
  const senhaValida =
    temMinimo8 &&
    temMaximo32 &&
    temMaiuscula &&
    temMinuscula &&
    temNumero &&
    temEspecial;

  const handleRegister = async () => {
    setMensagemErro('');

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim();

    if (!nomeLimpo || !emailLimpo || !senha.trim()) {
      setMensagemErro('Preencha nome, e-mail e senha.');
      return;
    }

    if (emailLimpo.length > 100) {
      setMensagemErro('O e-mail deve ter no máximo 100 caracteres.');
      return;
    }

    if (!emailRegex.test(emailLimpo)) {
      setMensagemErro('Informe um formato de e-mail válido.');
      return;
    }

    // S4: documento obrigatório, com dígitos verificadores válidos.
    const documentoValido =
      perfilSelecionado === 'CIDADAO' ? cpfValido(documento) : cnpjValido(documento);
    if (!documentoValido) {
      setMensagemErro(
        perfilSelecionado === 'CIDADAO'
          ? 'Informe um CPF válido.'
          : 'Informe um CNPJ válido.'
      );
      return;
    }

    if (!senhaValida) {
      setMensagemErro('A senha deve ter entre 8 e 32 caracteres e conter maiúscula, minúscula, número e símbolo.');
      return;
    }

    if (!senhasBatem) {
      setMensagemErro('As senhas não coincidem.');
      return;
    }

    try {
      setCarregando(true);
      await authAPI.registro({
        nome: nomeLimpo,
        email: emailLimpo,
        senha,
        tipo_perfil: perfilSelecionado,
        documento,
      });

      router.replace({
        pathname: '/splash',
        params: {
          destino: 'login',
          email: emailLimpo,
          mensagem:
            perfilSelecionado === 'GESTOR'
              ? 'Conta de gestor criada com sucesso!'
              : 'Conta criada com sucesso!',
        },
      });
    } catch (error: any) {
      console.error('Erro no cadastro:', error);
      const msg = mensagemDaApi(
        error,
        'Não foi possível criar a conta. Verifique os dados informados.'
      );
      setMensagemErro(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('Erro no cadastro', msg);
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* CABEÇALHO */}
        <View style={styles.header}>
          <Image
            source={require('../../assets/LogoEcolog.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={styles.titulo}>EcoLog</Text>
          <Text style={styles.subtitulo}>Junte-se à nossa comunidade sustentável</Text>
        </View>

        {/* CARTÃO DO FORMULÁRIO */}
        <View style={styles.card}>
          <Text style={styles.cardTitulo}>Criar Conta</Text>

          {/* SELETOR: CIDADÃO vs GESTOR */}
          <View style={styles.profileTypeSelector}>
            <TouchableOpacity
              style={[
                styles.profileTypeButton,
                perfilSelecionado === 'CIDADAO' && styles.profileTypeButtonActive,
              ]}
              onPress={() => alternarPerfil('CIDADAO')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="person-outline"
                size={16}
                color={perfilSelecionado === 'CIDADAO' ? '#FFFFFF' : '#64748B'}
              />
              <Text
                style={[
                  styles.profileTypeText,
                  perfilSelecionado === 'CIDADAO' && styles.profileTypeTextActive,
                ]}
              >
                Cidadão
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.profileTypeButton,
                perfilSelecionado === 'GESTOR' && styles.profileTypeButtonActive,
              ]}
              onPress={() => alternarPerfil('GESTOR')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="business-outline"
                size={16}
                color={perfilSelecionado === 'GESTOR' ? '#FFFFFF' : '#64748B'}
              />
              <Text
                style={[
                  styles.profileTypeText,
                  perfilSelecionado === 'GESTOR' && styles.profileTypeTextActive,
                ]}
                numberOfLines={1}
              >
                Gestor / Empresa
              </Text>
            </TouchableOpacity>
          </View>

          {mensagemErro ? (
            <View style={styles.erroBox}>
              <Text style={styles.erroTexto}>{mensagemErro}</Text>
            </View>
          ) : null}

          {/* Nome ou Razão Social */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {perfilSelecionado === 'GESTOR' ? 'Razão Social / Nome da Entidade *' : 'Nome completo *'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={perfilSelecionado === 'GESTOR' ? 'Ex: Cooperativa Recicla Vale' : 'Ex: Maria Silva'}
              placeholderTextColor="#9CA3AF"
              value={nome}
              onChangeText={setNome}
              autoComplete="off"
              textContentType="none"
              maxLength={120}
              {...({ autoComplete: 'off' } as any)}
            />
          </View>

          {/* DOCUMENTO: CPF ou CNPJ */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {perfilSelecionado === 'CIDADAO' ? 'CPF *' : 'CNPJ da Empresa / Cooperativa *'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={perfilSelecionado === 'CIDADAO' ? '000.000.000-00' : '00.000.000/0000-00'}
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
              value={documento}
              onChangeText={handleDocumentoChange}
              maxLength={perfilSelecionado === 'CIDADAO' ? 14 : 18}
              autoComplete="off"
              textContentType="none"
              {...({ autoComplete: 'off' } as any)}
            />
          </View>

          {/* E-mail (Limite 100 caracteres) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {perfilSelecionado === 'GESTOR' ? 'E-mail institucional *' : 'E-mail *'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={perfilSelecionado === 'GESTOR' ? 'contato@cooperativa.com.br' : 'seu.email@exemplo.com'}
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              maxLength={100}
              autoComplete="off"
              textContentType="none"
              {...({ autoComplete: 'off' } as any)}
            />
          </View>

          {/* Telefone */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Telefone (opcional)</Text>
            <TextInput
              style={styles.input}
              placeholder="(31) 99999-9999"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              value={telefone}
              onChangeText={setTelefone}
              maxLength={16}
              autoComplete="off"
              textContentType="none"
              {...({ autoComplete: 'off' } as any)}
            />
          </View>

          {/* Senha (Limite 32 caracteres) */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Senha * (8 a 32 caracteres)</Text>
            <View style={styles.inputComIcone}>
              <TextInput
                style={styles.inputInterno}
                placeholder="Crie uma senha forte"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!mostrarSenha}
                value={senha}
                onChangeText={setSenha}
                maxLength={32}
                autoComplete="new-password"
                textContentType="newPassword"
                {...({ autoComplete: 'new-password' } as any)}
              />
              <TouchableOpacity
                style={styles.iconeOlho}
                onPress={() => setMostrarSenha(!mostrarSenha)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={mostrarSenha ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Requisitos de Senha */}
          {senha.length > 0 && (
            <View style={styles.requisitosContainer}>
              <View style={styles.requisitoItem}>
                <Ionicons
                  name={temMinimo8 && temMaximo32 ? 'checkmark-circle' : 'close-circle'}
                  size={14}
                  color={temMinimo8 && temMaximo32 ? '#16A34A' : '#EF4444'}
                />
                <Text style={[styles.requisitoTexto, temMinimo8 && temMaximo32 && styles.requisitoAtendido]}>
                  Entre 8 e 32 caracteres
                </Text>
              </View>
              <View style={styles.requisitoItem}>
                <Ionicons
                  name={temMaiuscula ? 'checkmark-circle' : 'close-circle'}
                  size={14}
                  color={temMaiuscula ? '#16A34A' : '#EF4444'}
                />
                <Text style={[styles.requisitoTexto, temMaiuscula && styles.requisitoAtendido]}>
                  Uma letra maiúscula (A-Z)
                </Text>
              </View>
              <View style={styles.requisitoItem}>
                <Ionicons
                  name={temMinuscula ? 'checkmark-circle' : 'close-circle'}
                  size={14}
                  color={temMinuscula ? '#16A34A' : '#EF4444'}
                />
                <Text style={[styles.requisitoTexto, temMinuscula && styles.requisitoAtendido]}>
                  Uma letra minúscula (a-z)
                </Text>
              </View>
              <View style={styles.requisitoItem}>
                <Ionicons
                  name={temNumero ? 'checkmark-circle' : 'close-circle'}
                  size={14}
                  color={temNumero ? '#16A34A' : '#EF4444'}
                />
                <Text style={[styles.requisitoTexto, temNumero && styles.requisitoAtendido]}>
                  Um número (0-9)
                </Text>
              </View>
              <View style={styles.requisitoItem}>
                <Ionicons
                  name={temEspecial ? 'checkmark-circle' : 'close-circle'}
                  size={14}
                  color={temEspecial ? '#16A34A' : '#EF4444'}
                />
                <Text style={[styles.requisitoTexto, temEspecial && styles.requisitoAtendido]}>
                  Um caractere especial (@, #, $, %, etc.)
                </Text>
              </View>
            </View>
          )}

          {/* Confirmar Senha */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirmar senha *</Text>
            <View style={styles.inputComIcone}>
              <TextInput
                style={styles.inputInterno}
                placeholder="Repita a senha"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!mostrarConfirmarSenha}
                value={confirmarSenha}
                onChangeText={setConfirmarSenha}
                maxLength={32}
                autoComplete="new-password"
                textContentType="newPassword"
                {...({ autoComplete: 'new-password' } as any)}
              />
              <TouchableOpacity
                style={styles.iconeOlho}
                onPress={() => setMostrarConfirmarSenha(!mostrarConfirmarSenha)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={mostrarConfirmarSenha ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>
          </View>

          {confirmarSenha.length > 0 && (
            <View style={[styles.requisitoItem, { marginBottom: 10 }]}>
              <Ionicons
                name={senhasBatem ? 'checkmark-circle' : 'close-circle'}
                size={14}
                color={senhasBatem ? '#16A34A' : '#EF4444'}
              />
              <Text style={[styles.requisitoTexto, senhasBatem && styles.requisitoAtendido]}>
                {senhasBatem ? 'As senhas coincidem' : 'As senhas não coincidem'}
              </Text>
            </View>
          )}

          {/* Botão Cadastrar */}
          <TouchableOpacity
            style={[
              styles.botao,
              (carregando ||
                (senha.length > 0 && (!senhaValida || !senhasBatem))) &&
                styles.botaoDesabilitado,
            ]}
            onPress={handleRegister}
            disabled={carregando}
            activeOpacity={0.85}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.botaoTexto}>
                {perfilSelecionado === 'GESTOR' ? 'Cadastrar Gestor' : 'Cadastrar'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Rodapé */}
        <View style={styles.footer}>
          <Text style={styles.footerTexto}>Já tem uma conta? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.footerLink}>Fazer login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 52,
    paddingBottom: 32,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoImage: {
    width: 58,
    height: 58,
    marginBottom: 6,
  },
  titulo: {
    fontSize: 26,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: -0.3,
  },
  subtitulo: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
    fontWeight: '500',
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  cardTitulo: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  profileTypeSelector: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 3,
    marginBottom: 14,
    gap: 4,
  },
  profileTypeButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    gap: 5,
  },
  profileTypeButtonActive: {
    backgroundColor: '#15803D',
    shadowColor: '#15803D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  profileTypeText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    flexShrink: 1,
  },
  profileTypeTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  erroBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
  erroTexto: {
    color: '#B91C1C',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  inputGroup: {
    width: '100%',
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 4,
  },
  input: {
    width: '100%',
    minWidth: 0,
    height: 42,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#0F172A',
  },
  inputComIcone: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    height: 42,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  inputInterno: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    color: '#0F172A',
    height: '100%',
  },
  iconeOlho: {
    flexShrink: 0,
    padding: 4,
    marginLeft: 6,
  },
  requisitosContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
    gap: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  requisitoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  requisitoTexto: {
    fontSize: 11,
    color: '#64748B',
    flexShrink: 1,
  },
  requisitoAtendido: {
    color: '#15803D',
    fontWeight: '600',
  },
  botao: {
    width: '100%',
    height: 44,
    backgroundColor: '#16A34A',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  botaoDesabilitado: {
    backgroundColor: '#86EFAC',
  },
  botaoTexto: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  footerTexto: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  footerLink: {
    fontSize: 12,
    color: '#16A34A',
    fontWeight: '700',
  },
});