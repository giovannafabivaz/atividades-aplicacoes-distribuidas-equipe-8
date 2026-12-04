import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';

type Usuario = {
  id: number | string;
  nome?: string | null;
  email?: string | null;
  tipo_perfil?: string | null;
  status_homologacao?: string | null;
};

type RespostaUsuario = {
  mensagem?: string;
  usuario?: Usuario;
};

const C = EcoLogTheme.colors;
const GREEN = C.primary;
const DARK = C.text;

function rotulo(valor: string | null | undefined): string {
  if (!valor) return 'Não informado';
  if (valor === 'TODOS') return 'Todos';
  if (valor === 'CIDADAO') return 'Cidadão';
  if (valor === 'GESTOR') return 'Gestor';
  if (valor === 'ADMINISTRADOR') return 'Administrador';
  if (valor === 'PENDENTE') return 'Pendente';
  if (valor === 'HOMOLOGADO') return 'Homologado';
  if (valor === 'REJEITADO') return 'Rejeitado';
  return valor.replace(/_/g, ' ');
}

function mensagemErro(erro: unknown, alternativa: string): string {
  return erro instanceof Error ? erro.message : alternativa;
}

function iniciaisNome(nome?: string | null): string {
  if (!nome || !nome.trim()) return 'U';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function estiloStatus(status?: string | null) {
  switch (status) {
    case 'HOMOLOGADO':
      return { bg: '#DCFCE7', text: '#166534', dot: GREEN };
    case 'PENDENTE':
      return { bg: '#FEF3C7', text: '#92400E', dot: '#F59E0B' };
    case 'REJEITADO':
      return { bg: '#FEE2E2', text: '#991B1B', dot: '#DC2626' };
    default:
      return { bg: '#F1F5F9', text: '#475569', dot: '#64748B' };
  }
}

function estiloPerfil(perfil?: string | null) {
  switch (perfil) {
    case 'ADMINISTRADOR':
      return { bg: '#EDE9FE', text: '#5B21B6' };
    case 'GESTOR':
      return { bg: '#E0F2FE', text: '#075985' };
    default:
      return { bg: '#F1F5F9', text: '#334155' };
  }
}

export default function AdminUsuarios() {
  const router = useRouter();
  const { usuario, token, loading } = useAuth();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [busca, setBusca] = useState('');
  const [perfil, setPerfil] = useState('TODOS');
  const [status, setStatus] = useState('TODOS');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nomeEdicao, setNomeEdicao] = useState('');
  const [emailEdicao, setEmailEdicao] = useState('');

  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [processandoId, setProcessandoId] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState('');
  const [sucessoAcao, setSucessoAcao] = useState('');

  const carregar = useCallback(async () => {
    if (!token) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro('');

    try {
      const resposta = await api.get<Usuario[]>('/admin/usuarios');
      const dados = resposta.data;

      if (!Array.isArray(dados)) {
        throw new Error(
          'A API retornou um formato inesperado para usuários.'
        );
      }

      setUsuarios(dados);
    } catch (e) {
      setErro(
        mensagemErro(e, 'Não foi possível carregar os usuários.')
      );
    } finally {
      setCarregando(false);
    }
  }, [token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const perfis = useMemo(
    () => [
      'TODOS',
      ...Array.from(
        new Set(
          usuarios
            .map((u) => u.tipo_perfil)
            .filter((v): v is string => Boolean(v))
        )
      ),
    ],
    [usuarios]
  );

  const resumo = useMemo(() => {
    return {
      total: usuarios.length,
      cidadaos: usuarios.filter((u) => u.tipo_perfil === 'CIDADAO').length,
      gestores: usuarios.filter((u) => u.tipo_perfil === 'GESTOR').length,
      admins: usuarios.filter((u) => u.tipo_perfil === 'ADMINISTRADOR').length,
      pendentes: usuarios.filter((u) => u.status_homologacao === 'PENDENTE').length,
    };
  }, [usuarios]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');

    return usuarios.filter((u) => {
      const correspondeBusca =
        !termo ||
        [u.nome, u.email, String(u.id)].some((campo) =>
          (campo || '')
            .toLocaleLowerCase('pt-BR')
            .includes(termo)
        );

      return (
        correspondeBusca &&
        (perfil === 'TODOS' || u.tipo_perfil === perfil) &&
        (status === 'TODOS' || u.status_homologacao === status)
      );
    });
  }, [usuarios, busca, perfil, status]);

  function limparMensagens() {
    setErroAcao('');
    setSucessoAcao('');
  }

  function iniciarEdicao(usuario: Usuario) {
    setEditandoId(String(usuario.id));
    setExcluindoId(null);
    setNomeEdicao(usuario.nome || '');
    setEmailEdicao(usuario.email || '');
    limparMensagens();
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setNomeEdicao('');
    setEmailEdicao('');
    limparMensagens();
  }

  function iniciarExclusao(usuario: Usuario) {
    setExcluindoId(String(usuario.id));
    setEditandoId(null);
    limparMensagens();
  }

  function cancelarExclusao() {
    setExcluindoId(null);
    limparMensagens();
  }

  async function salvarEdicao(usuario: Usuario) {
    const id = String(usuario.id);
    const nome = nomeEdicao.trim();
    const email = emailEdicao.trim();

    limparMensagens();

    if (!token) {
      setErroAcao('Sua sessão expirou. Entre novamente.');
      return;
    }

    if (!nome || !email) {
      setErroAcao('Preencha o nome e o e-mail.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErroAcao('Informe um e-mail válido.');
      return;
    }

    setProcessandoId(id);

    try {
      const resultado = await api.patch<RespostaUsuario>(
        `/admin/usuarios/${encodeURIComponent(id)}`,
        { nome, email }
      );
      const resposta = resultado.data;

      setUsuarios((anteriores) =>
        anteriores.map((item) =>
          String(item.id) === id
            ? {
                ...item,
                nome: resposta.usuario?.nome ?? nome,
                email: resposta.usuario?.email ?? email,
              }
            : item
        )
      );

      setEditandoId(null);
      setNomeEdicao('');
      setEmailEdicao('');
      setSucessoAcao('Usuário atualizado com sucesso.');
    } catch (e) {
      setErroAcao(
        mensagemErro(e, 'Não foi possível atualizar o usuário.')
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function confirmarExclusao(usuario: Usuario) {
    const id = String(usuario.id);
    limparMensagens();

    if (!token) {
      setErroAcao('Sua sessão expirou. Entre novamente.');
      return;
    }

    setProcessandoId(id);

    try {
      await api.delete(`/admin/usuarios/${encodeURIComponent(id)}`);

      setUsuarios((anteriores) =>
        anteriores.filter((item) => String(item.id) !== id)
      );

      setExcluindoId(null);
      setSucessoAcao('Usuário excluído com sucesso.');
    } catch (e) {
      setErroAcao(
        mensagemErro(e, 'Não foi possível excluir o usuário.')
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function reverterRejeicao(usuarioAlvo: Usuario) {
    const id = String(usuarioAlvo.id);
    limparMensagens();

    if (!token) {
      setErroAcao('Sua sessão expirou. Entre novamente.');
      return;
    }

    setProcessandoId(id);

    try {
      const resposta = await api.patch<RespostaUsuario>(
        '/admin/usuarios/' + encodeURIComponent(id) + '/homologacao',
        { status: 'PENDENTE' }
      );

      setUsuarios((anteriores) =>
        anteriores.map((item) =>
          String(item.id) === id
            ? {
                ...item,
                status_homologacao:
                  resposta.data.usuario?.status_homologacao ?? 'PENDENTE',
              }
            : item
        )
      );

      setSucessoAcao(
        'Rejeição de ' +
          (usuarioAlvo.nome || 'usuário') +
          ' revertida com sucesso. O cadastro voltou para PENDENTE.'
      );
    } catch (e) {
      setErroAcao(
        mensagemErro(e, 'Não foi possível reverter a rejeição.')
      );
    } finally {
      setProcessandoId(null);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          style={styles.loading}
          color={GREEN}
          size="large"
        />
      </View>
    );
  }

  if (!usuario || !token) {
    return <Redirect href="/(auth)/login" />;
  }

  if (
    usuario.tipo_perfil !== 'ADMINISTRADOR' ||
    usuario.status_homologacao !== 'HOMOLOGADO'
  ) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: 'Usuários' }} />

      {/* TOP BAR */}
      <View style={styles.topNav}>
        <Pressable
          onPress={() => router.replace('/admin')}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={16} color={GREEN} />
          <Text style={styles.backText}>Painel Admin</Text>
        </Pressable>

        <Pressable
          onPress={() => void carregar()}
          disabled={carregando}
          style={styles.refreshBtn}
        >
          <Ionicons name="refresh" size={14} color={GREEN} />
          <Text style={styles.refreshBtnText}>Atualizar</Text>
        </Pressable>
      </View>

      {/* CABEÇALHO */}
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>CONTROLE DE ACESSO</Text>
        <Text style={styles.title}>Usuários</Text>
        <Text style={styles.subtitle}>
          Gerencie cidadãos, gestores de pontos e administradores da plataforma.
        </Text>
      </View>

      {/* INDICADORES COMPACTOS */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, styles.kpiCardPrimary]}>
          <Text style={styles.kpiNumberPrimary}>{resumo.total}</Text>
          <Text style={styles.kpiLabelPrimary}>Total</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={styles.kpiNumber}>{resumo.cidadaos}</Text>
          <Text style={styles.kpiLabel}>Cidadãos</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#0284C7' }]}>
            {resumo.gestores}
          </Text>
          <Text style={styles.kpiLabel}>Gestores</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#6D28D9' }]}>
            {resumo.admins}
          </Text>
          <Text style={styles.kpiLabel}>Admins</Text>
        </View>
      </View>

      {/* BUSCA */}
      <View style={styles.searchWrapper}>
        <Ionicons name="search" size={17} color={C.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nome, e-mail ou #ID..."
          placeholderTextColor={C.textSecondary}
          value={busca}
          onChangeText={setBusca}
          autoCapitalize="none"
        />
        {busca.length > 0 && (
          <Pressable onPress={() => setBusca('')}>
            <Ionicons name="close-circle" size={17} color={C.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* FILTRO POR PERFIL */}
      <Text style={styles.filterTitle}>Perfil</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {perfis.map((item) => {
          const ativo = perfil === item;
          return (
            <Pressable
              key={item}
              onPress={() => setPerfil(item)}
              style={[styles.chip, ativo && styles.chipActive]}
            >
              <Text style={[styles.chipText, ativo && styles.chipTextActive]}>
                {rotulo(item)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* FILTRO POR HOMOLOGAÇÃO */}
      <Text style={styles.filterTitle}>Status de Homologação</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {['TODOS', 'PENDENTE', 'HOMOLOGADO', 'REJEITADO'].map((item) => {
          const ativo = status === item;
          return (
            <Pressable
              key={item}
              onPress={() => setStatus(item)}
              style={[styles.chip, ativo && styles.chipActive]}
            >
              <Text style={[styles.chipText, ativo && styles.chipTextActive]}>
                {rotulo(item)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* CABEÇALHO DE RESULTADOS */}
      <View style={styles.resultHeader}>
        <Text style={styles.resultsTitle}>Contas cadastradas</Text>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>
            {filtrados.length}{' '}
            {filtrados.length === 1 ? 'usuário' : 'usuários'}
          </Text>
        </View>
      </View>

      {carregando ? (
        <ActivityIndicator
          size="large"
          color={GREEN}
          style={styles.loadingData}
        />
      ) : null}

      {erro ? <Text style={styles.error}>{erro}</Text> : null}

      {sucessoAcao && !editandoId && !excluindoId ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={16} color="#166534" />
          <Text style={styles.successText}>{sucessoAcao}</Text>
        </View>
      ) : null}

      {!carregando && !erro && filtrados.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons
            name="people-outline"
            size={32}
            color={C.textSecondary}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyTitle}>Nenhum usuário encontrado</Text>
          <Text style={styles.emptySub}>
            Tente limpar a busca ou selecionar outro filtro de perfil/status.
          </Text>
        </View>
      ) : null}

      {!carregando &&
        filtrados.map((usuario) => {
          const id = String(usuario.id);
          const estaEditando = editandoId === id;
          const estaExcluindo = excluindoId === id;
          const processando = processandoId === id;

          const st = estiloStatus(usuario.status_homologacao);
          const pf = estiloPerfil(usuario.tipo_perfil);

          return (
            <View key={id} style={styles.card}>
              {/* LINHA PRINCIPAL DO USUÁRIO */}
              <View style={styles.userTopRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{iniciaisNome(usuario.nome)}</Text>
                </View>

                <View style={styles.userInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {usuario.nome || 'Sem nome'}
                    </Text>
                    <Text style={styles.idBadge}>#{usuario.id}</Text>
                  </View>

                  <Text style={styles.emailText} numberOfLines={1}>
                    {usuario.email || 'E-mail não informado'}
                  </Text>

                  {/* BADGES DE PERFIL E STATUS */}
                  <View style={styles.badgesRow}>
                    <View style={[styles.pill, { backgroundColor: pf.bg }]}>
                      <Text style={[styles.pillText, { color: pf.text }]}>
                        {rotulo(usuario.tipo_perfil)}
                      </Text>
                    </View>

                    <View style={[styles.pill, { backgroundColor: st.bg }]}>
                      <View
                        style={[styles.statusDot, { backgroundColor: st.dot }]}
                      />
                      <Text style={[styles.pillText, { color: st.text }]}>
                        {rotulo(usuario.status_homologacao)}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* AÇÕES COMPACTAS */}
              {!estaEditando && !estaExcluindo ? (
                <View style={styles.actionRow}>
                  {usuario.status_homologacao === 'REJEITADO' && (
                    <Pressable
                      onPress={() => void reverterRejeicao(usuario)}
                      disabled={processandoId !== null}
                      style={[styles.actionButton, styles.reverterButton]}
                    >
                      <Ionicons
                        name="arrow-undo-outline"
                        size={14}
                        color="#8A5A00"
                      />
                      <Text style={styles.reverterButtonText}>
                        {processando ? 'Revertendo...' : 'Reverter rejeição'}
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => iniciarEdicao(usuario)}
                    disabled={processandoId !== null}
                    style={[styles.actionButton, styles.editButton]}
                  >
                    <Ionicons name="create-outline" size={14} color={GREEN} />
                    <Text style={styles.editButtonText}>Editar</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => iniciarExclusao(usuario)}
                    disabled={processandoId !== null}
                    style={[styles.actionButton, styles.deleteButton]}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={14}
                      color={C.dangerText}
                    />
                    <Text style={styles.deleteButtonText}>Excluir</Text>
                  </Pressable>
                </View>
              ) : null}

              {/* FORMULÁRIO INLINE DE EDIÇÃO */}
              {estaEditando ? (
                <View style={styles.actionBox}>
                  <Text style={styles.actionTitle}>Editar usuário</Text>

                  <Text style={styles.fieldLabel}>Nome</Text>
                  <TextInput
                    style={styles.input}
                    value={nomeEdicao}
                    onChangeText={setNomeEdicao}
                    placeholder="Nome do usuário"
                    placeholderTextColor={C.textSecondary}
                    editable={!processando}
                  />

                  <Text style={styles.fieldLabel}>E-mail</Text>
                  <TextInput
                    style={styles.input}
                    value={emailEdicao}
                    onChangeText={setEmailEdicao}
                    placeholder="E-mail do usuário"
                    placeholderTextColor={C.textSecondary}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!processando}
                  />

                  <Text style={styles.hint}>
                    O ID, o tipo de perfil e o status de homologação não podem ser alterados aqui.
                  </Text>

                  {erroAcao ? (
                    <Text style={styles.errorLocal}>{erroAcao}</Text>
                  ) : null}

                  <View style={styles.boxActionsRow}>
                    <Pressable
                      onPress={cancelarEdicao}
                      disabled={processando}
                      style={[styles.boxBtn, styles.cancelButton]}
                    >
                      <Text style={styles.cancelButtonText}>Cancelar</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => void salvarEdicao(usuario)}
                      disabled={processando}
                      style={[styles.boxBtn, styles.confirmButton]}
                    >
                      <Text style={styles.confirmButtonText}>
                        {processando ? 'Salvando...' : 'Salvar'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {/* CONFIRMAÇÃO INLINE DE EXCLUSÃO */}
              {estaExcluindo ? (
                <View style={styles.actionBox}>
                  <Text style={styles.actionTitle}>Excluir usuário?</Text>

                  <Text style={styles.confirmText}>
                    Deseja realmente excluir "{usuario.nome || `ID ${usuario.id}`}"?
                  </Text>

                  <Text style={styles.hint}>
                    Se este usuário estiver vinculado a algum ponto de coleta ou possuir outros registros vinculados, a exclusão será impedida.
                  </Text>

                  {erroAcao ? (
                    <Text style={styles.errorLocal}>{erroAcao}</Text>
                  ) : null}

                  <View style={styles.boxActionsRow}>
                    <Pressable
                      onPress={cancelarExclusao}
                      disabled={processando}
                      style={[styles.boxBtn, styles.cancelButton]}
                    >
                      <Text style={styles.cancelButtonText}>Cancelar</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => void confirmarExclusao(usuario)}
                      disabled={processando}
                      style={[styles.boxBtn, styles.deleteConfirmButton]}
                    >
                      <Text style={styles.confirmButtonText}>
                        {processando ? 'Excluindo...' : 'Sim, excluir'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}

      <Text style={styles.footer}>EcoLog · Plataforma sustentável</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.background,
  },
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 36,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  backText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: '700',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E7F3EB',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
  },
  refreshBtnText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: '700',
  },
  headerBlock: {
    marginBottom: 18,
  },
  eyebrow: {
    color: GREEN,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  title: {
    color: DARK,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: C.textSecondary,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 19,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  kpiCardPrimary: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  kpiNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: DARK,
  },
  kpiNumberPrimary: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: C.textSecondary,
    marginTop: 2,
  },
  kpiLabelPrimary: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: DARK,
    fontSize: 13,
  },
  filterTitle: {
    color: DARK,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 6,
  },
  filters: {
    flexDirection: 'row',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  chipActive: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  chipText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 12,
  },
  resultsTitle: {
    color: DARK,
    fontSize: 16,
    fontWeight: '800',
  },
  countPill: {
    backgroundColor: '#E7F3EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countPillText: {
    color: GREEN,
    fontSize: 11,
    fontWeight: '700',
  },
  loadingData: {
    marginVertical: 28,
  },
  error: {
    color: C.dangerText,
    marginVertical: 14,
    fontSize: 13,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  successText: {
    color: '#166534',
    fontWeight: '700',
    fontSize: 12.5,
    flex: 1,
  },
  emptyBox: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
  },
  emptyTitle: {
    color: DARK,
    fontWeight: '800',
    fontSize: 15,
  },
  emptySub: {
    color: C.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
  },
  card: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  userTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E7F3EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: GREEN,
    fontSize: 14,
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    color: DARK,
    fontWeight: '800',
    fontSize: 15,
    flex: 1,
  },
  idBadge: {
    color: C.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  emailText: {
    color: C.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  reverterButton: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  reverterButtonText: {
    color: '#8A5A00',
    fontSize: 12,
    fontWeight: '700',
  },
  editButton: {
    backgroundColor: '#E7F3EB',
  },
  editButtonText: {
    color: GREEN,
    fontSize: 12,
    fontWeight: '700',
  },
  deleteButton: {
    backgroundColor: '#FEE2E2',
  },
  deleteButtonText: {
    color: C.dangerText,
    fontSize: 12,
    fontWeight: '700',
  },
  actionBox: {
    marginTop: 12,
    padding: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.background,
  },
  actionTitle: {
    color: DARK,
    fontWeight: '800',
    fontSize: 14,
    marginBottom: 8,
  },
  fieldLabel: {
    color: DARK,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
    marginTop: 8,
  },
  input: {
    backgroundColor: C.surface,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: DARK,
    fontSize: 13,
  },
  hint: {
    color: C.textSecondary,
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 10,
  },
  confirmText: {
    color: DARK,
    fontSize: 13,
    lineHeight: 19,
  },
  errorLocal: {
    color: C.dangerText,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
  },
  boxActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  boxBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  cancelButtonText: {
    color: DARK,
    fontSize: 12.5,
    fontWeight: '700',
  },
  confirmButton: {
    backgroundColor: GREEN,
  },
  deleteConfirmButton: {
    backgroundColor: C.dangerText,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  footer: {
    color: C.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 28,
  },
});