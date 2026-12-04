import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../src/components/Header';
import { pontosAPI, agendamentosAPI } from '../../src/services/api';
import { mensagemDaApi } from '../../src/services/erros';
import { TipoAgendamento } from '../../src/types/api';
import {
  Colors,
  Typography,
  Spacing,
  BorderRadius,
  Shadows,
} from '../../src/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Mapeamento correto dos IDs conforme a tabela categoria_material do DBeaver
const CATEGORIAS_AGENDAMENTO = [
  { id: '1', nome: 'Eletrônicos', icone: 'laptop-outline', chaves: ['eletrônico', 'eletronico', 'e-waste'] },
  { id: '2', nome: 'Óleo Vegetal', icone: 'funnel-outline', chaves: ['óleo', 'oleo'] },
  { id: '3', nome: 'Agasalhos e Roupas', icone: 'shirt-outline', chaves: ['agasalho', 'roupa'] },
  { id: '4', nome: 'Móveis e Volumosos', icone: 'bed-outline', chaves: ['móve', 'move', 'volumoso'] },
  { id: '5', nome: 'Recicláveis Secos', icone: 'cube-outline', chaves: ['papel', 'recicláv', 'reciclav', 'plástico', 'metal'] },
  { id: '10', nome: 'Eletrodomésticos', icone: 'tv-outline', chaves: ['eletrodoméstico', 'eletrodomestico'] },
];

// Fallback apenas se a API retornar um ponto antigo sem categoria_ids/materiais_aceitos
const MAPA_PONTO_CATEGORIAS_BANCO: Record<number, number[]> = {
  1: [5, 6],
  2: [1, 2],
  3: [3, 4],
  4: [5],
  5: [1, 2, 3, 5],
  7: [1, 3, 4],
  8: [11],
  9: [1, 2, 3],
  10: [2],
};

const HORARIOS_BASE = ['08:30', '09:30', '10:30', '14:00', '15:30', '16:30'];
const ANTECEDENCIA_MINIMA_MINUTOS = 30;

function filtrarHorariosParaOffset(offset: number): string[] {
  if (offset > 0) return HORARIOS_BASE;

  const agora = new Date();
  const limiteMinutos = agora.getHours() * 60 + agora.getMinutes() + ANTECEDENCIA_MINIMA_MINUTOS;

  return HORARIOS_BASE.filter((h) => {
    const [hora, min] = h.split(':').map(Number);
    return hora * 60 + min > limiteMinutos;
  });
}

function formatarDataCurta(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}`;
}

function obterNomeDia(offset: number): string {
  if (offset === 0) return 'Hoje';
  if (offset === 1) return 'Amanhã';
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return `${diasSemana[d.getDay()]}, ${formatarDataCurta(offset)}`;
}

export default function NovoAgendamentoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    ponto_id?: string;
    ponto_nome?: string;
    categoria_id?: string;
  }>();

  const horariosHoje = useMemo(() => filtrarHorariosParaOffset(0), []);
  const hojeTemHorario = horariosHoje.length > 0;

  const [tipo, setTipo] = useState<TipoAgendamento>('ENTREGA');
  const [pontos, setPontos] = useState<any[]>([]);
  const [pontoId, setPontoId] = useState<string>(params.ponto_id || '');
  const [categoriaId, setCategoriaId] = useState<string>(params.categoria_id || '1');
  const [diaOffset, setDiaOffset] = useState<number>(hojeTemHorario ? 0 : 1);
  const [horarioSelecionado, setHorarioSelecionado] = useState<string>(
    hojeTemHorario ? horariosHoje[0] : '09:30'
  );
  const [quantidade, setQuantidade] = useState<string>('');
  const [observacoes, setObservacoes] = useState<string>('');

  const [enderecoRecolhimento, setEnderecoRecolhimento] = useState<string>('');
  const [bairroRecolhimento, setBairroRecolhimento] = useState<string>('');
  const [focusedInput, setFocusedInput] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [loadingPontos, setLoadingPontos] = useState<boolean>(true);
  const [erroForm, setErroForm] = useState<string>('');

  const categoriaAtualObj = CATEGORIAS_AGENDAMENTO.find((c) => c.id === categoriaId);

  // Horários válidos para a data atualmente selecionada
  const horariosDisponiveis = useMemo(
    () => filtrarHorariosParaOffset(diaOffset),
    [diaOffset]
  );

  // Garante que o horário selecionado sempre exista na lista filtrada ao trocar o dia
  useEffect(() => {
    if (horariosDisponiveis.length > 0 && !horariosDisponiveis.includes(horarioSelecionado)) {
      setHorarioSelecionado(horariosDisponiveis[0]);
    }
  }, [horariosDisponiveis, horarioSelecionado]);

  // Validação se o ponto de coleta aceita a categoria selecionada
  const pontoAceitaCategoria = (ponto: any, catId: string) => {
    const numericPontoId = Number(ponto.id);
    const numericCatId = Number(catId);
    const cat = CATEGORIAS_AGENDAMENTO.find((c) => c.id === catId);

    // 1. Verifica IDs numéricos vindos da API (categoria_ids)
    if (Array.isArray(ponto.categoria_ids) && ponto.categoria_ids.length > 0) {
      if (ponto.categoria_ids.some((id: any) => Number(id) === numericCatId)) {
        return true;
      }
    }

    // 2. Verifica nomes ou objetos vindos da API (materiais_aceitos / materiais / categorias)
    const materiais = ponto.materiais_aceitos || ponto.materiais || ponto.categorias;
    if (Array.isArray(materiais) && materiais.length > 0) {
      const aceitaPelaApi = materiais.some((item: any) => {
        if (typeof item === 'number') {
          return item === numericCatId;
        }
        if (typeof item === 'string') {
          if (item.trim() === String(catId)) return true;
          const str = item.toLowerCase();
          return cat
            ? cat.chaves.some((chave) => str.includes(chave)) || str.includes(cat.nome.toLowerCase())
            : false;
        }
        if (item && typeof item === 'object') {
          if (String(item.id) === String(catId)) return true;
          const nomeObj = (item.nome || item.descricao || '').toLowerCase();
          return cat
            ? cat.chaves.some((chave) => nomeObj.includes(chave)) || nomeObj.includes(cat.nome.toLowerCase())
            : false;
        }
        return false;
      });

      if (aceitaPelaApi) return true;
    }

    // 3. Fallback estático caso a API ainda não tenha retornado categorias para esse ponto
    const semDadosApi =
      (!Array.isArray(ponto.categoria_ids) || ponto.categoria_ids.length === 0) &&
      (!Array.isArray(materiais) || materiais.length === 0);

    if (semDadosApi) {
      const categoriasDoPontoNoBanco = MAPA_PONTO_CATEGORIAS_BANCO[numericPontoId];
      if (categoriasDoPontoNoBanco && categoriasDoPontoNoBanco.length > 0) {
        return categoriasDoPontoNoBanco.includes(numericCatId);
      }
      return true;
    }

    return false;
  };

  useEffect(() => {
    const fetchPontos = async () => {
      try {
        setLoadingPontos(true);
        const response: any = await pontosAPI.listar();
        const lista = Array.isArray(response)
          ? response
          : response?.pontos || response?.data || [];
        setPontos(lista);

        if (lista.length > 0) {
          // Se veio ponto_id na URL (ex: ?ponto_id=12), prioriza ele e ajusta a categoria se necessário
          if (params.ponto_id) {
            const pontoAlvo = lista.find((p: any) => String(p.id) === String(params.ponto_id));
            if (pontoAlvo) {
              setPontoId(String(pontoAlvo.id));
              if (!params.categoria_id && !pontoAceitaCategoria(pontoAlvo, categoriaId)) {
                const primeiraCatCompat = CATEGORIAS_AGENDAMENTO.find((c) =>
                  pontoAceitaCategoria(pontoAlvo, c.id)
                );
                if (primeiraCatCompat) {
                  setCategoriaId(primeiraCatCompat.id);
                }
              }
              return;
            }
          }

          const compat = lista.find((p: any) => pontoAceitaCategoria(p, categoriaId));
          setPontoId(compat ? String(compat.id) : String(lista[0].id));
        }
      } catch (err) {
        console.warn('Erro ao carregar pontos do banco:', err);
      } finally {
        setLoadingPontos(false);
      }
    };
    fetchPontos();
  }, []);

  const pontosCompativeis = pontos.filter((p) => pontoAceitaCategoria(p, categoriaId));

  useEffect(() => {
    if (pontosCompativeis.length > 0) {
      const jaSelecionadoECompativel = pontosCompativeis.some((p) => String(p.id) === String(pontoId));
      if (!jaSelecionadoECompativel) {
        setPontoId(String(pontosCompativeis[0].id));
      }
    } else {
      setPontoId('');
    }
  }, [categoriaId, pontos]);

  const opcoesData = useMemo(() => {
    const offsets = hojeTemHorario ? [0, 1, 2, 3, 4] : [1, 2, 3, 4];
    return offsets.map((offset) => {
      const slots = filtrarHorariosParaOffset(offset);
      return {
        offset,
        label: obterNomeDia(offset),
        sub:
          offset <= 1
            ? `${formatarDataCurta(offset)} (${slots.length} horários)`
            : `${slots.length} horários`,
      };
    });
  }, [hojeTemHorario]);

  const construirDataIso = () => {
    const dataAlvo = new Date();
    dataAlvo.setDate(dataAlvo.getDate() + diaOffset);

    const [horas, minutos] = horarioSelecionado.split(':').map(Number);
    dataAlvo.setHours(horas, minutos, 0, 0);

    return dataAlvo.toISOString().replace(/\.\d{3}Z$/, 'Z');
  };

  const obterNomesMateriaisPonto = (ponto: any) => {
    const mats = ponto.materiais_aceitos || ponto.materiais || ponto.categorias;
    if (Array.isArray(mats) && mats.length > 0) {
      return mats.map((m: any) => (typeof m === 'object' ? m.nome : m)).join(', ');
    }
    if (Array.isArray(ponto.categoria_ids) && ponto.categoria_ids.length > 0) {
      return CATEGORIAS_AGENDAMENTO.filter((c) =>
        ponto.categoria_ids.some((id: any) => Number(id) === Number(c.id))
      )
        .map((c) => c.nome)
        .join(', ');
    }
    const catIds = MAPA_PONTO_CATEGORIAS_BANCO[Number(ponto.id)];
    if (catIds && catIds.length > 0) {
      return CATEGORIAS_AGENDAMENTO.filter((c) => catIds.includes(Number(c.id)))
        .map((c) => c.nome)
        .join(', ');
    }
    return 'Materiais recicláveis específicos';
  };

  const handleSelecionarCategoria = (novaCatId: string) => {
    setCategoriaId(novaCatId);
    setErroForm('');
  };

  const handleSubmit = async () => {
    setErroForm('');

    if (!pontoId && tipo === 'ENTREGA') {
      setErroForm('Por favor, selecione um ecoponto compatível para a entrega.');
      return;
    }

    if (tipo === 'RECOLHIMENTO' && (!enderecoRecolhimento.trim() || !bairroRecolhimento.trim())) {
      setErroForm('Informe a rua e o bairro para a recolha em Nova Lima.');
      return;
    }

    const horariosAindaValidos = filtrarHorariosParaOffset(diaOffset);
    if (!horariosAindaValidos.includes(horarioSelecionado)) {
      setErroForm('Este horário acabou de passar. Selecione um horário futuro.');
      if (horariosAindaValidos.length > 0) {
        setHorarioSelecionado(horariosAindaValidos[0]);
      } else {
        setDiaOffset(1);
        setHorarioSelecionado('09:30');
      }
      return;
    }

    setSubmitting(true);

    try {
      const dataIsoFinal = construirDataIso();
      const idPontoFinal = Number(pontoId);
      const idCategoriaFinal = Number(categoriaId);


      const payloadApi = {
        ponto_id: idPontoFinal,
        categoria_id: idCategoriaFinal,
        data_hora: dataIsoFinal,
        tipo: tipo,
        quantidade: quantidade.trim() || undefined,
        observacoes: observacoes.trim() || undefined,
      };

      const respostaBackend = await agendamentosAPI.criar(payloadApi);
      const agendamentoCriadoBackend = respostaBackend?.agendamento || respostaBackend;

      if (!agendamentoCriadoBackend?.id) {
        throw new Error('O backend não confirmou a criação do agendamento.');
      }

      // A agenda lê os agendamentos do servidor; não há mais cópia local compartilhada.
      router.replace('/(tabs)/agenda');
    } catch (err: any) {
      console.error('Erro geral ao agendar:', err);
      setErroForm(mensagemDaApi(err, 'Erro ao processar agendamento. Tente novamente.'));
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Novo Agendamento"
        subtitle="Descarte consciente e doações em Nova Lima"
        showBack
        variant="gradient"
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 36 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {erroForm ? (
            <View style={styles.erroBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.erroBannerTexto}>{erroForm}</Text>
            </View>
          ) : null}

          {/* 1. Modalidade */}
          <Text style={styles.sectionTitle}>1. Modalidade de Descarte ou Doação</Text>
          <View style={styles.tipoContainer}>
            <TouchableOpacity
              style={[
                styles.tipoCard,
                tipo === 'ENTREGA' && styles.tipoCardActive,
              ]}
              onPress={() => setTipo('ENTREGA')}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.tipoIconCircle,
                  tipo === 'ENTREGA' && styles.tipoIconCircleActive,
                ]}
              >
                <Ionicons
                  name="cube-outline"
                  size={24}
                  color={tipo === 'ENTREGA' ? '#FFFFFF' : Colors.primary}
                />
              </View>
              <Text
                style={[
                  styles.tipoTitle,
                  tipo === 'ENTREGA' && styles.tipoTitleActive,
                ]}
              >
                Entrega Voluntária
              </Text>
              <Text style={styles.tipoSubtitle}>
                Leva diretamente até um Ecoponto parceiro
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tipoCard,
                tipo === 'RECOLHIMENTO' && styles.tipoCardActive,
              ]}
              onPress={() => setTipo('RECOLHIMENTO')}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.tipoIconCircle,
                  tipo === 'RECOLHIMENTO' && styles.tipoIconCircleActive,
                ]}
              >
                <Ionicons
                  name="car-outline"
                  size={24}
                  color={tipo === 'RECOLHIMENTO' ? '#FFFFFF' : Colors.primary}
                />
              </View>
              <Text
                style={[
                  styles.tipoTitle,
                  tipo === 'RECOLHIMENTO' && styles.tipoTitleActive,
                ]}
              >
                Recolha ao Domicílio
              </Text>
              <Text style={styles.tipoSubtitle}>
                Recolha agendada para itens volumosos
              </Text>
            </TouchableOpacity>
          </View>

          {/* 2. Categoria do Resíduo */}
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>2. O que você vai descartar ou doar?</Text>
            <Text style={styles.sectionSubHelp}>
              Selecione o tipo de material para filtrar os locais que aceitam este item:
            </Text>
            <View style={styles.categoryGrid}>
              {CATEGORIAS_AGENDAMENTO.map((c) => {
                const isSelected = categoriaId === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.categoryCard,
                      isSelected && styles.categoryCardSelected,
                    ]}
                    onPress={() => handleSelecionarCategoria(c.id)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={c.icone as any}
                      size={20}
                      color={isSelected ? Colors.primary : Colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.categoryCardText,
                        isSelected && styles.categoryCardTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {c.nome}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 3. Seleção do Local */}
          {tipo === 'ENTREGA' ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>3. Selecione o Ecoponto</Text>

              {loadingPontos ? (
                <ActivityIndicator color={Colors.primary} style={{ marginVertical: 12 }} />
              ) : pontosCompativeis.length === 0 ? (
                <View style={styles.emptyPontosBox}>
                  <Ionicons name="information-circle-outline" size={28} color="#D97706" />
                  <Text style={styles.emptyPontosTitulo}>
                    Nenhum ecoponto cadastrado aceita {categoriaAtualObj?.nome} no momento
                  </Text>
                  <Text style={styles.emptyPontosSub}>
                    Selecione outra categoria ou escolha a opção de Recolha ao Domicílio.
                  </Text>
                </View>
              ) : (
                <View style={styles.pontosList}>
                  {pontosCompativeis.map((p) => {
                    const isSelected = pontoId === String(p.id);
                    const materiaisTexto = obterNomesMateriaisPonto(p);

                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[
                          styles.pontoOption,
                          isSelected && styles.pontoOptionSelected,
                        ]}
                        onPress={() => setPontoId(String(p.id))}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                          size={20}
                          color={isSelected ? Colors.primary : '#94A3B8'}
                          style={{ marginRight: 12, marginTop: 2 }}
                        />

                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.pontoOptionName,
                              isSelected && styles.pontoOptionNameSelected,
                            ]}
                          >
                            {p.nome}
                          </Text>

                          <Text style={styles.pontoOptionAddress} numberOfLines={1}>
                            📍 {p.endereco || 'Nova Lima, MG'}
                          </Text>

                          <View style={styles.materiaisAceitosBox}>
                            <Text style={styles.materiaisAceitosTitulo}>Aceita:</Text>
                            <Text style={styles.materiaisAceitosLista} numberOfLines={2}>
                              {materiaisTexto}
                            </Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionTitle}>3. Endereço para Recolha em Nova Lima</Text>

              <Text style={styles.subLabel}>Rua e Número</Text>
              <View
                style={[
                  styles.inputWrapper,
                  focusedInput === 'end' && styles.inputFocused,
                  { marginBottom: 12 },
                ]}
              >
                <Ionicons
                  name="location-outline"
                  size={20}
                  color={focusedInput === 'end' ? Colors.primary : Colors.textSecondary}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="Rua, número e complemento"
                  placeholderTextColor={Colors.textMuted}
                  value={enderecoRecolhimento}
                  onChangeText={setEnderecoRecolhimento}
                  onFocus={() => setFocusedInput('end')}
                  onBlur={() => setFocusedInput(null)}
                />
              </View>

              <Text style={styles.subLabel}>Bairro</Text>
              <View
                style={[
                  styles.inputWrapper,
                  focusedInput === 'bairro' && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="map-outline"
                  size={20}
                  color={focusedInput === 'bairro' ? Colors.primary : Colors.textSecondary}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="Ex: Centro, Jardim Canadá, Vila da Serra..."
                  placeholderTextColor={Colors.textMuted}
                  value={bairroRecolhimento}
                  onChangeText={setBairroRecolhimento}
                  onFocus={() => setFocusedInput('bairro')}
                  onBlur={() => setFocusedInput(null)}
                />
              </View>
            </View>
          )}

          {/* 4. Data e Período */}
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>4. Data e Horário Preferencial</Text>
            {!hojeTemHorario && (
              <Text style={styles.sectionSubHelp}>
                Os horários de hoje já encerraram. Exibindo datas disponíveis a partir de amanhã:
              </Text>
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.datesRow}>
              {opcoesData.map((d) => {
                const isSelected = diaOffset === d.offset;
                return (
                  <TouchableOpacity
                    key={d.label}
                    style={[styles.dateChip, isSelected && styles.dateChipSelected]}
                    onPress={() => setDiaOffset(d.offset)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.dateChipText,
                        isSelected && styles.dateChipTextSelected,
                      ]}
                    >
                      {d.label}
                    </Text>
                    <Text
                      style={[
                        styles.dateChipSub,
                        isSelected && styles.dateChipSubSelected,
                      ]}
                    >
                      {d.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.subLabel, { marginTop: 14 }]}>
              Horários Disponíveis ({formatarDataCurta(diaOffset)})
            </Text>
            <View style={styles.timeSlotsRow}>
              {horariosDisponiveis.map((h) => {
                const isSelected = horarioSelecionado === h;
                return (
                  <TouchableOpacity
                    key={h}
                    style={[styles.timeSlot, isSelected && styles.timeSlotSelected]}
                    onPress={() => setHorarioSelecionado(h)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.timeSlotText,
                        isSelected && styles.timeSlotTextSelected,
                      ]}
                    >
                      {h}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 5. Volume e Observações */}
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>5. Detalhes Adicionais</Text>

            <Text style={styles.subLabel}>Volume / Quantidade Estimada</Text>
            <View
              style={[
                styles.inputWrapper,
                focusedInput === 'qtd' && styles.inputFocused,
              ]}
            >
              <Ionicons
                name="cube-outline"
                size={20}
                color={focusedInput === 'qtd' ? Colors.primary : Colors.textSecondary}
                style={{ marginRight: 10 }}
              />
              <TextInput
                style={styles.textInput}
                placeholder="Ex: 2 caixas médias, 5L de óleo, 1 computador"
                placeholderTextColor={Colors.textMuted}
                value={quantidade}
                maxLength={100}
                onChangeText={setQuantidade}
                onFocus={() => setFocusedInput('qtd')}
                onBlur={() => setFocusedInput(null)}
              />
            </View>

            <Text style={[styles.subLabel, { marginTop: 12 }]}>Observações e Orientações (Opcional)</Text>
            <View
              style={[
                styles.inputWrapper,
                focusedInput === 'obs' && styles.inputFocused,
                { height: 76, alignItems: 'flex-start', paddingTop: 10 },
              ]}
            >
              <TextInput
                style={[styles.textInput, { height: 56, textAlignVertical: 'top' }]}
                placeholder="Ex: Material já higienizado, portão lateral..."
                placeholderTextColor={Colors.textMuted}
                multiline
                value={observacoes}
                maxLength={500}
                onChangeText={setObservacoes}
                onFocus={() => setFocusedInput('obs')}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
          </View>

          {/* Card de Impacto Previsto */}
          <View style={styles.rewardCard}>
            <Ionicons name="sparkles" size={24} color={Colors.primary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.rewardTitle}>Impacto Estimado da Ação</Text>
              <Text style={styles.rewardSubtitle}>
                Após a triagem física no ecoponto, este descarte creditará até +100 pontos e atualizará seu balanço ecológico!
              </Text>
            </View>
          </View>

          {/* Botão de Envio */}
          <TouchableOpacity
            style={styles.submitButtonContainer}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.primaryGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitButton}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <View style={styles.submitContent}>
                  <Ionicons name="checkmark-done" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.submitButtonText}>Confirmar Agendamento</Text>
                </View>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: 16,
  },
  erroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
    borderRadius: BorderRadius.md,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  erroBannerTexto: {
    color: '#B91C1C',
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.medium,
    flex: 1,
  },
  sectionTitle: {
    fontSize: Typography.fontSizes.base + 1,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  sectionSubHelp: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 12,
  },
  emptyPontosBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginVertical: 8,
  },
  emptyPontosTitulo: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
    marginTop: 6,
    textAlign: 'center',
  },
  emptyPontosSub: {
    fontSize: 11,
    color: '#B45309',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  sectionBlock: {
    marginBottom: 22,
  },
  subLabel: {
    fontSize: Typography.fontSizes.xs + 1,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  tipoContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 22,
  },
  tipoCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.card,
    padding: 16,
    borderWidth: 2,
    borderColor: Colors.borderLight,
    alignItems: 'center',
    ...Shadows.card,
  },
  tipoCardActive: {
    borderColor: Colors.primary,
    backgroundColor: '#F7FCF8',
  },
  tipoIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  tipoIconCircleActive: {
    backgroundColor: Colors.primary,
  },
  tipoTitle: {
    fontSize: Typography.fontSizes.sm + 1,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  tipoTitleActive: {
    color: Colors.primary,
  },
  tipoSubtitle: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 14,
  },
  pontosList: {
    gap: 12,
  },
  pontoOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    ...Shadows.card,
  },
  pontoOptionSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#F7FCF8',
  },
  pontoOptionName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  pontoOptionNameSelected: {
    color: Colors.primary,
  },
  pontoOptionAddress: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  materiaisAceitosBox: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    gap: 4,
  },
  materiaisAceitosTitulo: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  materiaisAceitosLista: {
    fontSize: 10,
    color: '#64748B',
    flex: 1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    height: 52,
  },
  inputFocused: {
    borderColor: Colors.primary,
  },
  textInput: {
    flex: 1,
    fontSize: Typography.fontSizes.base,
    color: Colors.textPrimary,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  categoryCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  categoryCardText: {
    fontSize: Typography.fontSizes.xs + 1,
    fontWeight: Typography.fontWeights.medium,
    color: Colors.textPrimary,
    marginLeft: 8,
    flex: 1,
  },
  categoryCardTextSelected: {
    color: Colors.primary,
    fontWeight: Typography.fontWeights.bold,
  },
  datesRow: {
    gap: 10,
    marginBottom: 6,
  },
  dateChip: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    marginRight: 10,
    alignItems: 'center',
  },
  dateChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  dateChipText: {
    fontSize: Typography.fontSizes.sm,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.textPrimary,
  },
  dateChipTextSelected: {
    color: '#FFFFFF',
  },
  dateChipSub: {
    fontSize: Typography.fontSizes.xs - 1,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  dateChipSubSelected: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  timeSlotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeSlot: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  timeSlotSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  timeSlotText: {
    fontSize: Typography.fontSizes.xs + 1,
    fontWeight: Typography.fontWeights.semibold,
    color: Colors.textPrimary,
  },
  timeSlotTextSelected: {
    color: '#FFFFFF',
  },
  rewardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.card,
    padding: 16,
    marginBottom: 20,
  },
  rewardTitle: {
    fontSize: Typography.fontSizes.sm + 1,
    fontWeight: Typography.fontWeights.bold,
    color: Colors.primary,
  },
  rewardSubtitle: {
    fontSize: Typography.fontSizes.xs + 1,
    color: Colors.textPrimary,
    marginTop: 2,
    lineHeight: 16,
  },
  submitButtonContainer: {
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    ...Shadows.floating,
  },
  submitButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: Typography.fontSizes.base,
    fontWeight: Typography.fontWeights.bold,
    color: '#FFFFFF',
  },
});