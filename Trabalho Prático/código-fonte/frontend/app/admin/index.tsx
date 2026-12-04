import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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

type Usuario = {
  id: number | string;
  nome?: string | null;
  email?: string | null;
  tipo_perfil?: string | null;
  status_homologacao?: string | null;
};

type AtividadeRecente = {
  id: number;
  acao: string;
  descricao: string | null;
  data_hora: string;
};

const GREEN = EcoLogTheme.colors.primary;

function formatarAcaoCurta(acao: string) {
  return acao
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^./, (letra) => letra.toUpperCase());
}

function formatarDataBrasilia(data: string): string {
  if (!data) return '';

  const possuiFuso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(data.trim());
  const isoNormalizado = possuiFuso
    ? data.trim()
    : `${data.trim().replace(' ', 'T')}Z`;

  const dt = new Date(isoNormalizado);
  if (Number.isNaN(dt.getTime())) return data;

  const partes = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dt);

  const get = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value ?? '';

  return `${get('day')}/${get('month')} às ${get('hour')}:${get('minute')}`;
}

function obterVisualAtividade(acao: string): {
  icone: keyof typeof Ionicons.glyphMap;
  cor: string;
  fundo: string;
} {
  const texto = acao.toLowerCase();
  if (texto.includes('homologar') || texto.includes('aprovar')) {
    return {
      icone: 'checkmark-circle-outline',
      cor: '#15803D',
      fundo: '#F0FDF4',
    };
  }
  if (
    texto.includes('rejeitar') ||
    texto.includes('excluir') ||
    texto.includes('cancelar')
  ) {
    return {
      icone: 'close-circle-outline',
      cor: '#DC2626',
      fundo: '#FEF2F2',
    };
  }
  if (texto.includes('editar')) {
    return {
      icone: 'create-outline',
      cor: '#0284C7',
      fundo: '#F0F9FF',
    };
  }
  if (texto.includes('criar') || texto.includes('cadastrar')) {
    return {
      icone: 'add-circle-outline',
      cor: '#15803D',
      fundo: '#ECFDF5',
    };
  }
  return {
    icone: 'document-text-outline',
    cor: '#475569',
    fundo: '#F8FAFC',
  };
}

export default function AdminHome() {
  const auth = useAuth() as any;
  const usuario = auth.usuario || auth.user;
  const token = auth.token;
  const loading = auth.loading ?? auth.isLoading ?? false;
  const logout = auth.logout || auth.signOut;
  const router = useRouter();

  const [pontos, setPontos] = useState<Ponto[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [atividadesRecentes, setAtividadesRecentes] = useState<
    AtividadeRecente[]
  >([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregarDados = useCallback(async () => {
    if (!usuario && !token) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro('');

    try {
      const [respostaPontos, respostaUsuarios, respostaHistorico] =
        await Promise.all([
          api.get<Ponto[]>('/admin/pontos'),
          api.get<Usuario[]>('/admin/usuarios'),
          api
            .get<{ atividades: AtividadeRecente[] }>('/admin/historico', {
              params: {
                perfil: 'ADMINISTRADOR',
                pagina: 1,
                limite: 3,
              },
            })
            .catch(() => ({ data: { atividades: [] } })),
        ]);

      const dadosPontos = respostaPontos.data;
      const dadosUsuarios = respostaUsuarios.data;

      if (
        !Array.isArray(dadosPontos) ||
        !Array.isArray(dadosUsuarios)
      ) {
        throw new Error(
          'A API retornou um formato inesperado.'
        );
      }

      setPontos(dadosPontos);
      setUsuarios(dadosUsuarios);
      setAtividadesRecentes(
        Array.isArray(respostaHistorico?.data?.atividades)
          ? respostaHistorico.data.atividades.slice(0, 3)
          : []
      );
    } catch (erroAPI) {
      setErro(
        erroAPI instanceof Error
          ? erroAPI.message
          : 'Não foi possível carregar a visão geral.'
      );
    } finally {
      setCarregando(false);
    }
  }, [token]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color={GREEN}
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

  const primeiroNome = usuario.nome
    ? String(usuario.nome).split(' ')[0]
    : 'Administrador';

  const totalPontos = pontos.length;

  const usuariosHomologados = usuarios.filter(
    (item) => item.status_homologacao === 'HOMOLOGADO'
  ).length;

  const usuariosPendentes = usuarios.filter(
    (item) => item.status_homologacao === 'PENDENTE'
  ).length;

  const pontosPendentes = pontos.filter(
    (ponto) => ponto.status_homologacao === 'PENDENTE'
  ).length;

  const totalPendencias = usuariosPendentes + pontosPendentes;

  const atalhosGestao: {
    titulo: string;
    subtitulo: string;
    icone: keyof typeof Ionicons.glyphMap;
    rota: string;
    badge?: number;
  }[] = [
    {
      titulo: 'Homologação',
      subtitulo: 'Aprovar cadastros',
      icone: 'checkmark-circle-outline',
      rota: '/admin/homologacao',
      badge: totalPendencias > 0 ? totalPendencias : undefined,
    },
    {
      titulo: 'Pontos de Coleta',
      subtitulo: 'Gerenciar locais',
      icone: 'location-outline',
      rota: '/admin/pontos',
    },
    {
      titulo: 'Usuários',
      subtitulo: 'Perfis e acessos',
      icone: 'people-outline',
      rota: '/admin/usuarios',
    },
    {
      titulo: 'Doações',
      subtitulo: 'Acompanhar entregas',
      icone: 'repeat-outline',
      rota: '/admin/doacoes',
    },
    {
      titulo: 'Conteúdos',
      subtitulo: 'Educação ambiental',
      icone: 'book-outline',
      rota: '/admin/conteudos',
    },
    {
      titulo: 'Histórico',
      subtitulo: 'Logs de auditoria',
      icone: 'time-outline',
      rota: '/admin/historico',
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.mainWrapper}>
          {/* CABEÇALHO NO PADRÃO DA HOME */}
          <LinearGradient
            colors={['#1F7C46', '#268E52']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <View pointerEvents="none" style={styles.headerCircleTop} />
            <View pointerEvents="none" style={styles.headerCircleBottom} />

            <View style={styles.headerRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.headerSaudacao}>Painel Administrativo</Text>
                <Text style={styles.headerNome} numberOfLines={1}>
                  Olá, {primeiroNome}! 👋
                </Text>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                style={styles.logoutBtn}
                onPress={() => void logout()}
                activeOpacity={0.8}
              >
                <Ionicons name="log-out-outline" size={16} color="#FFFFFF" />
                <Text style={styles.logoutBtnTexto}>Sair</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          <View style={styles.bodyWrapper}>
            {/* HERO DE VISÃO GERAL */}
            <View style={styles.dashboardHero}>
              <Text style={styles.heroEyebrow}>VISÃO GERAL DA PLATAFORMA</Text>
              <Text style={styles.heroTitle}>Gestão EcoLog em tempo real</Text>
              <Text style={styles.heroDescription}>
                Acompanhe os pontos de coleta e os usuários cadastrados na plataforma.
              </Text>

              {carregando ? (
                <ActivityIndicator color="#FFFFFF" style={{ marginVertical: 14 }} />
              ) : (
                <View style={styles.metricsRow}>
                  <TouchableOpacity
                    style={styles.metricCard}
                    onPress={() => router.push('/admin/pontos')}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.metricNumber}>{totalPontos}</Text>
                    <Text style={styles.metricLabel}>Pontos</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.metricCard}
                    onPress={() => router.push('/admin/usuarios')}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.metricNumber}>{usuariosHomologados}</Text>
                    <Text style={styles.metricLabel}>Homologados</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.metricCard,
                      totalPendencias > 0 && styles.metricCardAlerta,
                    ]}
                    onPress={() => router.push('/admin/homologacao')}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.metricNumber,
                        totalPendencias > 0 && { color: '#B45309' },
                      ]}
                    >
                      {totalPendencias}
                    </Text>
                    <Text style={styles.metricLabel}>Pendentes</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* BANNER DE AÇÃO PRINCIPAL */}
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.btnAcaoBanner}
              onPress={() => router.push('/admin/novo-ponto')}
              activeOpacity={0.88}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerSubtitulo}>Expansão da Rede</Text>
                <Text style={styles.bannerTitulo}>Cadastrar Novo Ponto</Text>
              </View>

              <View style={styles.bannerPlusCirculo}>
                <Ionicons name="add" size={24} color="#FFFFFF" />
              </View>
            </TouchableOpacity>

            {erro !== '' && (
              <View style={styles.errorCard}>
                <Text style={styles.errorText}>{erro}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void carregarDados()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryText}>Tentar novamente</Text>
                </Pressable>
              </View>
            )}

            {/* DETALHAMENTO DE PENDÊNCIAS CLICÁVEIS */}
            {!carregando && erro === '' && (
              <>
                <View style={styles.secaoHeaderRow}>
                  <Text style={styles.secaoTitulo}>Fila de Aprovação</Text>
                  <TouchableOpacity onPress={() => router.push('/admin/homologacao')}>
                    <Text style={styles.linkVerTodos}>Abrir fila</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.pendenciasRow}>
                  <TouchableOpacity
                    style={[
                      styles.pendenciaCard,
                      usuariosPendentes > 0 && styles.pendenciaCardDestaque,
                    ]}
                    onPress={() => router.push('/admin/homologacao')}
                    activeOpacity={0.85}
                  >
                    <View style={styles.pendenciaTop}>
                      <View
                        style={[
                          styles.pendenciaIconBox,
                          {
                            backgroundColor:
                              usuariosPendentes > 0 ? '#FEF3C7' : '#F0FDF4',
                          },
                        ]}
                      >
                        <Ionicons
                          name="person-add-outline"
                          size={18}
                          color={usuariosPendentes > 0 ? '#D97706' : '#15803D'}
                        />
                      </View>
                      <Text style={styles.pendenciaValor}>{usuariosPendentes}</Text>
                    </View>
                    <Text style={styles.pendenciaLabel}>Usuários pendentes</Text>
                    <Text style={styles.pendenciaHint}>Aguardando homologação</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.pendenciaCard,
                      pontosPendentes > 0 && styles.pendenciaCardDestaque,
                    ]}
                    onPress={() => router.push('/admin/homologacao')}
                    activeOpacity={0.85}
                  >
                    <View style={styles.pendenciaTop}>
                      <View
                        style={[
                          styles.pendenciaIconBox,
                          {
                            backgroundColor:
                              pontosPendentes > 0 ? '#FEF3C7' : '#F0FDF4',
                          },
                        ]}
                      >
                        <Ionicons
                          name="pin-outline"
                          size={18}
                          color={pontosPendentes > 0 ? '#D97706' : '#15803D'}
                        />
                      </View>
                      <Text style={styles.pendenciaValor}>{pontosPendentes}</Text>
                    </View>
                    <Text style={styles.pendenciaLabel}>Pontos pendentes</Text>
                    <Text style={styles.pendenciaHint}>Aguardando análise</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* GRADE DE MÓDULOS ADMINISTRATIVOS */}
            <View style={styles.secaoHeaderRow}>
              <Text style={styles.secaoTitulo}>Módulos de Gestão</Text>
            </View>

            <View style={styles.modulosGrid}>
              {atalhosGestao.map((item) => (
                <TouchableOpacity
                  key={item.rota}
                  accessibilityRole="button"
                  style={styles.moduloCard}
                  onPress={() => router.push(item.rota as any)}
                  activeOpacity={0.82}
                >
                  <View style={styles.moduloHeader}>
                    <View style={styles.moduloIconBox}>
                      <Ionicons name={item.icone} size={20} color="#15803D" />
                    </View>

                    {item.badge !== undefined && (
                      <View style={styles.moduloBadge}>
                        <Text style={styles.moduloBadgeTexto}>{item.badge}</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.moduloTitulo}>{item.titulo}</Text>
                  <Text style={styles.moduloSubtitulo}>{item.subtitulo}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* ATIVIDADE RECENTE */}
            {!carregando && atividadesRecentes.length > 0 && (
              <View style={styles.atividadeSection}>
                <View style={styles.secaoHeaderRow}>
                  <Text style={styles.secaoTitulo}>Atividade Recente</Text>
                  <TouchableOpacity
                    onPress={() => router.push('/admin/historico')}
                  >
                    <Text style={styles.linkVerTodos}>Ver histórico</Text>
                  </TouchableOpacity>
                </View>

                {atividadesRecentes.map((item) => {
                  const visual = obterVisualAtividade(item.acao);

                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.atividadeCard}
                      onPress={() => router.push('/admin/historico')}
                      activeOpacity={0.82}
                    >
                      <View
                        style={[
                          styles.atividadeIconBox,
                          { backgroundColor: visual.fundo },
                        ]}
                      >
                        <Ionicons
                          name={visual.icone}
                          size={20}
                          color={visual.cor}
                        />
                      </View>

                      <View style={styles.atividadeConteudo}>
                        <Text style={styles.atividadeTitulo} numberOfLines={1}>
                          {formatarAcaoCurta(item.acao)}
                        </Text>
                        <Text
                          style={styles.atividadeDescricao}
                          numberOfLines={1}
                        >
                          {item.descricao || 'Ação registrada no sistema.'}
                        </Text>
                      </View>

                      <Text style={styles.atividadeData}>
                        {formatarDataBrasilia(item.data_hora)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Text style={styles.footer}>EcoLog · Plataforma sustentável</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7FAF7',
  },
  container: {
    flex: 1,
    backgroundColor: '#F7FAF7',
  },
  scrollContent: {
    paddingBottom: 36,
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 54 : 36,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    position: 'relative',
    overflow: 'hidden',
  },
  headerCircleTop: {
    position: 'absolute',
    top: -20,
    right: 20,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerCircleBottom: {
    position: 'absolute',
    top: 20,
    right: -30,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerSaudacao: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '600',
  },
  headerNome: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    flexShrink: 0,
  },
  logoutBtnTexto: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  bodyWrapper: {
    paddingHorizontal: 18,
    marginTop: 18,
  },
  dashboardHero: {
    backgroundColor: '#176C47',
    borderRadius: 22,
    padding: 20,
    marginBottom: 14,
  },
  heroEyebrow: {
    color: '#B6E8CA',
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '900',
    marginBottom: 6,
  },
  heroDescription: {
    color: '#E0F2E8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  metricCardAlerta: {
    backgroundColor: '#FFFBEB',
  },
  metricNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: '#176C47',
  },
  metricLabel: {
    fontSize: 10.5,
    color: '#50675A',
    textAlign: 'center',
    marginTop: 3,
    fontWeight: '700',
  },
  btnAcaoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#268E52',
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  bannerSubtitulo: {
    fontSize: 11,
    color: '#D1FAE5',
    fontWeight: '600',
  },
  bannerTitulo: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  bannerPlusCirculo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secaoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  secaoTitulo: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  linkVerTodos: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  pendenciasRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  pendenciaCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 13,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
  },
  pendenciaCardDestaque: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFDF7',
  },
  pendenciaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  pendenciaIconBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendenciaValor: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1E293B',
  },
  pendenciaLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  pendenciaHint: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 14,
  },
  modulosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 22,
  },
  moduloCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
  },
  moduloHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  moduloIconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduloBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  moduloBadgeTexto: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  moduloTitulo: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
  },
  moduloSubtitulo: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  atividadeSection: {
    marginBottom: 14,
  },
  atividadeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    gap: 12,
  },
  atividadeIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  atividadeConteudo: {
    flex: 1,
    minWidth: 0,
  },
  atividadeTitulo: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  atividadeDescricao: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  atividadeData: {
    fontSize: 10.5,
    color: '#94A3B8',
    fontWeight: '600',
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    padding: 15,
    marginBottom: 16,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    lineHeight: 19,
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  retryText: {
    color: '#991B1B',
    fontWeight: '700',
  },
  footer: {
    color: '#94A3B8',
    textAlign: 'center',
    fontSize: 11,
    marginTop: 4,
  },
});