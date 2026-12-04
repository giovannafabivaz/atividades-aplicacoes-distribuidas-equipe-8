import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';

type PerfilHistorico = 'ADMINISTRADOR' | 'GESTOR';

type Atividade = {
  id: number;
  usuario_id: number | null;
  usuario_nome: string;
  usuario_perfil: string;
  acao: string;
  entidade: string;
  registro_id: string | null;
  descricao: string | null;
  dados_anteriores: Record<string, unknown> | null;
  dados_novos: Record<string, unknown> | null;
  data_hora: string;
};

type RespostaHistorico = {
  perfil: string;
  pagina: number;
  limite: number;
  total: number;
  total_paginas: number;
  atividades: Atividade[];
};

const COLORS = EcoLogTheme.colors;
const PAGE_SIZE = 20;

function formatarAcao(acao: string) {
  return acao
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^./, (letra) => letra.toUpperCase());
}

function obterVisualAcao(acao: string): {
  icone: keyof typeof Ionicons.glyphMap;
  cor: string;
  fundo: string;
} {
  const texto = acao.toLowerCase();
  if (texto.includes('homologar') || texto.includes('aprovar')) {
    return { icone: 'checkmark-circle-outline', cor: '#15803D', fundo: '#F0FDF4' };
  }
  if (texto.includes('rejeitar') || texto.includes('excluir') || texto.includes('cancelar')) {
    return { icone: 'close-circle-outline', cor: '#DC2626', fundo: '#FEF2F2' };
  }
  if (texto.includes('editar')) {
    return { icone: 'create-outline', cor: '#0284C7', fundo: '#F0F9FF' };
  }
  if (texto.includes('criar') || texto.includes('cadastrar')) {
    return { icone: 'add-circle-outline', cor: '#15803D', fundo: '#ECFDF5' };
  }
  return { icone: 'document-text-outline', cor: '#475569', fundo: '#F8FAFC' };
}

function formatarCampo(campo: string) {
  const nomes: Record<string, string> = {
    nome: 'Nome',
    email: 'E-mail',
    ativo: 'Disponibilidade',
    endereco: 'Endereço',
    materiais: 'Materiais',
    tipo_entidade: 'Tipo de entidade',
    capacidade_recebimento: 'Capacidade de recebimento',
    status_homologacao: 'Homologação',
    status: 'Status',
    latitude: 'Latitude',
    longitude: 'Longitude',
    gestor_id: 'ID do gestor',
    ponto_id: 'ID do ponto',
    descricao: 'Descrição',
    tipo_perfil: 'Perfil',
  };

  return nomes[campo] || campo.replace(/_/g, ' ');
}

function formatarValor(valor: unknown): string {
  if (valor === null || valor === undefined) {
    return 'Não informado';
  }
  if (typeof valor === 'boolean') {
    return valor ? 'Sim' : 'Não';
  }
  if (Array.isArray(valor)) {
    return valor.map(formatarValor).join(', ');
  }
  if (typeof valor === 'object') {
    return JSON.stringify(valor);
  }
  return String(valor);
}

function formatarDataBrasilia(data: string): string {
  if (!data) {
    return 'Data não informada';
  }

  const possuiFuso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(data.trim());
  const isoNormalizado = possuiFuso
    ? data.trim()
    : `${data.trim().replace(' ', 'T')}Z`;

  const dt = new Date(isoNormalizado);
  if (Number.isNaN(dt.getTime())) {
    return data;
  }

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

function DetalhesDados({
  titulo,
  dados,
}: {
  titulo: string;
  dados: Record<string, unknown> | null;
}) {
  if (!dados) {
    return null;
  }

  return (
    <View style={styles.dadosGrupo}>
      <Text style={styles.dadosTitulo}>{titulo}</Text>

      {Object.entries(dados).map(([campo, valor]) => (
        <View key={campo} style={styles.dadosLinha}>
          <Text style={styles.dadosCampo}>{formatarCampo(campo)}:</Text>
          <Text style={styles.dadosValor}>{formatarValor(valor)}</Text>
        </View>
      ))}
    </View>
  );
}

export default function HistoricoAdmin() {
  const router = useRouter();
  const { usuario, token, loading } = useAuth();

  const [perfil, setPerfil] = useState<PerfilHistorico>('ADMINISTRADOR');
  const [busca, setBusca] = useState('');
  const [atividades, setAtividades] = useState<Atividade[]>([]);
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [expandido, setExpandido] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState('');

  const autorizado =
    !!usuario &&
    !!token &&
    usuario.tipo_perfil === 'ADMINISTRADOR' &&
    usuario.status_homologacao === 'HOMOLOGADO';

  const carregarHistorico = useCallback(
    async (paginaSolicitada: number, acrescentar = false) => {
      if (!autorizado) {
        return;
      }

      if (acrescentar) {
        setCarregandoMais(true);
      } else {
        setCarregando(true);
      }

      setErro('');

      try {
        const resposta = await api.get<RespostaHistorico>('/admin/historico', {
          params: {
            perfil,
            busca: busca.trim(),
            pagina: paginaSolicitada,
            limite: PAGE_SIZE,
          },
        });

        const dados = resposta.data;

        if (!Array.isArray(dados.atividades)) {
          throw new Error('A API retornou um histórico inválido.');
        }

        setAtividades((anteriores) =>
          acrescentar ? [...anteriores, ...dados.atividades] : dados.atividades
        );

        setPagina(paginaSolicitada);
        setTotal(dados.total);
        setTotalPaginas(dados.total_paginas);
      } catch (erroAPI) {
        setErro(
          erroAPI instanceof Error
            ? erroAPI.message
            : 'Não foi possível carregar o histórico.'
        );
      } finally {
        setCarregando(false);
        setCarregandoMais(false);
        setAtualizando(false);
      }
    },
    [autorizado, perfil, busca]
  );

  useEffect(() => {
    if (!autorizado) {
      return;
    }

    setExpandido(null);
    setPagina(1);
    setAtividades([]);

    const intervalo = setTimeout(() => {
      void carregarHistorico(1);
    }, 350);

    return () => clearTimeout(intervalo);
  }, [autorizado, carregarHistorico]);

  if (loading) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!usuario || !token) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!autorizado) {
    return <Redirect href="/(tabs)" />;
  }

  const atualizar = () => {
    setAtualizando(true);
    setExpandido(null);
    void carregarHistorico(1);
  };

  const carregarMais = () => {
    if (!carregando && !carregandoMais && pagina < totalPaginas) {
      void carregarHistorico(pagina + 1, true);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor={COLORS.primary}
          />
        }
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

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.replace('/admin')}
              style={styles.voltarBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={16} color="#FFFFFF" />
              <Text style={styles.voltarTexto}>Voltar ao painel</Text>
            </TouchableOpacity>

            <Text style={styles.titulo}>Histórico de Atividades</Text>
            <Text style={styles.subtitulo}>
              Consulte as ações realizadas na plataforma.
            </Text>
          </LinearGradient>

          <View style={styles.bodyWrapper}>
            {/* TABS */}
            <View style={styles.tabsBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  selected: perfil === 'ADMINISTRADOR',
                }}
                onPress={() => {
                  setPerfil('ADMINISTRADOR');
                  setBusca('');
                }}
                style={[
                  styles.tabButton,
                  perfil === 'ADMINISTRADOR' && styles.tabActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    perfil === 'ADMINISTRADOR' && styles.tabTextActive,
                  ]}
                >
                  Administrador
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{
                  selected: perfil === 'GESTOR',
                }}
                onPress={() => {
                  setPerfil('GESTOR');
                  setBusca('');
                }}
                style={[
                  styles.tabButton,
                  perfil === 'GESTOR' && styles.tabActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    perfil === 'GESTOR' && styles.tabTextActive,
                  ]}
                >
                  Gestor
                </Text>
              </Pressable>
            </View>

            {/* BUSCA COM ÍCONE VETORIAL */}
            <View style={styles.pesquisaBox}>
              <Ionicons name="search-outline" size={18} color="#64748B" />
              <TextInput
                style={styles.pesquisaInput}
                placeholder="Pesquisar atividades..."
                placeholderTextColor="#94A3B8"
                value={busca}
                onChangeText={setBusca}
                maxLength={200}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
              />
              {busca.length > 0 && (
                <TouchableOpacity onPress={() => setBusca('')}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.contadorRow}>
              <Text style={styles.contador}>
                {total} {total === 1 ? 'atividade registrada' : 'atividades registradas'}
              </Text>
            </View>

            {erro !== '' && (
              <View style={styles.erroCard}>
                <Text style={styles.erroTexto}>{erro}</Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => void carregarHistorico(1)}
                >
                  <Text style={styles.tentarNovamente}>
                    Tentar novamente
                  </Text>
                </Pressable>
              </View>
            )}

            {carregando ? (
              <ActivityIndicator
                size="large"
                color={COLORS.primary}
                style={styles.carregamento}
              />
            ) : atividades.length === 0 && !erro ? (
              <View style={styles.vazioCard}>
                <Ionicons name="document-text-outline" size={32} color="#94A3B8" />
                <Text style={styles.vazioTitulo}>
                  Nenhuma atividade encontrada
                </Text>

                <Text style={styles.vazioTexto}>
                  As ações registradas aparecerão aqui.
                </Text>
              </View>
            ) : (
              atividades.map((atividade) => {
                const estaExpandido = expandido === atividade.id;
                const visual = obterVisualAcao(atividade.acao);

                return (
                  <View key={atividade.id} style={styles.atividadeCard}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: estaExpandido }}
                      onPress={() =>
                        setExpandido(estaExpandido ? null : atividade.id)
                      }
                      style={styles.atividadeCabecalho}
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
                        <Text style={styles.atividadeTitulo}>
                          {formatarAcao(atividade.acao)}
                        </Text>

                        <Text style={styles.atividadeDescricao}>
                          {atividade.descricao || 'Atividade registrada.'}
                        </Text>

                        <Text style={styles.atividadeData}>
                          {formatarDataBrasilia(atividade.data_hora)}
                        </Text>
                      </View>

                      <Ionicons
                        name={estaExpandido ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color="#15803D"
                        style={{ marginLeft: 8 }}
                      />
                    </Pressable>

                    {estaExpandido && (
                      <View style={styles.detalhes}>
                        <Text style={styles.detalhesTitulo}>
                          Detalhes da atividade
                        </Text>

                        <Text style={styles.detalhesTexto}>
                          <Text style={styles.negrito}>Responsável: </Text>
                          {atividade.usuario_nome}
                        </Text>

                        <Text style={styles.detalhesTexto}>
                          <Text style={styles.negrito}>Perfil: </Text>
                          {atividade.usuario_perfil}
                        </Text>

                        <Text style={styles.detalhesTexto}>
                          <Text style={styles.negrito}>Entidade: </Text>
                          {atividade.entidade}
                        </Text>

                        {atividade.registro_id && (
                          <Text style={styles.detalhesTexto}>
                            <Text style={styles.negrito}>Registro: </Text>#
                            {atividade.registro_id}
                          </Text>
                        )}

                        <DetalhesDados
                          titulo="Antes"
                          dados={atividade.dados_anteriores}
                        />

                        <DetalhesDados
                          titulo="Depois"
                          dados={atividade.dados_novos}
                        />
                      </View>
                    )}
                  </View>
                );
              })
            )}

            {!carregando && !erro && pagina < totalPaginas && (
              <Pressable
                accessibilityRole="button"
                disabled={carregandoMais}
                onPress={carregarMais}
                style={styles.maisButton}
              >
                {carregandoMais ? (
                  <ActivityIndicator color={COLORS.primary} />
                ) : (
                  <Text style={styles.maisTexto}>
                    Carregar mais atividades
                  </Text>
                )}
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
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
  centralizado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7FAF7',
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
  voltarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    marginBottom: 14,
  },
  voltarTexto: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12.5,
  },
  titulo: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  subtitulo: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12.5,
    marginTop: 4,
    lineHeight: 18,
  },
  bodyWrapper: {
    paddingHorizontal: 18,
    marginTop: 18,
  },
  tabsBar: {
    flexDirection: 'row',
    backgroundColor: '#E9F0EB',
    borderRadius: 14,
    padding: 5,
    gap: 5,
    marginBottom: 14,
  },
  tabButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C8DCCF',
  },
  tabText: {
    color: '#597267',
    fontWeight: '800',
    fontSize: 13,
  },
  tabTextActive: {
    color: '#176C47',
  },
  pesquisaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  pesquisaInput: {
    flex: 1,
    color: '#1E293B',
    fontSize: 14,
  },
  contadorRow: {
    marginTop: 12,
    marginBottom: 10,
  },
  contador: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  atividadeCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    borderRadius: 20,
    marginBottom: 10,
    overflow: 'hidden',
  },
  atividadeCabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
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
  },
  atividadeTitulo: {
    color: '#1E293B',
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 3,
  },
  atividadeDescricao: {
    color: '#64748B',
    fontSize: 12.5,
    lineHeight: 18,
  },
  atividadeData: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 6,
    fontWeight: '600',
  },
  detalhes: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    padding: 14,
    backgroundColor: '#FAFDFB',
  },
  detalhesTitulo: {
    color: '#1E293B',
    fontSize: 13.5,
    fontWeight: '800',
    marginBottom: 8,
  },
  detalhesTexto: {
    color: '#64748B',
    fontSize: 12.5,
    lineHeight: 19,
    marginBottom: 4,
  },
  negrito: {
    fontWeight: '700',
    color: '#1E293B',
  },
  dadosGrupo: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EFE8',
  },
  dadosTitulo: {
    color: '#15803D',
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  dadosLinha: {
    marginBottom: 6,
  },
  dadosCampo: {
    color: '#1E293B',
    fontWeight: '700',
    fontSize: 11.5,
  },
  dadosValor: {
    color: '#64748B',
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: 2,
  },
  carregamento: {
    marginVertical: 40,
  },
  vazioCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    marginTop: 8,
  },
  vazioTitulo: {
    color: '#1E293B',
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 8,
  },
  vazioTexto: {
    color: '#64748B',
    fontSize: 12.5,
    marginTop: 4,
    textAlign: 'center',
  },
  erroCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  erroTexto: {
    color: '#991B1B',
    fontSize: 13,
  },
  tentarNovamente: {
    color: '#991B1B',
    fontWeight: '800',
    marginTop: 10,
  },
  maisButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  maisTexto: {
    color: '#15803D',
    fontWeight: '800',
    fontSize: 13,
  },
});