import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect, Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';
import { mensagemDaApi } from '../../src/services/erros';

type Pendente = {
  id: number;
  nome?: string | null;
  email?: string | null;
  endereco?: string | null;
  tipo_entidade?: string | null;
  tipo_perfil?: string | null;
  status_homologacao?: string | null;
};

type Pendencias = {
  usuarios: Pendente[];
  pontos: Pendente[];
};

type Tipo = 'usuarios' | 'pontos';
type Decisao = 'HOMOLOGADO' | 'REJEITADO';

type Confirmacao = {
  tipo: Tipo;
  id: number;
  status: Decisao;
} | null;

type Mensagem = {
  chave: string;
  texto: string;
  erro: boolean;
} | null;

const C = EcoLogTheme.colors;
const GREEN = C.primary;
const DARK = C.text;

function formatarRotulo(valor?: string | null): string {
  if (!valor) return 'Não informado';
  if (valor === 'CIDADAO') return 'Cidadão';
  if (valor === 'GESTOR') return 'Gestor';
  if (valor === 'ADMINISTRADOR') return 'Administrador';
  return valor.replace(/_/g, ' ');
}

export default function Homologacao() {
  const router = useRouter();
  const { usuario, token, loading } = useAuth();

  const [dados, setDados] = useState<Pendencias>({
    usuarios: [],
    pontos: [],
  });

  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao>(null);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [erroLista, setErroLista] = useState('');

  const carregar = useCallback(async () => {
    if (!token) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErroLista('');

    try {
      const { data: resposta } = await api.get<Pendencias>('/admin/pendentes');

      setDados({
        usuarios: Array.isArray(resposta?.usuarios)
          ? resposta.usuarios
          : [],
        pontos: Array.isArray(resposta?.pontos)
          ? resposta.pontos
          : [],
      });
    } catch (e) {
      setErroLista(
        mensagemDaApi(e, 'Erro ao carregar pendências.')
      );
    } finally {
      setCarregando(false);
    }
  }, [token]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function solicitarConfirmacao(
    tipo: Tipo,
    id: number,
    status: Decisao,
  ) {
    if (processando) return;

    setMensagem(null);
    setConfirmacao({ tipo, id, status });
  }

  async function decidir(
    tipo: Tipo,
    id: number,
    status: Decisao,
  ) {
    if (!token || processando) return;

    const chave = `${tipo}-${id}`;

    setProcessando(chave);
    setConfirmacao(null);
    setMensagem(null);

    try {
      await api.patch(`/admin/${tipo}/${id}/homologacao`, { status });

      // Remove imediatamente o cadastro aprovado/rejeitado da lista.
      setDados((anterior) => ({
        ...anterior,
        [tipo]: anterior[tipo].filter((item) => item.id !== id),
      }));

      setMensagem({
        chave,
        texto:
          status === 'HOMOLOGADO'
            ? 'Cadastro aprovado com sucesso.'
            : 'Cadastro rejeitado com sucesso.',
        erro: false,
      });

      // Sincroniza a lista com o backend.
      await carregar();
    } catch (e) {
      setMensagem({
        chave,
        texto:
          mensagemDaApi(e, 'Não foi possível salvar a decisão.'),
        erro: true,
      });
    } finally {
      setProcessando(null);
    }
  }

  function secao(
    titulo: string,
    tipo: Tipo,
    itens: Pendente[],
  ) {
    const ehUsuario = tipo === 'usuarios';

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{titulo}</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>
              {itens.length} {itens.length === 1 ? 'pendente' : 'pendentes'}
            </Text>
          </View>
        </View>

        {itens.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name={ehUsuario ? 'people-outline' : 'location-outline'}
              size={28}
              color={C.textSecondary}
              style={{ marginBottom: 6 }}
            />
            <Text style={styles.emptyTitle}>
              Nenhuma pendência nesta categoria
            </Text>
            <Text style={styles.emptySub}>
              {ehUsuario
                ? 'Todos os cadastros de usuários já foram analisados.'
                : 'Todos os pontos de coleta já foram analisados.'}
            </Text>
          </View>
        ) : (
          itens.map((item) => {
            const chave = `${tipo}-${item.id}`;
            const ocupado = processando !== null;

            const confirmacaoAtual =
              confirmacao?.tipo === tipo &&
              confirmacao.id === item.id
                ? confirmacao
                : null;

            const mensagemAtual =
              mensagem?.chave === chave ? mensagem : null;

            return (
              <View key={chave} style={styles.card}>
                {/* TOPO DO CARD */}
                <View style={styles.cardTopRow}>
                  <View style={styles.avatarBox}>
                    <Ionicons
                      name={ehUsuario ? 'person-outline' : 'location-outline'}
                      size={19}
                      color={GREEN}
                    />
                  </View>

                  <View style={styles.cardInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name} numberOfLines={2}>
                        {item.nome || `Cadastro #${item.id}`}
                      </Text>
                      <Text style={styles.idBadge}>#{item.id}</Text>
                    </View>

                    {!!item.email && (
                      <Text style={styles.detail} numberOfLines={1}>
                        {item.email}
                      </Text>
                    )}

                    {!!item.endereco && (
                      <View style={styles.metaRow}>
                        <Ionicons
                          name="navigate-outline"
                          size={13}
                          color={C.textSecondary}
                          style={{ marginTop: 2 }}
                        />
                        <Text style={styles.detailFlex}>{item.endereco}</Text>
                      </View>
                    )}

                    <View style={styles.badgesRow}>
                      {!!item.tipo_perfil && (
                        <View style={styles.typePill}>
                          <Text style={styles.typePillText}>
                            {formatarRotulo(item.tipo_perfil)}
                          </Text>
                        </View>
                      )}

                      {!!item.tipo_entidade && (
                        <View style={styles.typePill}>
                          <Text style={styles.typePillText}>
                            {formatarRotulo(item.tipo_entidade)}
                          </Text>
                        </View>
                      )}

                      <View style={styles.pendingPill}>
                        <View style={styles.pendingDot} />
                        <Text style={styles.pendingPillText}>Pendente</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* BOTÕES DE DECISÃO */}
                {!confirmacaoAtual && (
                  <View style={styles.actions}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={ocupado}
                      style={[
                        styles.button,
                        styles.approve,
                        ocupado && styles.disabled,
                      ]}
                      onPress={() =>
                        solicitarConfirmacao(
                          tipo,
                          item.id,
                          'HOMOLOGADO',
                        )
                      }
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={15}
                        color="#FFFFFF"
                      />
                      <Text style={styles.buttonText}>
                        {processando === chave ? 'Salvando...' : 'Aprovar'}
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      disabled={ocupado}
                      style={[
                        styles.button,
                        styles.reject,
                        ocupado && styles.disabled,
                      ]}
                      onPress={() =>
                        solicitarConfirmacao(
                          tipo,
                          item.id,
                          'REJEITADO',
                        )
                      }
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={15}
                        color={C.dangerText}
                      />
                      <Text style={styles.rejectText}>Rejeitar</Text>
                    </Pressable>
                  </View>
                )}

                {/* CAIXA DE CONFIRMAÇÃO */}
                {confirmacaoAtual && (
                  <View
                    style={[
                      styles.confirmBox,
                      confirmacaoAtual.status === 'REJEITADO' &&
                        styles.confirmBoxReject,
                    ]}
                  >
                    <Text style={styles.confirmTitle}>
                      {confirmacaoAtual.status === 'HOMOLOGADO'
                        ? 'Confirmar aprovação'
                        : 'Confirmar rejeição'}
                    </Text>

                    <Text style={styles.confirmText}>
                      Deseja{' '}
                      {confirmacaoAtual.status === 'HOMOLOGADO'
                        ? 'aprovar'
                        : 'rejeitar'}{' '}
                      {item.nome ||
                        item.email ||
                        `cadastro #${item.id}`}?
                    </Text>

                    <View style={styles.confirmActions}>
                      <Pressable
                        accessibilityRole="button"
                        style={[styles.button, styles.cancel]}
                        onPress={() => setConfirmacao(null)}
                      >
                        <Text style={styles.cancelText}>Cancelar</Text>
                      </Pressable>

                      <Pressable
                        accessibilityRole="button"
                        style={[
                          styles.button,
                          confirmacaoAtual.status === 'HOMOLOGADO'
                            ? styles.approve
                            : styles.rejectSolid,
                        ]}
                        onPress={() =>
                          void decidir(
                            tipo,
                            item.id,
                            confirmacaoAtual.status,
                          )
                        }
                      >
                        <Text style={styles.buttonText}>Confirmar</Text>
                      </Pressable>
                    </View>
                  </View>
                )}

                {mensagemAtual && (
                  <View
                    style={[
                      styles.feedbackBanner,
                      mensagemAtual.erro && styles.feedbackBannerError,
                    ]}
                  >
                    <Ionicons
                      name={
                        mensagemAtual.erro ? 'alert-circle' : 'checkmark-circle'
                      }
                      size={15}
                      color={mensagemAtual.erro ? C.dangerText : '#166534'}
                    />
                    <Text
                      style={
                        mensagemAtual.erro ? styles.errorText : styles.noticeText
                      }
                    >
                      {mensagemAtual.texto}
                    </Text>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={GREEN} size="large" />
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

  const totalPendentes = dados.usuarios.length + dados.pontos.length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={{ title: 'Homologação' }} />

      {/* TOP BAR */}
      <View style={styles.topNav}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/admin')}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={16} color={GREEN} />
          <Text style={styles.backText}>Painel Admin</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setConfirmacao(null);
            setMensagem(null);
            void carregar();
          }}
          disabled={carregando || processando !== null}
          style={styles.refreshBtn}
        >
          <Ionicons name="refresh" size={14} color={GREEN} />
          <Text style={styles.refreshBtnText}>
            {carregando ? 'Atualizando...' : 'Atualizar'}
          </Text>
        </Pressable>
      </View>

      {/* CABEÇALHO */}
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>FILA DE APROVAÇÃO</Text>
        <Text style={styles.title}>Homologação</Text>
        <Text style={styles.subtitle}>
          Analise e aprove usuários e pontos de coleta aguardando liberação.
        </Text>
      </View>

      {/* INDICADORES COMPACTOS */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, styles.kpiCardPrimary]}>
          <Text style={styles.kpiNumberPrimary}>{totalPendentes}</Text>
          <Text style={styles.kpiLabelPrimary}>Total na fila</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#D97706' }]}>
            {dados.usuarios.length}
          </Text>
          <Text style={styles.kpiLabel}>Usuários</Text>
        </View>

        <View style={styles.kpiCard}>
          <Text style={[styles.kpiNumber, { color: '#0284C7' }]}>
            {dados.pontos.length}
          </Text>
          <Text style={styles.kpiLabel}>Pontos</Text>
        </View>
      </View>

      {!!erroLista && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color={C.dangerText} />
          <Text style={styles.errorText}>{erroLista}</Text>
        </View>
      )}

      {mensagem && !mensagem.erro && (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={16} color="#166534" />
          <Text style={styles.noticeText}>{mensagem.texto}</Text>
        </View>
      )}

      {carregando ? (
        <ActivityIndicator
          size="large"
          color={GREEN}
          style={styles.spinner}
        />
      ) : (
        <>
          {secao(
            'Usuários pendentes',
            'usuarios',
            dados.usuarios,
          )}

          {secao(
            'Pontos pendentes',
            'pontos',
            dados.pontos,
          )}
        </>
      )}

      <Text style={styles.footer}>EcoLog · Plataforma sustentável</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
  content: {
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
    marginBottom: 18,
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
  spinner: {
    marginTop: 32,
  },
  section: {
    marginTop: 10,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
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
  emptyBox: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    color: DARK,
    fontWeight: '800',
    fontSize: 14,
  },
  emptySub: {
    color: C.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  card: {
    backgroundColor: C.surface,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatarBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E7F3EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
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
  detail: {
    color: C.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginTop: 4,
  },
  detailFlex: {
    color: C.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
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
  pendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F59E0B',
  },
  pendingPillText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  approve: {
    backgroundColor: GREEN,
  },
  reject: {
    backgroundColor: '#FEE2E2',
  },
  rejectSolid: {
    backgroundColor: C.dangerText,
  },
  rejectText: {
    color: C.dangerText,
    fontSize: 12.5,
    fontWeight: '700',
  },
  cancel: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  cancelText: {
    color: DARK,
    fontSize: 12.5,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
  },
  feedbackBannerError: {
    backgroundColor: '#FEE2E2',
  },
  errorText: {
    color: C.dangerText,
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  noticeText: {
    color: '#166534',
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
  },
  confirmBox: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    borderWidth: 1,
    borderRadius: 11,
    padding: 12,
    marginTop: 12,
  },
  confirmBoxReject: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  confirmTitle: {
    color: DARK,
    fontSize: 14,
    fontWeight: '800',
  },
  confirmText: {
    color: C.textSecondary,
    fontSize: 12.5,
    marginTop: 4,
    lineHeight: 18,
  },
  footer: {
    color: C.textSecondary,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 28,
  },
});