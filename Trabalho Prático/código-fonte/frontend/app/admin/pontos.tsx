import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';

type Ponto = {
  id: number;
  nome: string;
  tipo_entidade: string;
  endereco: string;
  capacidade_recebimento: number;
  status_homologacao: string;
  materiais: string[] | string | null;
};

type Filtro = 'TODOS' | 'PENDENTE' | 'HOMOLOGADO' | 'REJEITADO';

const C = EcoLogTheme.colors;
const GREEN = C.primary;
const DARK = C.text;

const FILTROS: { label: string; value: Filtro }[] = [
  { label: 'Todos', value: 'TODOS' },
  { label: 'Pendentes', value: 'PENDENTE' },
  { label: 'Homologados', value: 'HOMOLOGADO' },
  { label: 'Rejeitados', value: 'REJEITADO' },
];

function nomeStatus(status: string) {
  switch (status) {
    case 'HOMOLOGADO':
      return 'Homologado';
    case 'PENDENTE':
      return 'Pendente';
    case 'REJEITADO':
      return 'Rejeitado';
    default:
      return status || 'Não informado';
  }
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

export default function AdminPontos() {
  const { usuario, token, loading } = useAuth();
  const [pontos, setPontos] = useState<Ponto[]>([]);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('TODOS');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [pontoParaExcluir, setPontoParaExcluir] = useState<Ponto | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [mensagemExclusao, setMensagemExclusao] = useState('');

  const carregarPontos = useCallback(async () => {
    if (!token) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro('');

    try {
      const resposta = await api.get<Ponto[]>('/admin/pontos');
      const dados = resposta.data;
      setPontos(Array.isArray(dados) ? dados : []);
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : 'Não foi possível carregar os pontos.',
      );
    } finally {
      setCarregando(false);
    }
  }, [token]);

  async function excluirPonto() {
    if (!pontoParaExcluir || !token || excluindo) return;

    setExcluindo(true);
    setMensagemExclusao('');
    try {
      await api.delete(`/admin/pontos/${pontoParaExcluir.id}`);
      setPontoParaExcluir(null);
      setPontos((anteriores) =>
        anteriores.filter((ponto) => ponto.id !== pontoParaExcluir.id),
      );
      setMensagemExclusao(`Ponto "${pontoParaExcluir.nome}" excluído com sucesso.`);
    } catch (e) {
      setMensagemExclusao(
        e instanceof Error ? e.message : 'Não foi possível excluir o ponto.',
      );
    } finally {
      setExcluindo(false);
    }
  }

  useEffect(() => {
    void carregarPontos();
  }, [carregarPontos]);

  const resumo = useMemo(() => {
    return {
      total: pontos.length,
      homologados: pontos.filter((p) => p.status_homologacao === 'HOMOLOGADO').length,
      pendentes: pontos.filter((p) => p.status_homologacao === 'PENDENTE').length,
      rejeitados: pontos.filter((p) => p.status_homologacao === 'REJEITADO').length,
    };
  }, [pontos]);

  const pontosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');

    return pontos.filter((ponto) => {
      const correspondeStatus =
        filtro === 'TODOS' || ponto.status_homologacao === filtro;

      const correspondeBusca =
        ponto.nome?.toLocaleLowerCase('pt-BR').includes(termo) ||
        ponto.endereco?.toLocaleLowerCase('pt-BR').includes(termo) ||
        ponto.tipo_entidade?.toLocaleLowerCase('pt-BR').includes(termo) ||
        String(ponto.id).includes(termo);

      return correspondeStatus && correspondeBusca;
    });
  }, [pontos, busca, filtro]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator style={styles.loading} color={GREEN} size="large" />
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
      <Stack.Screen options={{ title: 'Pontos de coleta' }} />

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
          onPress={() => void carregarPontos()}
          disabled={carregando}
          style={styles.refreshBtn}
        >
          <Ionicons name="refresh" size={14} color={GREEN} />
          <Text style={styles.refreshBtnText}>Atualizar</Text>
        </Pressable>
      </View>

      {/* CABEÇALHO */}
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>REDE DE COLETA</Text>
        <Text style={styles.title}>Pontos de coleta</Text>
        <Text style={styles.subtitle}>
          Consulte os pontos cadastrados e filtre por nome, endereço ou status.
        </Text>
      </View>

      {/* INDICADORES COMPACTOS */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, styles.kpiCardPrimary]}>
          <Text style={styles.kpiNumberPrimary}>{resumo.total}</Text>
          <Text style={styles.kpiLabelPrimary}>Total</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#166534' }]}>
            {resumo.homologados}
          </Text>
          <Text style={styles.kpiLabel}>Ativos</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#D97706' }]}>
            {resumo.pendentes}
          </Text>
          <Text style={styles.kpiLabel}>Pendentes</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#DC2626' }]}>
            {resumo.rejeitados}
          </Text>
          <Text style={styles.kpiLabel}>Rejeitados</Text>
        </View>
      </View>

      {/* BUSCA */}
      <View style={styles.searchWrapper}>
        <Ionicons name="search" size={17} color={C.textSecondary} />
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar por nome, endereço ou tipo..."
          placeholderTextColor={C.textSecondary}
          accessibilityLabel="Buscar pontos"
          style={styles.searchInput}
          returnKeyType="search"
          autoCapitalize="none"
        />
        {busca.length > 0 && (
          <Pressable onPress={() => setBusca('')}>
            <Ionicons name="close-circle" size={17} color={C.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* FILTRO POR STATUS */}
      <Text style={styles.filterTitle}>Status de homologação</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {FILTROS.map((item) => {
          const selecionado = filtro === item.value;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: selecionado }}
              onPress={() => setFiltro(item.value)}
              style={[styles.filter, selecionado && styles.filterSelected]}
            >
              <Text
                style={[
                  styles.filterText,
                  selecionado && styles.filterTextSelected,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* CABEÇALHO DE RESULTADOS */}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsTitle}>Locais cadastrados</Text>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>
            {pontosFiltrados.length}{' '}
            {pontosFiltrados.length === 1 ? 'ponto' : 'pontos'}
          </Text>
        </View>
      </View>

      {mensagemExclusao && !pontoParaExcluir ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={16} color="#166534" />
          <Text style={styles.successText}>{mensagemExclusao}</Text>
        </View>
      ) : null}

      {carregando ? (
        <ActivityIndicator color={GREEN} size="large" style={styles.loadingData} />
      ) : erro ? (
        <View style={styles.messageCard}>
          <Text style={styles.errorText}>{erro}</Text>
          <Pressable onPress={() => void carregarPontos()} style={styles.action}>
            <Text style={styles.actionText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : pontosFiltrados.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons
            name="location-outline"
            size={32}
            color={C.textSecondary}
            style={{ marginBottom: 8 }}
          />
          <Text style={styles.emptyTitle}>Nenhum ponto encontrado</Text>
          <Text style={styles.emptyText}>
            Tente mudar a busca ou selecionar outro status.
          </Text>
        </View>
      ) : (
        pontosFiltrados.map((ponto) => {
          const st = estiloStatus(ponto.status_homologacao);
          const materiaisTexto =
            ponto.materiais != null
              ? Array.isArray(ponto.materiais)
                ? ponto.materiais.join(', ')
                : ponto.materiais
              : null;

          return (
            <View key={ponto.id} style={styles.pointCard}>
              {/* TOPO DO CARD */}
              <View style={styles.pointTop}>
                <View style={styles.pointIconBox}>
                  <Ionicons name="location" size={19} color={GREEN} />
                </View>

                <View style={styles.pointInfo}>
                  <View style={styles.nameRow}>
                    <Text style={styles.pointName} numberOfLines={2}>
                      {ponto.nome}
                    </Text>
                    <Text style={styles.idBadge}>#{ponto.id}</Text>
                  </View>

                  <View style={styles.badgesRow}>
                    <View style={styles.typePill}>
                      <Text style={styles.typePillText}>
                        {(ponto.tipo_entidade || 'Não informado').replace(/_/g, ' ')}
                      </Text>
                    </View>

                    <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                      <View
                        style={[styles.statusDot, { backgroundColor: st.dot }]}
                      />
                      <Text style={[styles.statusText, { color: st.text }]}>
                        {nomeStatus(ponto.status_homologacao)}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* DETALHES DO PONTO */}
              <View style={styles.detailsBox}>
                <View style={styles.detailRow}>
                  <Ionicons
                    name="navigate-outline"
                    size={14}
                    color={C.textSecondary}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={styles.address}>{ponto.endereco}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons
                    name="cube-outline"
                    size={14}
                    color={C.textSecondary}
                  />
                  <Text style={styles.detail}>
                    Capacidade:{' '}
                    <Text style={styles.detailStrong}>
                      {Number(ponto.capacidade_recebimento ?? 0).toLocaleString('pt-BR')} kg
                    </Text>
                  </Text>
                </View>

                {materiaisTexto ? (
                  <View style={styles.detailRow}>
                    <Ionicons
                      name="leaf-outline"
                      size={14}
                      color={C.textSecondary}
                      style={{ marginTop: 2 }}
                    />
                    <Text style={styles.detail}>
                      Materiais: <Text style={styles.detailStrong}>{materiaisTexto}</Text>
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* AÇÕES COMPACTAS LADO A LADO */}
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/admin/editar-ponto',
                      params: { id: String(ponto.id) },
                    })
                  }
                  style={[styles.actionButton, styles.editButton]}
                >
                  <Ionicons name="create-outline" size={14} color={GREEN} />
                  <Text style={styles.editButtonText}>Editar ponto</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setMensagemExclusao('');
                    setPontoParaExcluir(ponto);
                  }}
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
            </View>
          );
        })
      )}

      <Modal
        visible={pontoParaExcluir !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!excluindo) setPontoParaExcluir(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Excluir ponto de coleta?</Text>
            <Text style={styles.modalDescription}>
              Deseja realmente excluir "{pontoParaExcluir?.nome}"? Esta ação não pode ser desfeita.
            </Text>
            {mensagemExclusao ? (
              <Text style={styles.modalError}>{mensagemExclusao}</Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                disabled={excluindo}
                onPress={() => {
                  setPontoParaExcluir(null);
                  setMensagemExclusao('');
                }}
                style={styles.modalCancel}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                disabled={excluindo}
                onPress={() => void excluirPonto()}
                style={[styles.modalDelete, excluindo && styles.disabledButton]}
              >
                {excluindo ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalDeleteText}>Confirmar exclusão</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Text style={styles.footer}>EcoLog · Plataforma sustentável</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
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
  filter: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  filterSelected: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  filterText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  resultsHeader: {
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
  pointCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  pointTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  pointIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E7F3EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointInfo: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  pointName: {
    color: DARK,
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
    lineHeight: 20,
  },
  idBadge: {
    color: C.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 7,
  },
  typePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typePillText: {
    color: '#334155',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailsBox: {
    marginTop: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  address: {
    color: C.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  detail: {
    color: C.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  detailStrong: {
    color: DARK,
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
  messageCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 16,
    marginTop: 4,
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
    fontSize: 15,
    fontWeight: '800',
  },
  emptyText: {
    color: C.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 4,
  },
  errorText: {
    color: C.dangerText,
    fontSize: 13,
    lineHeight: 20,
  },
  action: {
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  actionText: {
    color: GREEN,
    fontWeight: '700',
  },
  loadingData: {
    marginVertical: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 22,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  modalTitle: {
    color: DARK,
    fontSize: 20,
    fontWeight: '800',
  },
  modalDescription: {
    color: DARK,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  modalError: {
    color: '#C62828',
    fontSize: 13,
    marginTop: 12,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  modalCancel: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    color: DARK,
    fontWeight: '700',
    fontSize: 13,
  },
  modalDelete: {
    flex: 1,
    backgroundColor: '#C62828',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDeleteText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.6,
  },
  footer: {
    color: C.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 28,
  },
});