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
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';

type Agendamento = {
  id: number | string;
  ponto_id: number | string;
  ponto_nome: string;
  categoria_nome: string;
  cidadao_nome?: string;
  data_hora: string;
  tipo: string;
  status: string;
};

type Filtro =
  | 'TODOS'
  | 'PENDENTE'
  | 'APROVADO'
  | 'CONCLUIDO'
  | 'CANCELADO';

type Confirmacao = {
  id: string;
  novoStatus: 'PENDENTE' | 'APROVADO';
};

type Aviso = {
  id: string;
  mensagem: string;
  erro: boolean;
};

const C = EcoLogTheme.colors;
const GREEN = C.primary;

function erroApi(e: unknown): string {
  const resposta = (
    e as {
      response?: {
        data?: {
          erro?: string;
          mensagem?: string;
        };
      };
    }
  )?.response?.data;

  return (
    resposta?.erro ||
    resposta?.mensagem ||
    (e instanceof Error
      ? e.message
      : 'Não foi possível completar a operação.')
  );
}

function dataFormatada(valor: string): string {
  const data = new Date(valor);

  return Number.isNaN(data.getTime())
    ? valor
    : data.toLocaleString('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
      });
}

function infoStatus(status: string) {
  switch (status) {
    case 'PENDENTE':
      return {
        label: 'Pendente',
        bg: '#FEF3C7',
        text: '#92400E',
        accent: '#F59E0B',
      };
    case 'APROVADO':
      return {
        label: 'Aprovado',
        bg: '#DBEAFE',
        text: '#1E40AF',
        accent: '#2563EB',
      };
    case 'CONCLUIDO':
      return {
        label: 'Concluído',
        bg: '#DCFCE7',
        text: '#166534',
        accent: GREEN,
      };
    case 'CANCELADO':
      return {
        label: 'Cancelado',
        bg: '#FEE2E2',
        text: '#991B1B',
        accent: '#DC2626',
      };
    default:
      return {
        label: status,
        bg: '#F1F5F9',
        text: '#334155',
        accent: '#64748B',
      };
  }
}

export default function AdminDoacoes() {
  const { usuario, token, loading } = useAuth();
  const router = useRouter();

  const [agendamentos, setAgendamentos] =
    useState<Agendamento[]>([]);

  const [carregando, setCarregando] = useState(true);

  const [processandoId, setProcessandoId] =
    useState<string | null>(null);

  const [erroLista, setErroLista] = useState('');
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const [confirmacao, setConfirmacao] =
    useState<Confirmacao | null>(null);

  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('TODOS');

  const carregar = useCallback(async () => {
    if (!token) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErroLista('');

    try {
      const resposta = await api.get<Agendamento[]>(
        '/agendamentos/meus'
      );

      if (!Array.isArray(resposta.data)) {
        throw new Error(
          'Formato inesperado da lista de doações.'
        );
      }

      setAgendamentos(resposta.data);
    } catch (e) {
      setErroLista(erroApi(e));
    } finally {
      setCarregando(false);
    }
  }, [token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // INDICADORES
  const total = agendamentos.length;

  const pendentes = agendamentos.filter(
    a => a.status === 'PENDENTE'
  ).length;

  const aprovadas = agendamentos.filter(
    a => a.status === 'APROVADO'
  ).length;

  const concluidas = agendamentos.filter(
    a => a.status === 'CONCLUIDO'
  ).length;

  const canceladas = agendamentos.filter(
    a => a.status === 'CANCELADO'
  ).length;

  const visiveis = useMemo(() => {
    return agendamentos.filter(a => {
      if (
        filtro !== 'TODOS' &&
        a.status !== filtro
      ) {
        return false;
      }

      const termo = busca
        .trim()
        .toLocaleLowerCase('pt-BR');

      if (!termo) {
        return true;
      }

      return [
        a.ponto_nome,
        a.cidadao_nome,
        a.categoria_nome,
        String(a.id),
      ].some(valor =>
        String(valor || '')
          .toLocaleLowerCase('pt-BR')
          .includes(termo)
      );
    });
  }, [agendamentos, filtro, busca]);

  async function mudarStatus(
    a: Agendamento,
    novoStatus: string,
    reverter = false
  ) {
    if (processandoId !== null) {
      return;
    }

    const id = String(a.id);

    setProcessandoId(id);
    setErroLista('');
    setAviso(null);
    setConfirmacao(null);

    try {
      await api.patch(
        `/agendamentos/${encodeURIComponent(id)}/status`,
        {
          status: novoStatus,
          reverter,
        }
      );

      setAgendamentos(anteriores =>
        anteriores.map(item =>
          String(item.id) === id
            ? {
                ...item,
                status: novoStatus,
              }
            : item
        )
      );

      let mensagem = '';

      if (reverter) {
        mensagem =
          novoStatus === 'PENDENTE'
            ? `Aprovação da doação #${id} desfeita com sucesso.`
            : `Conclusão da doação #${id} desfeita com sucesso.`;
      } else {
        mensagem =
          novoStatus === 'APROVADO'
            ? `Doação #${id} aprovada com sucesso.`
            : `Doação #${id} concluída com sucesso.`;
      }

      setAviso({
        id,
        mensagem,
        erro: false,
      });
    } catch (e) {
      setAviso({
        id,
        mensagem: erroApi(e),
        erro: true,
      });
    } finally {
      setProcessandoId(null);
    }
  }

  function pedirReversao(a: Agendamento) {
    if (processandoId !== null) {
      return;
    }

    if (a.status === 'APROVADO') {
      setConfirmacao({
        id: String(a.id),
        novoStatus: 'PENDENTE',
      });
    } else if (a.status === 'CONCLUIDO') {
      setConfirmacao({
        id: String(a.id),
        novoStatus: 'APROVADO',
      });
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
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
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* TOP BAR */}
      <View style={styles.topNav}>
        <Pressable
          onPress={() => router.replace('/admin')}
          style={styles.back}
          accessibilityRole="button"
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
        <Text style={styles.eyebrow}>GESTÃO OPERACIONAL</Text>
        <Text style={styles.title}>Todas as doações</Text>
        <Text style={styles.subtitle}>
          Acompanhe, aprove e finalize os agendamentos de todos os ecopontos.
        </Text>
      </View>

      {/* INDICADORES COMPACTOS */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, styles.kpiCardPrimary]}>
          <Text style={styles.kpiNumberPrimary}>{total}</Text>
          <Text style={styles.kpiLabelPrimary}>Total</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#D97706' }]}>
            {pendentes}
          </Text>
          <Text style={styles.kpiLabel}>Pendentes</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#2563EB' }]}>
            {aprovadas}
          </Text>
          <Text style={styles.kpiLabel}>Aprovadas</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: GREEN }]}>{concluidas}</Text>
          <Text style={styles.kpiLabel}>Concluídas</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#DC2626' }]}>
            {canceladas}
          </Text>
          <Text style={styles.kpiLabel}>Canceladas</Text>
        </View>
      </View>

      {/* BARRA DE BUSCA */}
      <View style={styles.searchWrapper}>
        <Ionicons name="search" size={17} color={C.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por cidadão, ponto, material ou #ID..."
          placeholderTextColor={C.textSecondary}
          value={busca}
          onChangeText={setBusca}
        />
        {busca.length > 0 && (
          <Pressable onPress={() => setBusca('')}>
            <Ionicons name="close-circle" size={17} color={C.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* CHIPS DE FILTRO */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {(
          ['TODOS', 'PENDENTE', 'APROVADO', 'CONCLUIDO', 'CANCELADO'] as Filtro[]
        ).map(opcao => {
          const ativo = filtro === opcao;
          const label =
            opcao === 'TODOS'
              ? `Todas (${total})`
              : opcao === 'PENDENTE'
                ? `Pendentes (${pendentes})`
                : opcao === 'APROVADO'
                  ? `Aprovadas (${aprovadas})`
                  : opcao === 'CONCLUIDO'
                    ? `Concluídas (${concluidas})`
                    : `Canceladas (${canceladas})`;

          return (
            <Pressable
              key={opcao}
              onPress={() => {
                setFiltro(opcao);
                setConfirmacao(null);
              }}
              style={[styles.chip, ativo && styles.chipSelected]}
            >
              <Text style={[styles.chipText, ativo && styles.chipTextSelected]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* CABEÇALHO DA LISTAGEM */}
      <View style={styles.resultsRow}>
        <Text style={styles.resultsTitle}>Registros</Text>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>
            {visiveis.length}{' '}
            {visiveis.length === 1 ? 'encontrada' : 'encontradas'}
          </Text>
        </View>
      </View>

      {erroLista !== '' && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{erroLista}</Text>
          <Pressable onPress={() => void carregar()}>
            <Text style={styles.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      )}

      {carregando ? (
        <ActivityIndicator style={{ marginTop: 28 }} color={GREEN} />
      ) : erroLista === '' && visiveis.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons
            name="cube-outline"
            size={32}
            color={C.textSecondary}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyTitle}>Nenhuma doação encontrada</Text>
          <Text style={styles.emptySub}>
            Ajuste os filtros ou o termo de busca para visualizar outros
            registros.
          </Text>
        </View>
      ) : erroLista === '' ? (
        visiveis.map(a => {
          const id = String(a.id);
          const processando = processandoId === id;
          const st = infoStatus(a.status);

          const podeAvancar =
            a.status === 'PENDENTE' || a.status === 'APROVADO';
          const podeReverter =
            a.status === 'APROVADO' || a.status === 'CONCLUIDO';
          const confirmando = confirmacao?.id === id;

          const tipoTexto =
            a.tipo === 'ENTREGA'
              ? 'Entrega no ponto'
              : a.tipo === 'RECOLHIMENTO'
                ? 'Recolhimento'
                : a.tipo;

          return (
            <View
              key={id}
              style={[styles.card, { borderLeftColor: st.accent }]}
            >
              {/* TOPO DO CARD */}
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleGroup}>
                  <Text style={styles.cardId}>#{id}</Text>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {a.cidadao_nome || 'Cidadão não informado'}
                  </Text>
                </View>

                <View style={[styles.badge, { backgroundColor: st.bg }]}>
                  <Text style={[styles.badgeText, { color: st.text }]}>
                    {st.label}
                  </Text>
                </View>
              </View>

              {/* METADADOS EM GRID LIMPO */}
              <View style={styles.metaGrid}>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="location-outline"
                    size={14}
                    color={C.textSecondary}
                  />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {a.ponto_nome}
                  </Text>
                </View>

                <View style={styles.metaItem}>
                  <Ionicons
                    name="leaf-outline"
                    size={14}
                    color={C.textSecondary}
                  />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {a.categoria_nome}
                  </Text>
                </View>

                <View style={styles.metaRowSplit}>
                  <View style={[styles.metaItem, { flex: 1, minWidth: 0 }]}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={C.textSecondary}
                    />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {dataFormatada(a.data_hora)}
                    </Text>
                  </View>

                  <View style={[styles.metaItem, { flex: 1, minWidth: 0 }]}>
                    <Ionicons
                      name="swap-horizontal-outline"
                      size={14}
                      color={C.textSecondary}
                    />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {tipoTexto}
                    </Text>
                  </View>
                </View>
              </View>

              {/* FEEDBACK INLINE */}
              {aviso?.id === id && (
                <View
                  style={[
                    styles.avisoBox,
                    aviso.erro && styles.avisoErroBox,
                  ]}
                >
                  <Ionicons
                    name={aviso.erro ? 'alert-circle' : 'checkmark-circle'}
                    size={15}
                    color={aviso.erro ? '#991B1B' : '#166534'}
                  />
                  <Text
                    style={[
                      styles.avisoText,
                      aviso.erro && styles.avisoErroText,
                    ]}
                  >
                    {aviso.mensagem}
                  </Text>
                </View>
              )}

              {/* AÇÕES COMPACTAS RESPONSIVAS */}
              {(podeAvancar || podeReverter) && !confirmando && (
                <View style={styles.cardActionsRow}>
                  {podeAvancar && (
                    <Pressable
                      onPress={() =>
                        void mudarStatus(
                          a,
                          a.status === 'PENDENTE' ? 'APROVADO' : 'CONCLUIDO'
                        )
                      }
                      disabled={processandoId !== null}
                      style={[
                        styles.primaryBtn,
                        processandoId !== null && styles.disabled,
                      ]}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={15}
                        color="#FFFFFF"
                      />
                      <Text style={styles.primaryBtnText} numberOfLines={1}>
                        {processando
                          ? 'Salvando...'
                          : a.status === 'PENDENTE'
                            ? 'Aprovar'
                            : 'Concluir'}
                      </Text>
                    </Pressable>
                  )}

                  {podeReverter && (
                    <Pressable
                      onPress={() => pedirReversao(a)}
                      disabled={processandoId !== null}
                      style={[
                        styles.secondaryBtn,
                        processandoId !== null && styles.disabled,
                      ]}
                    >
                      <Ionicons
                        name="arrow-undo-outline"
                        size={14}
                        color={C.textSecondary}
                      />
                      <Text style={styles.secondaryBtnText} numberOfLines={1}>
                        {a.status === 'APROVADO'
                          ? 'Desfazer aprovação'
                          : 'Desfazer conclusão'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              {/* CONFIRMAÇÃO DE REVERSÃO */}
              {confirmando && confirmacao && (
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmText}>
                    {confirmacao.novoStatus === 'PENDENTE'
                      ? 'Voltar esta doação para Pendente?'
                      : 'Voltar esta doação para Aprovado?'}
                  </Text>

                  <View style={styles.confirmActions}>
                    <Pressable
                      style={styles.cancelButton}
                      onPress={() => setConfirmacao(null)}
                    >
                      <Text style={styles.cancelButtonText}>Cancelar</Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.confirmButton,
                        processandoId !== null && styles.disabled,
                      ]}
                      disabled={processandoId !== null}
                      onPress={() =>
                        void mudarStatus(a, confirmacao.novoStatus, true)
                      }
                    >
                      <Text style={styles.confirmButtonText}>
                        Sim, reverter
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          );
        })
      ) : null}

      <Text style={styles.footer}>EcoLog · Plataforma sustentável</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 48,
    paddingBottom: 36,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.background,
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  back: {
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
    color: C.text,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: C.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  kpiCard: {
    flexGrow: 1,
    minWidth: '18%',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  kpiCardPrimary: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  kpiNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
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
    width: '100%',
    backgroundColor: C.surface,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 46,
    gap: 8,
    overflow: 'hidden',
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: C.text,
    fontSize: 13,
  },
  filters: {
    flexDirection: 'row',
    gap: 7,
    paddingVertical: 12,
  },
  chip: {
    borderColor: C.border,
    borderWidth: 1,
    backgroundColor: C.surface,
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  chipSelected: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  chipText: {
    color: C.text,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  resultsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
  },
  resultsTitle: {
    color: C.text,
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
  card: {
    width: '100%',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderLeftWidth: 4,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  cardId: {
    color: GREEN,
    fontSize: 12,
    fontWeight: '800',
    backgroundColor: '#E7F3EB',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    flexShrink: 0,
  },
  cardTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
    minWidth: 0,
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 12,
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  metaGrid: {
    gap: 6,
    paddingTop: 2,
  },
  metaRowSplit: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: C.textSecondary,
    fontSize: 12.5,
    flex: 1,
    minWidth: 0,
  },
  avisoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
  },
  avisoText: {
    color: '#166534',
    fontWeight: '700',
    fontSize: 12,
    flex: 1,
  },
  avisoErroBox: {
    backgroundColor: '#FEE2E2',
  },
  avisoErroText: {
    color: '#991B1B',
  },
  cardActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    width: '100%',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  primaryBtn: {
    flexGrow: 1,
    minWidth: 105,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: GREEN,
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  secondaryBtn: {
    flexGrow: 1,
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: C.background,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  secondaryBtnText: {
    color: C.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
  confirmBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
  },
  confirmText: {
    color: '#92400E',
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 10,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
  },
  cancelButtonText: {
    color: C.text,
    fontSize: 12,
    fontWeight: '700',
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: GREEN,
    borderRadius: 8,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  empty: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
  },
  emptyTitle: {
    color: C.text,
    fontWeight: '800',
    fontSize: 15,
  },
  emptySub: {
    color: C.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  errorText: {
    color: '#991B1B',
    marginBottom: 8,
    fontSize: 13,
  },
  retryText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: '800',
  },
  footer: {
    color: C.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 28,
  },
});