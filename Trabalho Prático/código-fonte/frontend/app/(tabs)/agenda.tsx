import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { agendamentosAPI, api } from '../../src/services/api';
import { mensagemDaApi } from '../../src/services/erros';
import { rotuloStatus } from '../../src/utils/formatacao';

interface AgendamentoItem {
  id: string | number;
  tipo: string;
  ponto_nome?: string;
  ponto_telefone?: string;
  ponto_whatsapp?: string;
  categoria_nome?: string;
  data_hora: string;
  status: string; // PENDENTE, APROVADO, CANCELADO, CONCLUIDO
  peso_kg?: number | string | null;
  // Vindos da API: sugestão de nova data em aberto e motivo da recusa pelo ponto.
  data_hora_sugerida?: string | null;
  motivo_sugestao?: string | null;
  motivo_recusa?: string | null;
}

/** Aviso simples, compatível com web e nativo. */
function avisar(titulo: string, mensagem: string) {
  if (Platform.OS === 'web') {
    window.alert(mensagem);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

export default function AgendaScreen() {
  const router = useRouter();
  const [abaAtiva, setAbaAtiva] = useState<'proximos' | 'historico'>('proximos');
  const [agendamentos, setAgendamentos] = useState<AgendamentoItem[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [processandoAcaoId, setProcessandoAcaoId] = useState<string | number | null>(null);

  const [erroCarregamento, setErroCarregamento] = useState('');

  const carregarAgendamentos = async () => {
    try {
      setCarregando(true);
      setErroCarregamento('');
      // Fonte única: o servidor. O cache local antigo era compartilhado entre usuários do
      // navegador e escondia falhas da API.
      const response: any = await agendamentosAPI.listarMeus();
      const lista = Array.isArray(response) ? response : response?.agendamentos || [];
      setAgendamentos(lista);
    } catch (err) {
      setErroCarregamento(mensagemDaApi(err, 'Não foi possível carregar seus agendamentos.'));
    } finally {
      setCarregando(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      carregarAgendamentos();
    }, [])
  );

  // Classifica os agendamentos entre ativos, passados e notificações pendentes
  const { proximos, historico, notificacoesPendentes } = useMemo(() => {
    const agora = new Date().getTime();

    const prox: AgendamentoItem[] = [];
    const hist: AgendamentoItem[] = [];
    const notifs: AgendamentoItem[] = [];

    agendamentos.forEach((item) => {
      const dataItem = new Date(item.data_hora).getTime();
      const statusUpper = (item.status || '').toUpperCase();
      const statusFinalizado = ['CANCELADO', 'CONCLUIDO', 'FINALIZADO'].includes(statusUpper);
      const temReagendamento = Boolean(item.data_hora_sugerida);

      if (temReagendamento && !statusFinalizado) {
        notifs.push(item);
      }

      if ((dataItem < agora && !temReagendamento) || statusFinalizado) {
        hist.push(item);
      } else {
        prox.push(item);
      }
    });

    prox.sort((a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime());
    hist.sort((a, b) => new Date(b.data_hora).getTime() - new Date(a.data_hora).getTime());

    return { proximos: prox, historico: hist, notificacoesPendentes: notifs };
  }, [agendamentos]);

  const listaExibida = abaAtiva === 'proximos' ? proximos : historico;

  const formatarData = (iso?: string) => {
    if (!iso) return 'Data não definida';
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return 'Data não definida';
      const dia = String(d.getDate()).padStart(2, '0');
      const mes = String(d.getMonth() + 1).padStart(2, '0');
      const ano = d.getFullYear();
      const hora = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${dia}/${mes}/${ano}, às ${hora}:${min}`;
    } catch {
      return 'Data não definida';
    }
  };

  // Aceitar a nova data sugerida pelo ponto: a data aplicada é a registrada no servidor (AG9).
  const handleAceitarNovaData = async (item: AgendamentoItem) => {
    try {
      setProcessandoAcaoId(item.id);
      const resposta = await api.patch(
        `/agendamentos/${encodeURIComponent(String(item.id))}/propostas/atual`,
        { decisao: 'ACEITA' }
      );
      // Só depois da resposta 2xx recarrega a lista com os dados do servidor.
      await carregarAgendamentos();
      const novaData = resposta.data?.agendamento?.data_hora || item.data_hora_sugerida;
      avisar('Data confirmada', `${resposta.data?.mensagem || 'Nova data confirmada.'} ${formatarData(novaData || undefined)}`);
    } catch (erro) {
      avisar('Erro', mensagemDaApi(erro, 'Não foi possível confirmar a nova data no momento.'));
    } finally {
      setProcessandoAcaoId(null);
    }
  };

  // Recusar a data sugerida: mantém a data original do agendamento (AG9).
  const handleRecusarNovaData = async (item: AgendamentoItem) => {
    const executarRecusa = async () => {
      try {
        setProcessandoAcaoId(item.id);
        const resposta = await api.patch(
          `/agendamentos/${encodeURIComponent(String(item.id))}/propostas/atual`,
          { decisao: 'RECUSADA' }
        );
        await carregarAgendamentos();
        avisar('Sugestão recusada', resposta.data?.mensagem || 'A data original foi mantida.');
      } catch (erro) {
        avisar('Erro', mensagemDaApi(erro, 'Não foi possível recusar a nova data.'));
      } finally {
        setProcessandoAcaoId(null);
      }
    };

    const pergunta =
      'Deseja recusar a nova data sugerida? O agendamento continua na data original; para desistir, use Cancelar.';
    if (Platform.OS === 'web') {
      if (window.confirm(pergunta)) void executarRecusa();
      return;
    }

    Alert.alert('Recusar nova data', pergunta, [
      { text: 'Voltar', style: 'cancel' },
      { text: 'Sim, recusar', style: 'destructive', onPress: executarRecusa },
    ]);
  };

  // Cancelar qualquer agendamento em aberto: o estado muda só após resposta 2xx (D6).
  const handleCancelar = (id: string | number) => {
    const executarCancelamentoGeral = async () => {
      try {
        setProcessandoAcaoId(id);
        const resposta: any = await agendamentosAPI.cancelar(id);
        const novoStatus = resposta?.agendamento?.status || 'CANCELADO';
        setAgendamentos((lista) =>
          lista.map((ag) => (String(ag.id) === String(id) ? { ...ag, status: novoStatus } : ag))
        );
        avisar('Sucesso', resposta?.mensagem || 'Agendamento cancelado com sucesso.');
      } catch (erro) {
        avisar('Erro', mensagemDaApi(erro, 'Não foi possível cancelar o agendamento.'));
      } finally {
        setProcessandoAcaoId(null);
      }
    };

    if (Platform.OS === 'web') {
      const confirmou = window.confirm('Tem certeza de que deseja cancelar este agendamento?');
      if (confirmou) void executarCancelamentoGeral();
      return;
    }

    Alert.alert(
      'Cancelar Agendamento',
      'Tem certeza de que deseja cancelar este descarte agendado?',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Confirmar Cancelamento',
          style: 'destructive',
          onPress: executarCancelamentoGeral,
        },
      ]
    );
  };

  // Apagar do histórico: o item só sai da lista após resposta 2xx (D6).
  const executarExclusao = async (id: string | number) => {
    try {
      setProcessandoAcaoId(id);
      await agendamentosAPI.excluir(id);
      setAgendamentos((lista) => lista.filter((item) => String(item.id) !== String(id)));
    } catch (erro) {
      avisar('Erro', mensagemDaApi(erro, 'Não foi possível apagar o agendamento.'));
    } finally {
      setProcessandoAcaoId(null);
    }
  };

  const handleApagar = (id: string | number) => {
    if (Platform.OS === 'web') {
      const confirmou =
        typeof window !== 'undefined' && window.confirm('Deseja apagar este registro do seu histórico?');
      if (confirmou) {
        void executarExclusao(id);
      }
      return;
    }

    Alert.alert('Remover Agendamento', 'Deseja apagar este registro do seu histórico?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: () => void executarExclusao(id),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* --- CABEÇALHO --- */}
      <View style={styles.header}>
        <Text style={styles.headerTitulo}>Minha Agenda</Text>
        <Text style={styles.headerSubtitulo}>
          Acompanhe suas coletas e comunicados das entidades
        </Text>

        <View style={styles.abasContainer}>
          <TouchableOpacity
            style={[styles.abaBtn, abaAtiva === 'proximos' && styles.abaBtnAtiva]}
            onPress={() => setAbaAtiva('proximos')}
            activeOpacity={0.8}
          >
            <Text
              style={[styles.abaTexto, abaAtiva === 'proximos' && styles.abaTextoAtivo]}
              numberOfLines={1}
            >
              Próximos ({proximos.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.abaBtn, abaAtiva === 'historico' && styles.abaBtnAtiva]}
            onPress={() => setAbaAtiva('historico')}
            activeOpacity={0.8}
          >
            <Text
              style={[styles.abaTexto, abaAtiva === 'historico' && styles.abaTextoAtivo]}
              numberOfLines={1}
            >
              Histórico ({historico.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {erroCarregamento ? (
          <View style={styles.alertaCanceladoBox}>
            <Ionicons name="alert-circle" size={18} color="#DC2626" />
            <Text style={[styles.alertaCanceladoDescricao, { flex: 1 }]}>{erroCarregamento}</Text>
          </View>
        ) : null}

        {/* BANNER EM DESTAQUE SE HOUVER SOLICITAÇÃO DE REAGENDAMENTO DA ENTIDADE */}
        {abaAtiva === 'proximos' && notificacoesPendentes.length > 0 && (
          <View style={styles.bannerNotificacaoTopo}>
            <View style={styles.bannerIconeBox}>
              <Ionicons name="notifications" size={18} color="#0284C7" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerNotificacaoTitulo}>Proposta de Reagendamento Recebida</Text>
              <Text style={styles.bannerNotificacaoSub}>
                A entidade propôs uma nova data para sua coleta. Você pode aceitar ou recusar abaixo.
              </Text>
            </View>
          </View>
        )}

        {carregando ? (
          <ActivityIndicator size="large" color="#15803D" style={{ marginTop: 40 }} />
        ) : listaExibida.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyTexto}>
              {abaAtiva === 'proximos'
                ? 'Nenhum agendamento futuro encontrado.'
                : 'Você ainda não possui histórico de doações passadas.'}
            </Text>
          </View>
        ) : (
          listaExibida.map((item) => {
            const statusUpper = (item.status || '').toUpperCase();
            const ehReagendado = Boolean(item.data_hora_sugerida);
            const ehCancelado = statusUpper === 'CANCELADO';
            const ehConcluido = ['CONCLUIDO', 'FINALIZADO'].includes(statusUpper);
            const ehAprovado = statusUpper === 'APROVADO' || statusUpper === 'CONFIRMADO';
            const processandoEste = processandoAcaoId === item.id;

            const dataOriginalExibicao = item.data_hora;
            const novaDataSugerida = item.data_hora_sugerida || undefined;
            const motivoExibicao = item.motivo_sugestao;

            return (
              <View key={item.id} style={[styles.card, ehReagendado && styles.cardReagendadoDestaque]}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTituloRow}>
                    <Ionicons name="leaf-outline" size={18} color="#15803D" />
                    <Text style={styles.cardTitulo}>
                      {item.categoria_nome || 'Resíduo Reciclável'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.badgeStatus,
                      ehCancelado && styles.badgeCancelado,
                      ehReagendado && styles.badgeReagendado,
                      (ehConcluido || ehAprovado) && styles.badgeConcluido,
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeStatusTexto,
                        ehCancelado && styles.badgeCanceladoTexto,
                        ehReagendado && styles.badgeReagendadoTexto,
                        (ehConcluido || ehAprovado) && styles.badgeConcluidoTexto,
                      ]}
                    >
                      {ehReagendado ? 'AGUARDANDO SUA RESPOSTA' : rotuloStatus(item.status || 'PENDENTE')}
                    </Text>
                  </View>
                </View>

                {/* --- NOTIFICAÇÃO COMPLETA DE REAGENDAMENTO DA ENTIDADE --- */}
                {ehReagendado && (
                  <View style={styles.boxPropostaEntidade}>
                    <View style={styles.propostaHeaderLinha}>
                      <Ionicons name="time" size={18} color="#0284C7" />
                      <Text style={styles.propostaHeaderTitulo}>A entidade sugeriu uma nova data:</Text>
                    </View>

                    <View style={styles.comparativoDatas}>
                      <View style={styles.dataBloco}>
                        <Text style={styles.dataRotulo}>Data original:</Text>
                        <Text style={styles.dataTextoOriginal}>
                          {formatarData(dataOriginalExibicao)}
                        </Text>
                      </View>
                      <Ionicons
                        name="arrow-forward"
                        size={16}
                        color="#0284C7"
                        style={{ alignSelf: 'center', marginHorizontal: 4 }}
                      />
                      <View style={[styles.dataBloco, styles.dataBlocoNova]}>
                        <Text style={styles.dataRotuloNova}>Nova data proposta:</Text>
                        <Text style={styles.dataTextoNova}>
                          {formatarData(novaDataSugerida || item.data_hora)}
                        </Text>
                      </View>
                    </View>

                    {motivoExibicao ? (
                      <View style={styles.justificativaEntidadeRow}>
                        <Text style={styles.justificativaRotulo}>Motivo da sugestão:</Text>
                        <Text style={styles.justificativaTexto}>"{motivoExibicao}"</Text>
                      </View>
                    ) : null}

                    {/* BOTÕES DE DECISÃO: ACEITAR OU RECUSAR */}
                    <View style={styles.botoesDecisaoReagendamento}>
                      <TouchableOpacity
                        style={[styles.btnDecisao, styles.btnAceitarData]}
                        onPress={() => handleAceitarNovaData(item)}
                        disabled={processandoEste}
                        activeOpacity={0.85}
                      >
                        {processandoEste ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                            <Text style={styles.btnAceitarDataTexto}>Aceitar</Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.btnDecisao, styles.btnCancelarDataProposta]}
                        onPress={() => handleRecusarNovaData(item)}
                        disabled={processandoEste}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="close-circle-outline" size={15} color="#DC2626" />
                        <Text style={styles.btnCancelarDataPropostaTexto}>Recusar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* NOTIFICAÇÃO SE FOI CANCELADO COM MOTIVO */}
                {ehCancelado && item.motivo_recusa && (
                  <View style={styles.alertaCanceladoBox}>
                    <Ionicons name="alert-circle" size={18} color="#DC2626" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.alertaCanceladoTitulo}>Agendamento Não Aceito</Text>
                      <Text style={styles.alertaCanceladoDescricao}>
                        Motivo da entidade: {item.motivo_recusa}
                      </Text>
                    </View>
                  </View>
                )}

                <View style={styles.infoRow}>
                  <Ionicons name="calendar-outline" size={15} color="#0284C7" />
                  <Text style={styles.infoTexto}>{formatarData(item.data_hora)}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={15} color="#EF4444" />
                  <Text style={styles.infoTexto}>
                    {item.ponto_nome || 'Ponto de Coleta Parceiro'}
                  </Text>
                </View>

                <Text style={styles.tipoTexto}>
                  Operação: {item.tipo || 'ENTREGA'}{' '}
                  {item.peso_kg ? `• ${item.peso_kg} kg triados` : ''}
                </Text>

                {/* AÇÕES DA LINHA */}
                <View style={styles.acoesLinha}>
                  {abaAtiva === 'proximos' && !ehCancelado && !ehConcluido && (
                    <TouchableOpacity
                      style={[styles.btnAcao, styles.btnCancelar]}
                      onPress={() => handleCancelar(item.id)}
                      disabled={processandoEste}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="close-circle-outline" size={13} color="#D97706" />
                      <Text style={[styles.btnAcaoTexto, { color: '#D97706' }]}>Cancelar</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[styles.btnAcao, styles.btnApagar]}
                    onPress={() => handleApagar(item.id)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="trash-outline" size={13} color="#64748B" />
                    <Text style={[styles.btnAcaoTexto, { color: '#64748B' }]}>Apagar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* --- BOTÃO AGENDAR DESCARTE --- */}
        <TouchableOpacity
          style={styles.btnAgendarDescarte}
          onPress={() => router.push('/(tabs)/explorar')}
          activeOpacity={0.88}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <Text style={styles.btnAgendarDescarteTexto}>Agendar um Descarte</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  headerTitulo: {
    fontSize: 24,
    fontWeight: '900',
    color: '#15803D',
  },
  headerSubtitulo: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 14,
  },
  abasContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
    marginBottom: 14,
  },
  abaBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  abaBtnAtiva: {
    backgroundColor: '#15803D',
    borderColor: '#15803D',
  },
  abaTexto: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
  },
  abaTextoAtivo: {
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  bannerNotificacaoTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    borderRadius: 14,
    padding: 12,
    gap: 10,
    marginBottom: 4,
  },
  bannerIconeBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerNotificacaoTitulo: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0369A1',
  },
  bannerNotificacaoSub: {
    fontSize: 11,
    color: '#0284C7',
    marginTop: 1,
    lineHeight: 15,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardReagendadoDestaque: {
    borderColor: '#0284C7',
    borderWidth: 2,
  },
  // AU7: título e status quebram linha em telas estreitas em vez de se sobrepor.
  cardHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  cardTituloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    // Cresce, mas não encolhe abaixo do título: sem espaço, o status desce para a linha seguinte.
    flexGrow: 1,
    flexShrink: 0,
    maxWidth: '100%',
  },
  cardTitulo: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  badgeStatus: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  badgeStatusTexto: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  badgeCancelado: {
    backgroundColor: '#FEE2E2',
  },
  badgeCanceladoTexto: {
    color: '#DC2626',
  },
  badgeReagendado: {
    backgroundColor: '#E0F2FE',
  },
  badgeReagendadoTexto: {
    color: '#0284C7',
  },
  badgeConcluido: {
    backgroundColor: '#DCFCE7',
  },
  badgeConcluidoTexto: {
    color: '#15803D',
  },
  boxPropostaEntidade: {
    backgroundColor: '#F0F9FF',
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  propostaHeaderLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  propostaHeaderTitulo: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0369A1',
  },
  comparativoDatas: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E0F2FE',
    marginBottom: 8,
  },
  dataBloco: {
    flex: 1,
  },
  dataBlocoNova: {
    alignItems: 'flex-end',
  },
  dataRotulo: {
    fontSize: 9.5,
    color: '#64748B',
    fontWeight: '600',
  },
  dataRotuloNova: {
    fontSize: 9.5,
    color: '#0284C7',
    fontWeight: '700',
  },
  dataTextoOriginal: {
    fontSize: 11,
    color: '#475569',
    textDecorationLine: 'line-through',
    marginTop: 2,
  },
  dataTextoNova: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0369A1',
    marginTop: 2,
  },
  justificativaEntidadeRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
  justificativaRotulo: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  justificativaTexto: {
    fontSize: 11,
    color: '#1E293B',
    fontStyle: 'italic',
    marginTop: 2,
  },
  botoesDecisaoReagendamento: {
    flexDirection: 'row',
    gap: 8,
  },
  btnDecisao: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnAceitarData: {
    backgroundColor: '#15803D',
  },
  btnAceitarDataTexto: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  btnCancelarDataProposta: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  btnCancelarDataPropostaTexto: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '800',
  },
  alertaCanceladoBox: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 10,
    gap: 8,
    marginBottom: 10,
  },
  alertaCanceladoTitulo: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B91C1C',
  },
  alertaCanceladoDescricao: {
    fontSize: 11,
    color: '#7F1D1D',
    marginTop: 2,
    lineHeight: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  infoTexto: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
  },
  tipoTexto: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '700',
    marginTop: 2,
    marginBottom: 12,
  },
  acoesLinha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    gap: 5,
  },
  btnAcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 7,
    borderRadius: 8,
  },
  btnCancelar: {
    backgroundColor: '#FEF3C7',
  },
  btnApagar: {
    backgroundColor: '#F1F5F9',
  },
  btnAcaoTexto: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyTexto: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
  },
  btnAgendarDescarte: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#15803D',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  btnAgendarDescarteTexto: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
});