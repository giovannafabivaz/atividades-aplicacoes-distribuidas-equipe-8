import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { mensagemDaApi } from '../../src/services/erros';
import { calcularPrevia } from '../../src/constants/impacto';
import { useAuth } from '../../src/context/AuthContext';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';
import { api } from '../../src/services/api';
import { formatarDataHora, rotuloStatus } from '../../src/utils/formatacao';

type PontoColeta = {
  id: number | string;
  gestor_id: number | string;
  nome: string;
  tipo_entidade?: string | null;
  endereco?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  capacidade_recebimento?: number | null;
  status_homologacao?: string | null;
  ativo?: boolean;
  materiais?: string[];
};

type Agendamento = {
  id: number | string;
  ponto_id: number | string;
  ponto_nome: string;
  categoria_id: number | string;
  categoria_nome: string;
  data_hora: string;
  criado_em?: string;
  tipo: string;
  status: string;
  cidadao_nome?: string;
  // Sugestão de nova data em aberto e motivo da recusa, vindos da API (AG9/AG10).
  data_hora_sugerida?: string | null;
  motivo_sugestao?: string | null;
  motivo_recusa?: string | null;
  // Fatores do material do agendamento: mesma fonte do cálculo no servidor (AG13).
  peso_kg?: number | string | null;
  agua_l_por_kg?: number | string | null;
  co2_kg_por_kg?: number | string | null;
  energia_kwh_por_kg?: number | string | null;
};

/** Status exibido: um agendamento com sugestão de data em aberto aparece como reagendamento. */
function statusExibido(a: Agendamento): string {
  return a.data_hora_sugerida ? 'REAGENDAMENTO_SUGERIDO' : a.status;
}

type OpcaoCatalogo = {
  id: number;
  nome: string;
};

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];
const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const HORARIOS_SUGESTAO = ['08:30', '09:30', '10:30', '14:00', '15:30', '16:30'];
const ANTECEDENCIA_MINIMA_MINUTOS = 30;

function ehMesmoDia(a: Date, b: Date): boolean {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

function filtrarHorariosParaData(dataAlvo: Date): string[] {
  const agora = new Date();
  if (!ehMesmoDia(dataAlvo, agora)) {
    return HORARIOS_SUGESTAO;
  }

  const limiteMinutos = agora.getHours() * 60 + agora.getMinutes() + ANTECEDENCIA_MINIMA_MINUTOS;
  return HORARIOS_SUGESTAO.filter((h) => {
    const [hora, min] = h.split(':').map(Number);
    return hora * 60 + min > limiteMinutos;
  });
}

type Formulario = {
  nome: string;
  tipo_entidade: string;
  endereco: string;
  latitude: string;
  longitude: string;
  capacidade_recebimento: string;
  materiais: string[];
};

const FORM_VAZIO: Formulario = {
  nome: '',
  tipo_entidade: '',
  endereco: '',
  latitude: '',
  longitude: '',
  capacidade_recebimento: '',
  materiais: [],
};


export default function GestorHome() {
  const auth = useAuth() as any;
  const usuario = auth.usuario || auth.user;
  const logout = auth.logout || auth.signOut;
  const loading = auth.loading ?? auth.isLoading ?? false;

  const [abaAtiva, setAbaAtiva] = useState<'pontos' | 'doacoes'>('doacoes');
  const [filtroPontos, setFiltroPontos] = useState<'TODOS' | 'HOMOLOGADO' | 'PENDENTE'>('TODOS');
 const [filtroDoacoes, setFiltroDoacoes] = useState<
  'TODAS' | 'PENDENTE' | 'APROVADO' | 'REAGENDAMENTO_SUGERIDO' | 'CONCLUIDO' | 'CANCELADO'
>('TODAS');
  const [pontos, setPontos] = useState<PontoColeta[]>([]);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [carregandoAgendamentos, setCarregandoAgendamentos] = useState(false);
  const [erroAgendamentos, setErroAgendamentos] = useState('');
  const [alterandoAgendamentoId, setAlterandoAgendamentoId] = useState<string | null>(null);
  const [mensagemAgendamentos, setMensagemAgendamentos] = useState('');

  // Modais de Gestão de Agendamentos (RF09 / RF11)
  const [modalAlterarVisivel, setModalAlterarVisivel] = useState(false);
  const [modalRecusarVisivel, setModalRecusarVisivel] = useState(false);
  const [agendamentoAlvo, setAgendamentoAlvo] = useState<Agendamento | null>(null);

  // Estados do Calendário da Entidade
  const [mesAtualCalendario, setMesAtualCalendario] = useState(new Date());
  const [dataSugerida, setDataSugerida] = useState<Date>(() => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    return amanha;
  });
  const [horarioSugerido, setHorarioSugerido] = useState('09:30');
  const [justificativaAlteracao, setJustificativaAlteracao] = useState('');
  const [motivoCancelamento, setMotivoCancelamento] = useState('');
  const [salvandoAcaoAgendamento, setSalvandoAcaoAgendamento] = useState(false);

  // Horários válidos para a data selecionada no calendário do gestor
  const horariosSugestaoDisponiveis = useMemo(
    () => filtrarHorariosParaData(dataSugerida),
    [dataSugerida]
  );

  useEffect(() => {
    if (
      horariosSugestaoDisponiveis.length > 0 &&
      !horariosSugestaoDisponiveis.includes(horarioSugerido)
    ) {
      setHorarioSugerido(horariosSugestaoDisponiveis[0]);
    }
  }, [horariosSugestaoDisponiveis, horarioSugerido]);

  // Modal de Triagem
  const [modalTriagemVisivel, setModalTriagemVisivel] = useState(false);
  const [idAgendamentoBusca, setIdAgendamentoBusca] = useState('');
  const [agendamentoTriagemSelecionado, setAgendamentoTriagemSelecionado] = useState<Agendamento | null>(null);
  const [peso, setPeso] = useState('0.0');
  const [observacoes, setObservacoes] = useState('');
  const [salvandoTriagem, setSalvandoTriagem] = useState(false);

  const [tipos, setTipos] = useState<OpcaoCatalogo[]>([]);
  const [materiaisDisponiveis, setMateriaisDisponiveis] = useState<OpcaoCatalogo[]>([]);
  const [carregandoPontos, setCarregandoPontos] = useState(false);
  const [carregandoCatalogos, setCarregandoCatalogos] = useState(false);
  const [erro, setErro] = useState('');
  const [erroCatalogo, setErroCatalogo] = useState('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [criandoNovo, setCriandoNovo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [alterandoAtivoId, setAlterandoAtivoId] = useState<string | null>(null);
  const [mensagemAcao, setMensagemAcao] = useState('');
  const [erroAcao, setErroAcao] = useState('');
  const [form, setForm] = useState<Formulario>(FORM_VAZIO);

  // O administrador acessa a visão do gestor (P9), mas as rotas /api/gestor/* são exclusivas do
  // perfil GESTOR: para o admin elas não são chamadas (evita os 403 vistos na seção 4.9).
  const ehAdmin = usuario?.tipo_perfil === 'ADMINISTRADOR';

  const carregarPontos = useCallback(async () => {
    if (!usuario || ehAdmin) return;
    setCarregandoPontos(true);
    setErro('');
    try {
      const resposta = await api.get<PontoColeta[]>('/gestor/pontos');
      if (!Array.isArray(resposta.data)) {
        throw new Error('A API retornou uma lista de pontos inválida.');
      }
      setPontos(resposta.data);
    } catch (e: unknown) {
      setErro(mensagemDaApi(e, 'Não foi possível carregar os pontos.'));
    } finally {
      setCarregandoPontos(false);
    }
  }, [usuario, ehAdmin]);

  const carregarAgendamentos = useCallback(async () => {
    if (!usuario) return;
    setCarregandoAgendamentos(true);
    setErroAgendamentos('');
    try {
      // Somente dados do servidor, já filtrados pelos pontos do gestor (G3). O cache local
      // @ecolog_agendamentos era compartilhado entre usuários do navegador e não é mais lido.
      const resposta = await api.get<Agendamento[]>('/agendamentos');
      if (!Array.isArray(resposta.data)) {
        throw new Error('A API retornou uma lista de doações inválida.');
      }
      setAgendamentos(resposta.data);
    } catch (e: unknown) {
      setErroAgendamentos(mensagemDaApi(e, 'Não foi possível carregar as doações.'));
    } finally {
      setCarregandoAgendamentos(false);
    }
  }, [usuario]);

  async function tratarAcaoDoacao(agendamento: Agendamento) {
    if (alterandoAgendamentoId !== null) return;

    if (agendamento.status === 'PENDENTE') {
      const id = String(agendamento.id);
      setAlterandoAgendamentoId(id);
      setErroAgendamentos('');
      setMensagemAgendamentos('');
      try {
        const resposta = await api.patch(`/agendamentos/${encodeURIComponent(id)}/status`, {
          status: 'APROVADO',
        });

        setMensagemAgendamentos(resposta.data?.mensagem || 'Doação aprovada com sucesso.');
        await carregarAgendamentos();
      } catch (e: unknown) {
        setErroAgendamentos(mensagemDaApi(e, 'Não foi possível aprovar a doação.'));
      } finally {
        setAlterandoAgendamentoId(null);
      }
    } else if (agendamento.status === 'APROVADO') {
    setAgendamentoTriagemSelecionado(agendamento);
    setIdAgendamentoBusca(String(agendamento.id));
      setPeso('0.0');
      setObservacoes('');
      setModalTriagemVisivel(true);
    }
  }

  // Abertura dos modais de sugestão de data e cancelamento
  function abrirModalPropostaData(agendamento: Agendamento) {
    setAgendamentoAlvo(agendamento);
    const d = new Date();
    d.setDate(d.getDate() + 1);
    setDataSugerida(d);
    setMesAtualCalendario(new Date(d.getFullYear(), d.getMonth(), 1));
    setHorarioSugerido('09:30');
    setJustificativaAlteracao('Equipe em rota no bairro próximo nesta data.');
    setModalAlterarVisivel(true);
  }

  function abrirModalRecusa(agendamento: Agendamento) {
    setAgendamentoAlvo(agendamento);
    setMotivoCancelamento('');
    setModalRecusarVisivel(true);
  }

  async function confirmarAlteracaoData() {
    if (!agendamentoAlvo) return;

    if (justificativaAlteracao.trim().length < 10) {
      setErroAgendamentos('Explique o motivo da nova data (mínimo de 10 caracteres).');
      return;
    }

    const horariosValidos = filtrarHorariosParaData(dataSugerida);
    if (!horariosValidos.includes(horarioSugerido)) {
      setErroAgendamentos('O horário selecionado já passou. Escolha um horário futuro.');
      if (horariosValidos.length > 0) {
        setHorarioSugerido(horariosValidos[0]);
      }
      return;
    }

    try {
      setSalvandoAcaoAgendamento(true);
      const [hora, min] = horarioSugerido.split(':');
      const novaData = new Date(dataSugerida);
      novaData.setHours(Number(hora), Number(min), 0, 0);
      const dataIsoFinal = novaData.toISOString();
      const id = String(agendamentoAlvo.id);

      const resposta = await api.post(
        `/agendamentos/${encodeURIComponent(id)}/propostas`,
        {
          data_hora_sugerida: dataIsoFinal,
          motivo: justificativaAlteracao.trim(),
        }
      );

      setMensagemAgendamentos(resposta.data?.mensagem || 'Proposta de nova data enviada ao doador.');
      setModalAlterarVisivel(false);
      await carregarAgendamentos();
    } catch (e: unknown) {
      setErroAgendamentos(mensagemDaApi(e, 'Não foi possível propor o reagendamento.'));
    } finally {
      setSalvandoAcaoAgendamento(false);
    }
  }

  async function confirmarCancelamentoComMotivo() {
    if (!agendamentoAlvo) return;

    const motivoTexto = motivoCancelamento.trim();
    if (motivoTexto.length < 10) {
      setErroAgendamentos('Explique o motivo da recusa (mínimo de 10 caracteres).');
      return;
    }

    try {
      setSalvandoAcaoAgendamento(true);
      setErroAgendamentos('');
      setMensagemAgendamentos('');
      const id = String(agendamentoAlvo.id);

      // Recusa = status CANCELADO enviado pelo gestor; a justificativa é gravada pelo servidor (AG10/G2).
      const resposta = await api.patch(`/agendamentos/${encodeURIComponent(id)}/status`, {
        status: 'CANCELADO',
        justificativa: motivoTexto,
      });

      setMensagemAgendamentos(
        resposta.data?.mensagem || 'Agendamento recusado e justificativa registrada.'
      );
      setModalRecusarVisivel(false);
      await carregarAgendamentos();
    } catch (e: unknown) {
      // Mantém o modal aberto e o estado anterior; exibe o erro devolvido pela API.
      setErroAgendamentos(mensagemDaApi(e, 'Não foi possível recusar o agendamento.'));
    } finally {
      setSalvandoAcaoAgendamento(false);
    }
  }

  const diasDoMes = useMemo(() => {
    const ano = mesAtualCalendario.getFullYear();
    const mes = mesAtualCalendario.getMonth();
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const totalDiasMes = new Date(ano, mes + 1, 0).getDate();
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const hojeTemHorarios = filtrarHorariosParaData(new Date()).length > 0;

    const matriz = [];
    for (let i = 0; i < primeiroDiaSemana; i++) {
      matriz.push({ dia: null, desabilitado: true, selecionado: false });
    }
    for (let dia = 1; dia <= totalDiasMes; dia++) {
      const dataCorrente = new Date(ano, mes, dia);
      dataCorrente.setHours(0, 0, 0, 0);
      const ehPassado = dataCorrente.getTime() < hoje.getTime();
      const ehHojeSemHorarios = dataCorrente.getTime() === hoje.getTime() && !hojeTemHorarios;
      const ehSelecionado =
        dataSugerida.getDate() === dia &&
        dataSugerida.getMonth() === mes &&
        dataSugerida.getFullYear() === ano;

      matriz.push({
        dia,
        desabilitado: ehPassado || ehHojeSemHorarios,
        selecionado: ehSelecionado,
      });
    }
    return matriz;
  }, [mesAtualCalendario, dataSugerida]);

 async function confirmarTriagemEPesagem() {
    const pesoNum = parseFloat(peso.replace(',', '.'));

    if (isNaN(pesoNum) || pesoNum <= 0) {
      setErroAgendamentos('Informe um peso válido maior que zero para a triagem.');
      return;
    }

    setSalvandoTriagem(true);
    setErroAgendamentos('');
    setMensagemAgendamentos('');

    try {
      const idAlvo = idAgendamentoBusca.trim();
      const alvo = agendamentos.find((a) => String(a.id) === idAlvo);

      if (!alvo) {
        throw new Error('Informe o número de um agendamento aprovado dos seus pontos.');
      }
      if (alvo.status !== 'APROVADO') {
        throw new Error('Somente agendamentos aprovados podem receber a triagem.');
      }

      // A conclusão grava peso e impacto no servidor (fatores do material do agendamento).
      // Não há chamada separada de registro de impacto (G7).
      const resposta = await api.patch(`/agendamentos/${encodeURIComponent(idAlvo)}/status`, {
        status: 'CONCLUIDO',
        peso_kg: pesoNum,
      });

      setMensagemAgendamentos(
        resposta.data?.mensagem
          ? `${resposta.data.mensagem}: agendamento #${idAlvo} (${pesoNum} kg de ${alvo.categoria_nome}).`
          : `Triagem registrada para o agendamento #${idAlvo} (${pesoNum} kg de ${alvo.categoria_nome}).`
      );
      setModalTriagemVisivel(false);
      setIdAgendamentoBusca('');
      setAgendamentoTriagemSelecionado(null);
      setPeso('0.0');
      setObservacoes('');
      await carregarAgendamentos();
    } catch (e: unknown) {
      setErroAgendamentos(mensagemDaApi(e, 'Não foi possível registrar a triagem.'));
    } finally {
      setSalvandoTriagem(false);
    }
  }

  const carregarCatalogos = useCallback(async () => {
    if (!usuario || ehAdmin) return;
    setCarregandoCatalogos(true);
    setErroCatalogo('');
    try {
      const [respostaTipos, respostaMateriais] = await Promise.all([
        api.get<OpcaoCatalogo[]>('/gestor/tipos-entidade'),
        api.get<OpcaoCatalogo[]>('/gestor/materiais'),
      ]);
      if (
        !Array.isArray(respostaTipos.data) ||
        !Array.isArray(respostaMateriais.data)
      ) {
        throw new Error('Formato inesperado nos catálogos.');
      }
      setTipos(respostaTipos.data);
      setMateriaisDisponiveis(respostaMateriais.data);
    } catch (e: unknown) {
      setErroCatalogo(
        mensagemDaApi(e, 'Não foi possível carregar os tipos e materiais.')
      );
    } finally {
      setCarregandoCatalogos(false);
    }
  }, [usuario, ehAdmin]);

  useEffect(() => {
    void carregarPontos();
    void carregarCatalogos();
    void carregarAgendamentos();
  }, [carregarPontos, carregarCatalogos, carregarAgendamentos]);

  useFocusEffect(
    useCallback(() => {
      void carregarPontos();
      void carregarAgendamentos();
    }, [carregarPontos, carregarAgendamentos])
  );

  function iniciarEdicao(ponto: PontoColeta) {
    setCriandoNovo(false);
    setEditandoId(String(ponto.id));
    setErroAcao('');
    setMensagemAcao('');
    setForm({
      nome: ponto.nome || '',
      tipo_entidade: ponto.tipo_entidade || '',
      endereco: ponto.endereco || '',
      latitude: ponto.latitude == null ? '' : String(ponto.latitude),
      longitude: ponto.longitude == null ? '' : String(ponto.longitude),
      capacidade_recebimento:
        ponto.capacidade_recebimento == null
          ? ''
          : String(ponto.capacidade_recebimento),
      materiais: ponto.materiais || [],
    });
  }

  function alternarMaterial(nome: string) {
    setForm((anterior) => ({
      ...anterior,
      materiais: anterior.materiais.includes(nome)
        ? anterior.materiais.filter((item) => item !== nome)
        : [...anterior.materiais, nome],
    }));
  }

  function iniciarNovoPonto() {
    setAbaAtiva('pontos');
    setEditandoId(null);
    setCriandoNovo(true);
    setForm(FORM_VAZIO);
    setErroAcao('');
    setMensagemAcao('');
  }

  async function salvarNovoPonto() {
    setErroAcao('');
    setMensagemAcao('');
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    const capacidade = Number(form.capacidade_recebimento);
    if (
      !form.nome.trim() ||
      !form.tipo_entidade ||
      !form.endereco.trim() ||
      form.latitude.trim() === '' ||
      form.longitude.trim() === '' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180 ||
      form.capacidade_recebimento.trim() === '' ||
      !Number.isInteger(capacidade) ||
      capacidade < 0 ||
      form.materiais.length === 0
    ) {
      setErroAcao(
        'Preencha todos os campos corretamente e selecione ao menos um material.'
      );
      return;
    }
    setSalvando(true);
    try {
      await api.post('/gestor/pontos', {
        nome: form.nome.trim(),
        tipo_entidade: form.tipo_entidade,
        endereco: form.endereco.trim(),
        latitude,
        longitude,
        capacidade_recebimento: capacidade,
        materiais: form.materiais,
      });
      setCriandoNovo(false);
      setForm(FORM_VAZIO);
      setMensagemAcao(
        'Cadastro enviado! O ponto aguarda homologação do administrador.'
      );
      await carregarPontos();
    } catch (e: unknown) {
      setErroAcao(
        mensagemDaApi(e, 'Não foi possível cadastrar o ponto.')
      );
    } finally {
      setSalvando(false);
    }
  }

  async function salvarEdicao(ponto: PontoColeta) {
    setErroAcao('');
    setMensagemAcao('');
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    const capacidade = Number(form.capacidade_recebimento);
    if (
      !form.nome.trim() ||
      !form.tipo_entidade ||
      !form.endereco.trim() ||
      form.latitude.trim() === '' ||
      form.longitude.trim() === '' ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180 ||
      form.capacidade_recebimento.trim() === '' ||
      !Number.isInteger(capacidade) ||
      capacidade < 0 ||
      form.materiais.length === 0
    ) {
      setErroAcao(
        'Preencha os campos corretamente e selecione ao menos um material.'
      );
      return;
    }
    setSalvando(true);
    try {
      await api.patch(
        `/gestor/pontos/${encodeURIComponent(String(ponto.id))}`,
        {
          nome: form.nome.trim(),
          tipo_entidade: form.tipo_entidade,
          endereco: form.endereco.trim(),
          latitude,
          longitude,
          capacidade_recebimento: capacidade,
          materiais: form.materiais,
        }
      );
      setEditandoId(null);
      setForm(FORM_VAZIO);
      setMensagemAcao('Ponto atualizado com sucesso.');
      await carregarPontos();
    } catch (e: unknown) {
      setErroAcao(
        mensagemDaApi(e, 'Não foi possível atualizar o ponto.')
      );
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivo(ponto: PontoColeta) {
    if (ponto.status_homologacao !== 'HOMOLOGADO') return;
    if (alterandoAtivoId !== null || salvando) return;
    const id = String(ponto.id);
    const novoAtivo = ponto.ativo === false;
    setAlterandoAtivoId(id);
    setErroAcao('');
    setMensagemAcao('');
    try {
      await api.patch(`/gestor/pontos/${encodeURIComponent(id)}/ativo`, {
        ativo: novoAtivo,
      });
      setPontos((anteriores) =>
        anteriores.map((item) =>
          String(item.id) === id ? { ...item, ativo: novoAtivo } : item
        )
      );
      setMensagemAcao(
        novoAtivo
          ? `Ponto "${ponto.nome}" ativado com sucesso.`
          : `Ponto "${ponto.nome}" desativado com sucesso.`
      );
      await carregarPontos();
    } catch (e: unknown) {
      setErroAcao(
        mensagemDaApi(e, 'Não foi possível alterar a disponibilidade do ponto.')
      );
    } finally {
      setAlterandoAtivoId(null);
    }
  }

  const pesoNum = parseFloat(peso.replace(',', '.')) || 0;
  // Prévia com os fatores do MATERIAL DO AGENDAMENTO vindos da API (mesma regra do servidor).
  const agendamentoPrevia =
    agendamentoTriagemSelecionado ||
    agendamentos.find((a) => String(a.id) === idAgendamentoBusca.trim()) ||
    null;
  const previa = calcularPrevia(pesoNum, agendamentoPrevia);
  const formatarNumero = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const co2Estimado = previa.co2Kg !== null ? formatarNumero(previa.co2Kg) : '—';
  const aguaEstimada = previa.aguaL !== null ? `${formatarNumero(previa.aguaL)} L` : '—';
  const energiaEstimada = previa.energiaKwh !== null ? `${formatarNumero(previa.energiaKwh)} kWh` : '—';
  const pontosEstimados = pesoNum > 0 ? `+${previa.pontos}` : '—';

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={EcoLogTheme.colors.primary} />
      </View>
    );
  }

  if (!usuario) {
    return <Redirect href="/(auth)/login" />;
  }

  // Perfil e homologação já foram confirmados no servidor por app/gestor/_layout.tsx.

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <View style={styles.mainWrapper}>
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.marca}>EcoLog</Text>
              <Text style={styles.headerSubtitle}>Retaguarda do gestor</Text>
            </View>

            <View style={styles.headerActions}>
              {ehAdmin ? (
                <Pressable style={styles.backAdminButton} onPress={() => router.replace('/admin')}>
                  <Text style={styles.backAdminText}>← Painel Admin</Text>
                </Pressable>
              ) : null}

              <Pressable
                style={styles.logoutTopButton}
                onPress={async () => {
                  if (logout) await logout();
                  router.replace('/(auth)/login');
                }}
              >
                <Text style={styles.logoutTopText}>Sair</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.welcomeText}>Olá, {usuario.nome || (ehAdmin ? 'Administrador' : 'gestor')}!</Text>

          <View style={styles.dashboardHero}>
            <Text style={styles.heroEyebrow}>PAINEL DE CONTROLE</Text>
            <Text style={styles.heroTitle}>Sua operação em um só lugar</Text>
            <Text style={styles.heroDescription}>Gerencie seus pontos e acompanhe as entregas sem perder tempo.</Text>
            <View style={styles.metricsRow}>
              <View style={styles.metricCard}>
                <Text style={styles.metricNumber}>{pontos.length}</Text>
                <Text style={styles.metricLabel}>Meus pontos</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricNumber}>{pontos.filter(p => p.status_homologacao === 'HOMOLOGADO' && p.ativo !== false).length}</Text>
                <Text style={styles.metricLabel}>Ativos</Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricNumber}>{agendamentos.filter(a => a.status === 'PENDENTE').length}</Text>
                <Text style={styles.metricLabel}>Doações novas</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.btnGerenteBanner}
            onPress={() => {
              setIdAgendamentoBusca('');
              setPeso('0.0');
              setObservacoes('');
              setAgendamentoTriagemSelecionado(null);
              setIdAgendamentoBusca('');
              setModalTriagemVisivel(true);
            }}
            activeOpacity={0.88}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.gerenteCargo}>Gerente de Ponto</Text>
              <Text style={styles.gerenteAcao}>Registrar Triagem e Pesagem</Text>
            </View>

            <View style={styles.gerentePlusCirculo}>
              <Ionicons name="add" size={24} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.tabsBar}>
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: abaAtiva === 'pontos' }} style={[styles.tabButton, abaAtiva === 'pontos' && styles.tabActive]} onPress={() => setAbaAtiva('pontos')}>
              <Text style={[styles.tabText, abaAtiva === 'pontos' && styles.tabTextActive]}>◉ Pontos</Text>
            </Pressable>
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: abaAtiva === 'doacoes' }} style={[styles.tabButton, abaAtiva === 'doacoes' && styles.tabActive]} onPress={() => setAbaAtiva('doacoes')}>
              <Text style={[styles.tabText, abaAtiva === 'doacoes' && styles.tabTextActive]}>▤ Doações {agendamentos.filter(a => a.status === 'PENDENTE').length > 0 ? `(${agendamentos.filter(a => a.status === 'PENDENTE').length})` : ''}</Text>
            </Pressable>
          </View>

          {abaAtiva === 'pontos' ? <>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleGroup}>
              <Text style={styles.sectionTitle}>Meus pontos de coleta</Text>
              <Text style={styles.sectionDescription}>Somente pontos vinculados à sua conta.</Text>
            </View>
          </View>

          <Pressable style={styles.newPointButton} onPress={iniciarNovoPonto} disabled={salvando || carregandoCatalogos}>
            <Text style={styles.newPointButtonText}>+ Novo ponto de coleta</Text>
          </Pressable>

          {criandoNovo ? (
            <View style={styles.editBox}>
              <Text style={styles.editTitle}>Cadastrar novo ponto de coleta</Text>
              <Text style={styles.formHint}>O cadastro ficará pendente até a homologação do administrador.</Text>
              <Text style={styles.formLabel}>Nome do ponto</Text>
              <TextInput
                style={styles.formInput}
                value={form.nome}
                onChangeText={(nome) => setForm((anterior) => ({ ...anterior, nome }))}
                placeholder="Nome do ponto"
                editable={!salvando}
              />
              <Text style={styles.formLabel}>Tipo de entidade</Text>
              <View style={styles.options}>
                {tipos.map((tipo) => (
                  <Pressable
                    key={tipo.id}
                    style={[styles.option, form.tipo_entidade === tipo.nome && styles.optionSelected]}
                    onPress={() => setForm((anterior) => ({ ...anterior, tipo_entidade: tipo.nome }))}
                    disabled={salvando}
                  >
                    <Text style={styles.optionText}>{tipo.nome}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.formLabel}>Endereço</Text>
              <TextInput
                style={styles.formInput}
                value={form.endereco}
                onChangeText={(endereco) => setForm((anterior) => ({ ...anterior, endereco }))}
                placeholder="Endereço completo"
                editable={!salvando}
              />
              <Text style={styles.formLabel}>Latitude</Text>
              <TextInput
                style={styles.formInput}
                value={form.latitude}
                onChangeText={(latitude) => setForm((anterior) => ({ ...anterior, latitude }))}
                keyboardType="decimal-pad"
                editable={!salvando}
              />
              <Text style={styles.formLabel}>Longitude</Text>
              <TextInput
                style={styles.formInput}
                value={form.longitude}
                onChangeText={(longitude) => setForm((anterior) => ({ ...anterior, longitude }))}
                keyboardType="decimal-pad"
                editable={!salvando}
              />
              <Text style={styles.formLabel}>Capacidade de recebimento</Text>
              <TextInput
                style={styles.formInput}
                value={form.capacidade_recebimento}
                onChangeText={(capacidade_recebimento) => setForm((anterior) => ({ ...anterior, capacidade_recebimento }))}
                keyboardType="number-pad"
                editable={!salvando}
              />
              <Text style={styles.formLabel}>Materiais aceitos</Text>
              <View style={styles.options}>
                {materiaisDisponiveis.map((material) => {
                  const selecionado = form.materiais.includes(material.nome);
                  return (
                    <Pressable
                      key={material.id}
                      style={[styles.option, selecionado && styles.optionSelected]}
                      onPress={() => alternarMaterial(material.nome)}
                      disabled={salvando}
                    >
                      <Text style={styles.optionText}>{selecionado ? '✓ ' : ''}{material.nome}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {erroCatalogo ? <Text style={styles.formError}>{erroCatalogo}</Text> : null}
              {erroAcao ? <Text style={styles.formError}>{erroAcao}</Text> : null}
              <View style={styles.formButtons}>
                <Pressable style={styles.cancelButton} onPress={() => { setCriandoNovo(false); setForm(FORM_VAZIO); setErroAcao(''); }} disabled={salvando}>
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </Pressable>
                <Pressable style={styles.saveButton} onPress={() => void salvarNovoPonto()} disabled={salvando || carregandoCatalogos}>
                  <Text style={styles.primaryButtonText}>{salvando ? 'Cadastrando...' : 'Enviar para homologação'}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {carregandoPontos && pontos.length === 0 ? (
            <View style={styles.messageCard}>
              <ActivityIndicator size="large" color={EcoLogTheme.colors.primary} />
              <Text style={styles.messageText}>Carregando seus pontos...</Text>
            </View>
          ) : null}

          {mensagemAcao ? <Text style={styles.successMessage}>{mensagemAcao}</Text> : null}

          {erroAcao && !criandoNovo && editandoId === null ? <Text style={styles.formError}>{erroAcao}</Text> : null}

          {erro ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Não foi possível carregar os pontos</Text>
              <Text style={styles.errorText}>{erro}</Text>
              <Pressable style={styles.retryButton} onPress={() => void carregarPontos()}>
                <Text style={styles.primaryButtonText}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : null}

          {!carregandoPontos && !erro && pontos.length === 0 ? (
            <View style={styles.messageCard}>
              <Text style={styles.emptyTitle}>Você ainda não tem pontos vinculados</Text>
              <Text style={styles.messageText}>
                Quando um ponto for vinculado à sua conta ou um cadastro seu for enviado, ele aparecerá aqui com o respectivo status.
              </Text>
            </View>
          ) : null}

          <View style={styles.filterRow}>
            {(['TODOS', 'HOMOLOGADO', 'PENDENTE'] as const).map(filtro => (
              <Pressable key={filtro} onPress={() => setFiltroPontos(filtro)} style={[styles.filterChip, filtroPontos === filtro && styles.filterChipActive]}>
                <Text style={[styles.filterChipText, filtroPontos === filtro && styles.filterChipTextActive]}>{filtro === 'TODOS' ? 'Todos' : filtro === 'HOMOLOGADO' ? 'Homologados' : 'Pendentes'}</Text>
              </Pressable>
            ))}
          </View>

          {pontos.filter(p => filtroPontos === 'TODOS' || p.status_homologacao === filtroPontos).map((ponto) => (
            <View key={String(ponto.id)} style={styles.card}>
              <View style={styles.pointHeader}>
                <View style={styles.pointTitleGroup}>
                  <Text style={styles.cardTitle}>{ponto.nome || 'Ponto sem nome'}</Text>
                  <Text style={styles.pointType}>{ponto.tipo_entidade || 'Tipo não informado'}</Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  ponto.status_homologacao === 'HOMOLOGADO'
                    ? styles.statusApproved
                    : ponto.status_homologacao === 'REJEITADO'
                      ? styles.statusRejected
                      : styles.statusPending,
                ]}>
                  <Text style={[
                    styles.statusText,
                    ponto.status_homologacao === 'HOMOLOGADO'
                      ? styles.statusApprovedText
                      : ponto.status_homologacao === 'REJEITADO'
                        ? styles.statusRejectedText
                        : styles.statusPendingText,
                  ]}>
                    {rotuloStatus(ponto.status_homologacao)}
                  </Text>
                </View>
              </View>
              <Text style={styles.detailLabel}>Endereço</Text>
              <Text style={styles.detailText}>{ponto.endereco || 'Endereço não informado'}</Text>
              <Text style={styles.detailLabel}>Capacidade de recebimento</Text>
              <Text style={styles.detailText}>{ponto.capacidade_recebimento ?? 'Não informada'}</Text>
              <Text style={styles.detailLabel}>Materiais aceitos</Text>
              <Text style={styles.detailText}>{ponto.materiais?.length ? ponto.materiais.join(', ') : 'Nenhum material informado'}</Text>
              <Text style={styles.pointId}>Código do ponto: {ponto.id}</Text>
              {ponto.status_homologacao === 'HOMOLOGADO' ? (
                <View style={styles.availabilitySection}>
                  <Text style={styles.detailLabel}>Disponibilidade</Text>
                  <Text style={ponto.ativo === false ? styles.inactiveText : styles.activeText}>
                    {ponto.ativo === false ? 'Desativado' : 'Ativo'}
                  </Text>
                  <Pressable
                    style={[
                      styles.availabilityButton,
                      ponto.ativo === false ? styles.activateButton : styles.deactivateButton,
                      (alterandoAtivoId !== null || salvando) && styles.disabledButton,
                    ]}
                    onPress={() => void alternarAtivo(ponto)}
                    disabled={alterandoAtivoId !== null || salvando}
                  >
                    <Text style={styles.availabilityButtonText}>
                      {alterandoAtivoId === String(ponto.id) ? 'Atualizando...' : ponto.ativo === false ? 'Ativar ponto' : 'Desativar ponto'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}
              {editandoId === String(ponto.id) ? (
                <View style={styles.editBox}>
                  <Text style={styles.editTitle}>Editar ponto de coleta</Text>
                  <Text style={styles.formLabel}>Nome do ponto</Text>
                  <TextInput style={styles.formInput} value={form.nome} onChangeText={(nome) => setForm((anterior) => ({ ...anterior, nome }))} editable={!salvando} />
                  <Text style={styles.formLabel}>Tipo de entidade</Text>
                  {carregandoCatalogos ? (
                    <ActivityIndicator color={EcoLogTheme.colors.primary} />
                  ) : (
                    <View style={styles.options}>
                      {tipos.map((tipo) => (
                        <Pressable
                          key={tipo.id}
                          onPress={() => setForm((anterior) => ({ ...anterior, tipo_entidade: tipo.nome }))}
                          disabled={salvando}
                          style={[styles.option, form.tipo_entidade === tipo.nome && styles.optionSelected]}
                        >
                          <Text style={[styles.optionText, form.tipo_entidade === tipo.nome && styles.optionTextSelected]}>{tipo.nome}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                  {form.tipo_entidade && !tipos.some((tipo) => tipo.nome === form.tipo_entidade) ? (
                    <Text style={styles.formHint}>O tipo atual não está no catálogo. Selecione um tipo disponível para salvar.</Text>
                  ) : null}
                  <Text style={styles.formLabel}>Endereço</Text>
                  <TextInput style={styles.formInput} value={form.endereco} onChangeText={(endereco) => setForm((anterior) => ({ ...anterior, endereco }))} editable={!salvando} />
                  <Text style={styles.formLabel}>Latitude</Text>
                  <TextInput style={styles.formInput} value={form.latitude} onChangeText={(latitude) => setForm((anterior) => ({ ...anterior, latitude }))} keyboardType="decimal-pad" editable={!salvando} />
                  <Text style={styles.formLabel}>Longitude</Text>
                  <TextInput style={styles.formInput} value={form.longitude} onChangeText={(longitude) => setForm((anterior) => ({ ...anterior, longitude }))} keyboardType="decimal-pad" editable={!salvando} />
                  <Text style={styles.formLabel}>Capacidade de recebimento</Text>
                  <TextInput style={styles.formInput} value={form.capacidade_recebimento} onChangeText={(capacidade_recebimento) => setForm((anterior) => ({ ...anterior, capacidade_recebimento }))} keyboardType="number-pad" editable={!salvando} />
                  <Text style={styles.formLabel}>Materiais aceitos</Text>
                  <Text style={styles.formHint}>Selecione todos os materiais que este ponto recebe.</Text>
                  {carregandoCatalogos ? (
                    <ActivityIndicator color={EcoLogTheme.colors.primary} />
                  ) : materiaisDisponiveis.length === 0 ? (
                    <Text style={styles.formHint}>Nenhum material disponível. Peça ao administrador para cadastrar materiais no catálogo.</Text>
                  ) : (
                    <View style={styles.options}>
                      {materiaisDisponiveis.map((material) => {
                        const selecionado = form.materiais.includes(material.nome);
                        return (
                          <Pressable
                            key={material.id}
                            onPress={() => alternarMaterial(material.nome)}
                            disabled={salvando}
                            style={[styles.option, selecionado && styles.optionSelected]}
                          >
                            <Text style={[styles.optionText, selecionado && styles.optionTextSelected]}>{selecionado ? '✓ ' : ''}{material.nome}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                  {erroCatalogo ? <Text style={styles.formError}>{erroCatalogo}</Text> : null}
                  {erroAcao ? <Text style={styles.formError}>{erroAcao}</Text> : null}
                  <View style={styles.formButtons}>
                    <Pressable style={styles.cancelButton} onPress={() => { setEditandoId(null); setErroAcao(''); }} disabled={salvando}>
                      <Text style={styles.cancelButtonText}>Cancelar</Text>
                    </Pressable>
                    <Pressable style={styles.saveButton} onPress={() => void salvarEdicao(ponto)} disabled={salvando || carregandoCatalogos}>
                      <Text style={styles.primaryButtonText}>{salvando ? 'Salvando...' : 'Salvar alterações'}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable style={styles.editButton} onPress={() => iniciarEdicao(ponto)}>
                  <Text style={styles.editButtonText}>Editar ponto</Text>
                </Pressable>
              )}
            </View>
          ))}
          </> : null}

          {abaAtiva === 'doacoes' ? <>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleGroup}>
              <Text style={styles.sectionTitle}>Doações que vou receber</Text>
              <Text style={styles.sectionDescription}>Agendamentos destinados somente aos seus pontos de coleta.</Text>
            </View>
            
            <Pressable
              style={[
                styles.donationsRefreshButton,
                carregandoAgendamentos && styles.disabledButton,
              ]}
              onPress={() => void carregarAgendamentos()}
              disabled={carregandoAgendamentos}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {carregandoAgendamentos ? (
                  <ActivityIndicator size="small" color={EcoLogTheme.colors.primary} />
                ) : null}
                <Text style={styles.donationsRefreshText}>
                  {carregandoAgendamentos ? 'Atualizando...' : 'Atualizar'}
                </Text>
              </View>
            </Pressable>
          </View>

          {mensagemAgendamentos ? <Text style={styles.successMessage}>{mensagemAgendamentos}</Text> : null}

          {erroAgendamentos ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Erro ao carregar ou atualizar doações</Text>
              <Text style={styles.errorText}>{erroAgendamentos}</Text>
              <Pressable style={styles.retryButton} onPress={() => void carregarAgendamentos()}>
                <Text style={styles.primaryButtonText}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : null}

          {carregandoAgendamentos && agendamentos.length === 0 ? (
            <View style={styles.messageCard}>
              <ActivityIndicator color={EcoLogTheme.colors.primary} />
              <Text style={styles.messageText}>Carregando doações...</Text>
            </View>
          ) : null}

          {!carregandoAgendamentos && !erroAgendamentos && agendamentos.length === 0 ? (
            <View style={styles.messageCard}>
              <Text style={styles.emptyTitle}>Nenhuma doação agendada</Text>
              <Text style={styles.messageText}>Quando alguém agendar uma doação para um dos seus pontos, ela aparecerá aqui.</Text>
            </View>
          ) : null}

      <View style={styles.filterRow}>
            {(
              [
                { key: 'TODAS', label: 'Todas' },
                { key: 'PENDENTE', label: 'Pendentes' },
                { key: 'APROVADO', label: 'Aprovadas' },
                { key: 'REAGENDAMENTO_SUGERIDO', label: 'Reagendamento' },
                { key: 'CONCLUIDO', label: 'Concluídas' },
                { key: 'CANCELADO', label: 'Canceladas' },
              ] as const
            ).map((filtro) => {
              const ativo = filtroDoacoes === filtro.key;
              const quantidade =
                filtro.key === 'TODAS'
                  ? agendamentos.length
                  : agendamentos.filter((a) => statusExibido(a) === filtro.key).length;

              return (
                <Pressable
                  key={filtro.key}
                  onPress={() => setFiltroDoacoes(filtro.key)}
                  style={[styles.filterChip, ativo && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, ativo && styles.filterChipTextActive]}>
                    {filtro.label}
                    {ativo ? ` (${quantidade})` : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {agendamentos
            .filter((a) => filtroDoacoes === 'TODAS' || statusExibido(a) === filtroDoacoes)
            .map((agendamento) => {
              const data = new Date(agendamento.data_hora);
              const dataFormatada = Number.isNaN(data.getTime())
                ? String(agendamento.data_hora)
                : formatarDataHora(agendamento.data_hora);

              const dataSugeridaRaw = agendamento.data_hora_sugerida;
              const dataSugeridaFormatada = dataSugeridaRaw
                ? formatarDataHora(dataSugeridaRaw)
                : null;

              const badgeEstilo =
                agendamento.status === 'APROVADO' || agendamento.status === 'CONCLUIDO'
                  ? styles.statusApproved
                  : agendamento.status === 'CANCELADO'
                    ? styles.statusRejected
                    : styles.statusPending;

              const badgeTextoEstilo =
                agendamento.status === 'APROVADO' || agendamento.status === 'CONCLUIDO'
                  ? styles.statusApprovedText
                  : agendamento.status === 'CANCELADO'
                    ? styles.statusRejectedText
                    : styles.statusPendingText;

              return (
                <View key={String(agendamento.id)} style={styles.card}>
                  <View style={styles.pointHeader}>
                    <View style={styles.pointTitleGroup}>
                      <Text style={styles.cardTitle}>
                        {agendamento.ponto_nome || 'Ponto de coleta'}
                      </Text>
                      <Text style={styles.pointType}>
                        Agendamento nº {agendamento.id}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, badgeEstilo]}>
                      <Text style={[styles.statusText, badgeTextoEstilo]}>
                        {rotuloStatus(statusExibido(agendamento))}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.detailLabel}>Doador</Text>
                  <Text style={styles.detailText}>
                    {agendamento.cidadao_nome || 'Não informado'}
                  </Text>
                  <Text style={styles.detailLabel}>Material</Text>
                  <Text style={styles.detailText}>
                    {agendamento.categoria_nome || 'Não informado'}
                  </Text>
                  <Text style={styles.detailLabel}>Data e horário solicitados</Text>
                  <Text style={styles.detailText}>{dataFormatada}</Text>
                  <Text style={styles.detailLabel}>Tipo</Text>
                  <Text style={styles.detailText}>{agendamento.tipo}</Text>

                  {dataSugeridaFormatada ? (
                    <View style={styles.infoBoxReagendamento}>
                      <Text style={styles.infoBoxTitulo}>📅 Nova data proposta ao doador:</Text>
                      <Text style={styles.infoBoxTexto}>{dataSugeridaFormatada}</Text>
                      {agendamento.motivo_sugestao ? (
                        <Text style={styles.infoBoxSubtexto}>
                          Motivo: {agendamento.motivo_sugestao}
                        </Text>
                      ) : null}
                      <Text style={styles.infoBoxSubtexto}>Aguardando resposta do doador.</Text>
                    </View>
                  ) : null}

                  {agendamento.status === 'CANCELADO' && agendamento.motivo_recusa ? (
                    <View style={styles.infoBoxCancelado}>
                      <Text style={[styles.infoBoxTitulo, { color: '#991B1B' }]}>
                        ✕ Motivo da recusa:
                      </Text>
                      <Text style={[styles.infoBoxTexto, { color: '#7F1D1D' }]}>
                        {agendamento.motivo_recusa}
                      </Text>
                    </View>
                  ) : null}

                  {agendamento.status === 'PENDENTE' ? (
                    <View style={styles.cardAcoesLinha}>
                      <Pressable
                        style={[
                          styles.donationsActionButton,
                          alterandoAgendamentoId !== null && styles.disabledButton,
                        ]}
                        onPress={() => void tratarAcaoDoacao(agendamento)}
                        disabled={alterandoAgendamentoId !== null}
                      >
                        <Text style={styles.primaryButtonText}>
                          {alterandoAgendamentoId === String(agendamento.id)
                            ? 'Aprovando...'
                            : 'Aprovar Doação'}
                        </Text>
                      </Pressable>

                      <View style={styles.linhaSecundariaBotoes}>
                        <TouchableOpacity
                          style={styles.btnProporData}
                          onPress={() => abrirModalPropostaData(agendamento)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="calendar-outline" size={15} color="#0284C7" />
                          <Text style={styles.btnProporDataTexto}>Sugerir Nova Data</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.btnRecusar}
                          onPress={() => abrirModalRecusa(agendamento)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="close-circle-outline" size={15} color="#DC2626" />
                          <Text style={styles.btnRecusarTexto}>Recusar</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : agendamento.status === 'APROVADO' ? (
                    <Pressable
                      style={[
                        styles.donationsActionButton,
                        { backgroundColor: '#16A34A', marginTop: 14 },
                        alterandoAgendamentoId !== null && styles.disabledButton,
                      ]}
                      onPress={() => void tratarAcaoDoacao(agendamento)}
                      disabled={alterandoAgendamentoId !== null}
                    >
                      <Text style={styles.primaryButtonText}>
                        Registrar Triagem e Pesagem
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </> : null}
        </View>
      </ScrollView>

      {/* --- MODAL 1: SUGESTÃO DE DATA / HORÁRIO PELA ENTIDADE COM CALENDÁRIO --- */}
      {modalAlterarVisivel && agendamentoAlvo && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalAlterarVisivel(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>GESTÃO DE DISPONIBILIDADE</Text>
                <Text style={styles.modalTitulo}>Propor Novo Dia e Horário</Text>
              </View>
              <TouchableOpacity onPress={() => setModalAlterarVisivel(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
              <Text style={styles.inputSecaoLabel}>CALENDÁRIO DA ENTIDADE</Text>
              <View style={styles.calendarioBox}>
                <View style={styles.calendarioHeader}>
                  <TouchableOpacity
                    onPress={() => setMesAtualCalendario(new Date(mesAtualCalendario.getFullYear(), mesAtualCalendario.getMonth() - 1, 1))}
                    style={styles.btnMesNav}
                  >
                    <Ionicons name="chevron-back" size={18} color="#1E293B" />
                  </TouchableOpacity>
                  <Text style={styles.mesAnoTexto}>
                    {MESES[mesAtualCalendario.getMonth()]} {mesAtualCalendario.getFullYear()}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setMesAtualCalendario(new Date(mesAtualCalendario.getFullYear(), mesAtualCalendario.getMonth() + 1, 1))}
                    style={styles.btnMesNav}
                  >
                    <Ionicons name="chevron-forward" size={18} color="#1E293B" />
                  </TouchableOpacity>
                </View>

                <View style={styles.semanaRow}>
                  {DIAS_SEMANA.map((d, i) => (
                    <Text key={i} style={styles.semanaDiaTexto}>{d}</Text>
                  ))}
                </View>

                <View style={styles.diasGrid}>
                  {diasDoMes.map((item, idx) => {
                    if (item.dia === null) return <View key={idx} style={styles.diaCelularVazio} />;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[
                          styles.diaCelularBtn,
                          item.selecionado && styles.diaCelularSelecionado,
                          item.desabilitado && styles.diaCelularDesabilitado,
                        ]}
                        disabled={item.desabilitado}
                        onPress={() => setDataSugerida(new Date(mesAtualCalendario.getFullYear(), mesAtualCalendario.getMonth(), item.dia!))}
                      >
                        <Text style={[styles.diaCelularTexto, item.selecionado && styles.diaCelularTextoSelecionado]}>
                          {item.dia}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <Text style={[styles.inputSecaoLabel, { marginTop: 10 }]}>HORÁRIO SUGERIDO</Text>
              <View style={styles.horariosRow}>
                {horariosSugestaoDisponiveis.map((h) => (
                  <TouchableOpacity
                    key={h}
                    style={[styles.chipHorario, horarioSugerido === h && styles.chipHorarioAtivo]}
                    onPress={() => setHorarioSugerido(h)}
                  >
                    <Text style={[styles.chipHorarioTexto, horarioSugerido === h && styles.chipHorarioTextoAtivo]}>
                      {h}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputSecaoLabel, { marginTop: 10 }]}>JUSTIFICATIVA PARA O DOADOR</Text>
              <TextInput
                style={styles.inputTexto}
                value={justificativaAlteracao}
                maxLength={500}
                onChangeText={setJustificativaAlteracao}
                placeholder="Ex: Rota otimizada para o seu bairro neste dia..."
                placeholderTextColor="#94A3B8"
                multiline
              />

              <TouchableOpacity style={styles.btnSalvarModal} onPress={confirmarAlteracaoData} disabled={salvandoAcaoAgendamento}>
                {salvandoAcaoAgendamento ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnSalvarModalTexto}>Enviar Proposta ao Doador</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}

      {/* --- MODAL 2: RECUSA / CANCELAMENTO COM JUSTIFICATIVA OBRIGATÓRIA --- */}
      {modalRecusarVisivel && agendamentoAlvo && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalRecusarVisivel(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={[styles.modalPreTitulo, { color: '#DC2626' }]}>MOTIVO OBRIGATÓRIO</Text>
                <Text style={styles.modalTitulo}>Recusar / Cancelar Coleta</Text>
              </View>
              <TouchableOpacity onPress={() => setModalRecusarVisivel(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <Text style={styles.orientacaoRecusa}>
              Para garantir a transparência com o doador, descreva o motivo pelo qual a entidade não poderá atender esta coleta.
            </Text>

            <TextInput
              style={[styles.inputTexto, { height: 90, borderColor: '#F87171' }]}
              value={motivoCancelamento}
              maxLength={500}
              onChangeText={setMotivoCancelamento}
              placeholder="Ex: Ponto em capacidade máxima de armazenamento, indisponibilidade do caminhão de coleta, material fora do padrão..."
              placeholderTextColor="#94A3B8"
              multiline
            />

            <TouchableOpacity
              style={[styles.btnSalvarModal, { backgroundColor: '#DC2626' }]}
              onPress={confirmarCancelamentoComMotivo}
              disabled={salvandoAcaoAgendamento}
            >
              {salvandoAcaoAgendamento ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnSalvarModalTexto}>Confirmar Cancelamento</Text>}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {modalTriagemVisivel ? (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalTriagemVisivel(false)} />

          <View style={styles.sheetContainer}>
      <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>Gerente de Ponto</Text>
                <Text style={styles.modalTitulo}>Registrar Triagem e Pesagem</Text>
              </View>

              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setModalTriagemVisivel(false)} activeOpacity={0.7}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
              <Text style={styles.inputSecaoLabel}>
                {agendamentoTriagemSelecionado ? 'AGENDAMENTO VINCULADO' : 'NÚMERO DO AGENDAMENTO'}
              </Text>

              {agendamentoTriagemSelecionado ? (
                <View
                  style={[
                    styles.inputWrapperGeral,
                    { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1', paddingVertical: 10 },
                  ]}
                >
                  <Ionicons name="lock-closed-outline" size={18} color="#475569" style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#0F172A' }}>
                      Agendamento nº {agendamentoTriagemSelecionado.id} • {agendamentoTriagemSelecionado.cidadao_nome || 'Doador'}
                    </Text>
                    {agendamentoTriagemSelecionado.categoria_nome ? (
                      <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                        Material previsto: {agendamentoTriagemSelecionado.categoria_nome}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ) : (
                <View style={styles.inputWrapperGeral}>
                  <Ionicons name="key-outline" size={18} color="#64748B" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.textInputGeral}
                    placeholder="Número do agendamento aprovado"
                    placeholderTextColor="#94A3B8"
                    value={idAgendamentoBusca}
                    onChangeText={setIdAgendamentoBusca}
                    keyboardType="number-pad"
                  />
                </View>
              )}

              <Text style={[styles.inputSecaoLabel, { marginTop: 14 }]}>PESO RECEBIDO</Text>
              <View style={styles.pesoInputBox}>
                <Ionicons name="scale-outline" size={20} color="#64748B" />
                <TextInput
                  style={styles.pesoTextInput}
                  value={peso}
                  onChangeText={setPeso}
                  keyboardType="numeric"
                  placeholder="0.0"
                />
                <Text style={styles.pesoUnidade}>kg</Text>
              </View>

              <View style={styles.impactoEstimadoBox}>
                <Text style={styles.impactoEstimadoTitulo}>✦ IMPACTO A SER CREDITADO</Text>
                <View style={styles.impactoEstimadoRow}>
                  <View style={styles.estimadoMiniBox}>
                    <Ionicons name="leaf" size={16} color="#16A34A" />
                    <Text style={styles.estimadoValor}>{co2Estimado} kg</Text>
                    <Text style={styles.estimadoLabel}>CO₂ evitado</Text>
                  </View>

                  <View style={styles.estimadoMiniBox}>
                    <Ionicons name="water" size={16} color="#0284C7" />
                    <Text style={styles.estimadoValor}>{aguaEstimada}</Text>
                    <Text style={styles.estimadoLabel}>Água preservada</Text>
                  </View>

                  <View style={styles.estimadoMiniBox}>
                    <Ionicons name="flash" size={16} color="#D97706" />
                    <Text style={styles.estimadoValor}>{energiaEstimada}</Text>
                    <Text style={styles.estimadoLabel}>Energia economizada</Text>
                  </View>

                  <View style={styles.estimadoMiniBox}>
                    <Text style={{ fontSize: 14 }}>🪙</Text>
                    <Text style={styles.estimadoValor}>{pontosEstimados}</Text>
                    <Text style={styles.estimadoLabel}>Pontos gerados</Text>
                  </View>
                </View>
              </View>

              <Text style={[styles.inputSecaoLabel, { marginTop: 14 }]}>OBSERVAÇÕES (OPCIONAL)</Text>
              <TextInput
                style={styles.obsInput}
                placeholder="Condições do material, notas adicionais..."
                placeholderTextColor="#94A3B8"
                value={observacoes}
                maxLength={500}
                onChangeText={setObservacoes}
                multiline
              />

              <TouchableOpacity
                style={styles.btnConfirmarTriagem}
                onPress={() => void confirmarTriagemEPesagem()}
                activeOpacity={0.85}
                disabled={salvandoTriagem}
              >
                {salvandoTriagem ? (
                  <ActivityIndicator color="#065F46" size="small" />
                ) : (
                  <Text style={styles.btnConfirmarTexto}>Confirmar Recebimento e Gerar Impacto</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: EcoLogTheme.colors.background,
    padding: 24,
  },
  container: {
    flex: 1,
    backgroundColor: EcoLogTheme.colors.background,
    position: 'relative',
    ...(Platform.OS === 'web' ? { scrollbarWidth: 'none' } : {}),
  },
  content: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  mainWrapper: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  dashboardHero: { backgroundColor: '#176C47', borderRadius: 22, padding: 20, marginBottom: 16 },
  heroEyebrow: { color: '#B6E8CA', fontSize: 10, letterSpacing: 1.5, fontWeight: '800', marginBottom: 8 },
  heroTitle: { color: '#FFFFFF', fontSize: 23, lineHeight: 29, fontWeight: '900', marginBottom: 7 },
  heroDescription: { color: '#E0F2E8', fontSize: 12, lineHeight: 18, marginBottom: 17 },
  metricsRow: { flexDirection: 'row', gap: 8 },
  metricCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 13, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  metricNumber: { fontSize: 24, fontWeight: '900', color: '#176C47' },
  metricLabel: { fontSize: 10, color: '#50675A', textAlign: 'center', marginTop: 3, fontWeight: '700' },
  btnGerenteBanner: {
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
  gerenteCargo: {
    fontSize: 11,
    color: '#D1FAE5',
    fontWeight: '600',
  },
  gerenteAcao: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  gerentePlusCirculo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsBar: { flexDirection: 'row', backgroundColor: '#E9F0EB', borderRadius: 14, padding: 5, gap: 5, marginBottom: 22 },
  tabButton: { flex: 1, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  tabActive: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C8DCCF' },
  tabText: { color: '#597267', fontWeight: '800', fontSize: 13 },
  tabTextActive: { color: '#176C47' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 15 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#FFFFFF', borderColor: '#D8E5DC', borderWidth: 1, borderRadius: 30 },
  filterChipActive: { backgroundColor: '#176C47', borderColor: '#176C47' },
  filterChipText: { color: '#597267', fontSize: 11, fontWeight: '700' },
  filterChipTextActive: { color: '#FFFFFF' },

  donationsRefreshButton: {
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  donationsRefreshText: {
    color: EcoLogTheme.colors.primary,
    fontWeight: '700',
  },
  cardAcoesLinha: {
    marginTop: 14,
    gap: 8,
  },
  donationsActionButton: {
    backgroundColor: EcoLogTheme.colors.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  linhaSecundariaBotoes: {
    flexDirection: 'row',
    gap: 8,
  },
  btnProporData: {
    flex: 1,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnProporDataTexto: {
    color: '#0284C7',
    fontSize: 12,
    fontWeight: '700',
  },
  btnRecusar: {
    flex: 1,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    height: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnRecusarTexto: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  headerText: { flex: 1, paddingRight: 12 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerSubtitle: {
    fontSize: 12,
    color: EcoLogTheme.colors.textSecondary,
    marginTop: 4,
  },
  welcomeText: {
    fontSize: 14,
    color: EcoLogTheme.colors.textSecondary,
    marginTop: 24,
    marginBottom: 16,
  },
  marca: {
    fontSize: 16,
    fontWeight: '800',
    color: EcoLogTheme.colors.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  sectionTitleGroup: { flex: 1 },
  sectionTitle: {
    color: EcoLogTheme.colors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  sectionDescription: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  card: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 16,
    padding: 17,
    marginBottom: 14,
    width: '100%',
  },
  pointHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  pointTitleGroup: { flex: 1 },
  cardTitle: {
    color: EcoLogTheme.colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  pointType: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 6,
    maxWidth: '48%',
  },
  statusApproved: { backgroundColor: '#DCFCE7' },
  statusPending: { backgroundColor: '#FEF3C7' },
  statusRejected: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: 10, fontWeight: '800' },
  statusApprovedText: { color: '#166534' },
  statusPendingText: { color: '#92400E' },
  statusRejectedText: { color: '#991B1B' },
  detailLabel: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 9,
  },
  detailText: {
    color: EcoLogTheme.colors.text,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  pointId: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 11,
    marginTop: 14,
  },
  messageCard: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: EcoLogTheme.colors.text,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  messageText: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  errorTitle: {
    color: '#991B1B',
    fontSize: 15,
    fontWeight: '800',
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  retryButton: {
    backgroundColor: EcoLogTheme.colors.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '700' },
  editBox: {
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    backgroundColor: EcoLogTheme.colors.background,
  },
  editTitle: {
    color: EcoLogTheme.colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  formLabel: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 10,
    color: EcoLogTheme.colors.text,
    fontSize: 14,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  option: {
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: EcoLogTheme.colors.surface,
  },
  optionSelected: {
    backgroundColor: '#E4F3E8',
    borderColor: EcoLogTheme.colors.primary,
  },
  optionText: {
    color: EcoLogTheme.colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  optionTextSelected: {
    color: EcoLogTheme.colors.primary,
    fontWeight: '800',
  },
  formHint: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  formError: {
    color: '#991B1B',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: EcoLogTheme.colors.text,
    fontWeight: '700',
  },
  saveButton: {
    flex: 1,
    backgroundColor: EcoLogTheme.colors.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  availabilitySection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: EcoLogTheme.colors.border,
  },
  activeText: {
    color: '#166534',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
  inactiveText: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
  availabilityButton: {
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  activateButton: { backgroundColor: '#166534' },
  deactivateButton: { backgroundColor: '#B45309' },
  disabledButton: { opacity: 0.55 },
  availabilityButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  editButton: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  editButtonText: {
    color: EcoLogTheme.colors.primary,
    fontWeight: '800',
  },
  successMessage: {
    color: EcoLogTheme.colors.primary,
    fontWeight: '700',
    marginBottom: 12,
  },
  aviso: {
    color: EcoLogTheme.colors.text,
    fontSize: 16,
    marginBottom: 16,
  },
  link: {
    color: EcoLogTheme.colors.primary,
    fontWeight: '700',
  },
  newPointButton: {
    backgroundColor: EcoLogTheme.colors.primary,
    borderRadius: 10,
    padding: 13,
    alignItems: 'center',
    marginBottom: 16,
  },
  newPointButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  logoutTopButton: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  logoutTopText: {
    color: EcoLogTheme.colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  backAdminButton: {
    backgroundColor: '#E4F3E8',
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backAdminText: {
    color: EcoLogTheme.colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  phoneSheetOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '88%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  modalHandleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  modalPreTitulo: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orientacaoRecusa: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 12,
  },
  inputSecaoLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputWrapperGeral: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    backgroundColor: '#F8FAFC',
  },
  textInputGeral: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
  },
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#15803D',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 8,
  },
  dropdownEmoji: {
    fontSize: 18,
  },
  dropdownValor: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  dropdownListContainer: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    gap: 8,
  },
  dropdownItemAtivo: {
    backgroundColor: '#F0FDF4',
  },
  dropdownItemTexto: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  pesoInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  pesoTextInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
  },
  pesoUnidade: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  impactoEstimadoBox: {
    backgroundColor: '#F7FAF7',
    borderWidth: 1.5,
    borderColor: '#DCFCE7',
    borderRadius: 18,
    padding: 14,
    marginTop: 14,
  },
  impactoEstimadoTitulo: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  impactoEstimadoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  estimadoMiniBox: {
    flex: 1,
    alignItems: 'center',
  },
  estimadoValor: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  estimadoLabel: {
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 1,
  },
  obsInput: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    height: 70,
    fontSize: 13,
    color: '#1E293B',
    textAlignVertical: 'top',
  },
  btnConfirmarTriagem: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  btnConfirmarTexto: {
    color: '#065F46',
    fontSize: 14,
    fontWeight: '800',
  },

  // Calendário no modal do Gestor
  calendarioBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 10,
  },
  calendarioHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  btnMesNav: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mesAnoTexto: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  semanaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 4,
    marginBottom: 4,
  },
  semanaDiaTexto: {
    width: 32,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
  },
  diasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  diaCelularVazio: {
    width: '14.28%',
    height: 32,
  },
  diaCelularBtn: {
    width: '14.28%',
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  diaCelularSelecionado: {
    backgroundColor: '#15803D',
  },
  diaCelularDesabilitado: {
    opacity: 0.35,
  },
  diaCelularTexto: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  diaCelularTextoSelecionado: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  horariosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chipHorario: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipHorarioAtivo: {
    backgroundColor: '#15803D',
    borderColor: '#15803D',
  },
  chipHorarioTexto: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  chipHorarioTextoAtivo: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  inputTexto: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    height: 64,
    fontSize: 12,
    color: '#0F172A',
    textAlignVertical: 'top',
    marginTop: 4,
  },
  btnSalvarModal: {
    backgroundColor: '#15803D',
    borderRadius: 12,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  btnSalvarModalTexto: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
infoBoxReagendamento: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  infoBoxCancelado: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  infoBoxTitulo: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0369A1',
  },
  infoBoxTexto: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0C4A6E',
    marginTop: 2,
  },
  infoBoxSubtexto: {
    fontSize: 11.5,
    color: '#475569',
    marginTop: 4,
  },

});