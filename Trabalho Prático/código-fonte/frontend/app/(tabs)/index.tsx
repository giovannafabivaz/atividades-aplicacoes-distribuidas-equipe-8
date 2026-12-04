import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  TextInput,
  Linking,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { useImpactoCidadao } from '../../src/hooks/useImpactoCidadao';
import { calcularPrevia, nivelPorPontos, PONTOS_POR_KG } from '../../src/constants/impacto';
import { formatarIndicador } from '../../src/constants/impacto';

interface MaterialOption {
  id: string;
  nome: string;
  icone: string;
  co2_kg_por_kg?: number;
  agua_l_por_kg?: number;
  descricao?: string;
  comoPreparar?: string;
  impacto?: string;
  fonteNome?: string;
  fonteUrl?: string;
}

const CATEGORIAS_INFO: MaterialOption[] = [
  {
    id: 'eletronicos',
    nome: 'Eletrônicos (e-waste)',
    icone: '💻',
    descricao: 'Celulares, cabos, notebooks, baterias, pilhas, placas e eletroportáteis.',
    comoPreparar:
      '• Desconecte todas as baterias quando possível.\n• Apague dados pessoais e formate dispositivos como celulares e computadores.\n• Isole os polos de pilhas e baterias com fita crepe para evitar faíscas.\n• Não desmonte monitores de tubo ou telas quebradas em casa.',
    impacto:
      'Evita a contaminação do solo e lençol freático por mercúrio, chumbo e cádmio, além de recuperar metais nobres como ouro, prata e cobre.',
    fonteNome: 'ABREE (Guia Oficial de Descarte de Eletroeletrônicos)',
    fonteUrl: 'https://abree.org.br/descarte-de-eletroeletronicos-e-eletrodomesticos-sem-uso-onde-fazer',
  },
  {
    id: 'roupas',
    nome: 'Roupas e Têxteis',
    icone: '👕',
    descricao: 'Peças de vestuário, calçados, roupas de cama, mesa, banho e retalhos.',
    comoPreparar:
      '• As peças devem estar higienizadas (lavadas) e completamente secas para não mofar.\n• Amarre calçados em pares pelos cadarços para que não se separem.\n• Embale em sacolas fechadas para proteger da chuva durante o transporte.',
    impacto:
      'Itens em bom estado são encaminhados para projetos comunitários e tecidos desgastados viram estopa industrial ou fibra desfibrada.',
    fonteNome: 'Recicla Sampa (Guia de Destinação de Tecidos e Roupas)',
    fonteUrl: 'https://www.reciclasampa.com.br/artigo/saiba-onde-descartar-tecidos-em-sao-paulo',
  },
  {
    id: 'oleo',
    nome: 'Óleo Vegetal Usado',
    icone: '🛢️',
    descricao: 'Óleo de cozinha residual utilizado em frituras residenciais.',
    comoPreparar:
      '• Espere o óleo esfriar completamente antes de manusear.\n• Use um funil e peneira para remover restos de alimentos.\n• Guarde em garrafas PET transparentes e bem vedadas.\n• Nunca descarte na pia, vaso sanitário ou bueiros!',
    impacto:
      '1 litro de óleo descartado incorretamente pode contaminar até 25 mil litros de água. No ecoponto, ele é transformado em sabão ecológico ou biodiesel.',
    fonteNome: 'Óleo Sustentável (Passo a Passo para o Descarte)',
    fonteUrl: 'https://www.oleosustentavel.org.br/ciclo-do-oleo#descarte',
  },
  {
    id: 'moveis',
    nome: 'Móveis e Madeiras',
    icone: '🪑',
    descricao: 'Mesas, cadeiras, estrados, estantes, portas de madeira e paletes.',
    comoPreparar:
      '• Remova pregos aparentes ou entorte-os com martelo para evitar acidentes.\n• Desmonte peças volumosas (tampo, pés, gavetas) para facilitar o transporte.\n• Guarde parafusos em saquinhos colados à peça caso pretenda doar.',
    impacto:
      'Madeiras conservadas ganham nova vida em marcenarias comunitárias e oficinas de restauro, evitando acúmulo em vias públicas.',
    fonteNome: 'Recicla Sampa (Como Descartar Móveis Velhos e Grandes Volumes)',
    fonteUrl: 'https://www.reciclasampa.com.br/artigo/saiba-como-descartar-moveis-velhos-em-sp',
  },
  {
    id: 'papel',
    nome: 'Papel e Papelão',
    icone: '📦',
    descricao: 'Caixas de papelão, folhas de sulfite, jornais, revistas, cadernos e cartolinas.',
    comoPreparar:
      '• Mantenha o papel sempre seco e limpo de gordura ou restos de comida.\n• Desmonte e achate todas as caixas de papelão para compactar o volume.\n• Retire grampos grandes, espirais plásticas/metálicas e fitas adesivas grossas.',
    impacto:
      'Poupa árvores, economiza até 80% de água e energia em comparação à celulose virgem e apoia diretamente catadores e cooperativas.',
    fonteNome: 'Recicla Sampa (Como Descartar Papel e Papelão Corretamente)',
    fonteUrl: 'https://www.reciclasampa.com.br/artigo/como-descartar-corretamente-papel-para-reciclagem',
  },
];

// Somente ícones; os fatores de impacto vêm da API (GET /api/materiais).
const CATEGORIAS_TRIAGEM: { nome: string; icone: string }[] = [
  { nome: 'Eletrônicos', icone: '💻' },
  { nome: 'Óleo de Cozinha', icone: '🛢️' },
  { nome: 'Roupas', icone: '👕' },
  { nome: 'Móveis', icone: '🪑' },
  { nome: 'Plástico / Recicláveis', icone: '🧴' },
  { nome: 'Vidro', icone: '🍾' },
  { nome: 'Pilha e Baterias', icone: '🔋' },
  { nome: 'Papel e Papelão', icone: '📦' },
];

/** Material do simulador, com fatores do servidor. */
type MaterialSimulador = {
  id: string;
  nome: string;
  icone: string;
  agua_l_por_kg?: number | string | null;
  co2_kg_por_kg?: number | string | null;
  energia_kwh_por_kg?: number | string | null;
};

export function obterIconeMaterial(nomeMaterial?: string): string {
  const texto = (nomeMaterial || '').toLowerCase();

  const encontrada = CATEGORIAS_TRIAGEM.find((cat) => {
    const nomeCat = cat.nome.toLowerCase();
    return texto.includes(nomeCat) || nomeCat.includes(texto);
  });
  if (encontrada) return encontrada.icone;

  if (texto.includes('óleo') || texto.includes('oleo')) return '🛢️';
  if (texto.includes('eletrôn') || texto.includes('eletron') || texto.includes('e-waste')) return '💻';
  if (texto.includes('roupa') || texto.includes('têxtil') || texto.includes('textil')) return '👕';
  if (texto.includes('móve') || texto.includes('move') || texto.includes('madeira')) return '🪑';
  if (texto.includes('plást') || texto.includes('plast')) return '🧴';
  if (texto.includes('vidro')) return '🍾';
  if (texto.includes('pilha') || texto.includes('bateria')) return '🔋';
  if (texto.includes('papel') || texto.includes('papelão') || texto.includes('papelao')) return '📦';

  return '♻️';
}

export default function HomeScreen() {
  const router = useRouter();
  const { usuario } = useAuth() as any;

  const [categoriaInfoModal, setCategoriaInfoModal] = useState<MaterialOption | null>(null);
  const [atividadesRecentes, setAtividadesRecentes] = useState<any[]>([]);
  const { impacto } = useImpactoCidadao();
  const [materiaisSimulador, setMateriaisSimulador] = useState<MaterialSimulador[]>([]);

  const [modalVisivel, setModalVisivel] = useState(false);
  const [categoriaAberta, setCategoriaAberta] = useState(false);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<MaterialSimulador | null>(null);
  const [peso, setPeso] = useState('0.0');
  const categoriasScrollRef = useRef<ScrollView>(null);
  const [scrollCategoriasX, setScrollCategoriasX] = useState(0);

  const rolarCategorias = (direcao: 'esquerda' | 'direita') => {
    const passo = 180;
    const novaPosicao =
      direcao === 'direita' ? scrollCategoriasX + passo : Math.max(0, scrollCategoriasX - passo);

    categoriasScrollRef.current?.scrollTo({ x: novaPosicao, animated: true });
    setScrollCategoriasX(novaPosicao);
  };

  const carregarDadosDoBanco = useCallback(async () => {
    try {
      const resAgendamentos = await api.get('/agendamentos');
      setAtividadesRecentes(Array.isArray(resAgendamentos.data) ? resAgendamentos.data.slice(0, 3) : []);
    } catch {
      setAtividadesRecentes([]);
    }

    try {
      // Fatores do simulador: mesma fonte do cálculo no servidor.
      const resMateriais = await api.get('/materiais');
      const lista: MaterialSimulador[] = (Array.isArray(resMateriais.data) ? resMateriais.data : []).map(
        (m: any) => ({ ...m, id: String(m.id), icone: obterIconeMaterial(m.nome) })
      );
      setMateriaisSimulador(lista);
      setCategoriaSelecionada((atual) => atual ?? lista[0] ?? null);
    } catch {
      setMateriaisSimulador([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregarDadosDoBanco();
    }, [carregarDadosDoBanco])
  );

  const primeiroNome = usuario?.nome
    ? usuario.nome.split(' ')[0]
    : usuario?.nome_completo
    ? usuario.nome_completo.split(' ')[0]
    : 'Cidadão';

  // Indicadores do servidor (GET /api/usuarios/me/impacto), sem valores locais de reserva.
  const fmt = formatarIndicador;
  const co2Total = fmt(impacto.co2Kg);
  const aguaTotal = fmt(impacto.aguaL);
  const energiaTotal = fmt(impacto.energiaKwh);

  // Nível pela pontuação: mesma regra do Perfil.
  const { nivel: nivelUsuario, proximo: proximoNivel, meta: metaProximoNivel } = nivelPorPontos(impacto.pontos);
  const progressoPercentual = Math.min((impacto.pontos / metaProximoNivel) * 100, 100);

  const pesoNum = parseFloat(peso.replace(',', '.')) || 0;
  const previa = calcularPrevia(pesoNum, categoriaSelecionada);
  const co2Estimado = previa.co2Kg !== null ? fmt(previa.co2Kg) : '—';
  const aguaEstimada = previa.aguaL !== null ? `${fmt(previa.aguaL)} L` : '—';
  const pontosEstimados = pesoNum > 0 ? `+${previa.pontos}` : '—';

  const handleAgendarDaSimulacao = () => {
    setModalVisivel(false);
    setCategoriaAberta(false);
    setPeso('0.0');
    router.push('/agendamento/novo');
  };

  const handleAbrirFonte = async (url?: string) => {
    if (!url) return;
    try {
      const suportado = await Linking.canOpenURL(url);
      if (suportado) {
        await Linking.openURL(url);
      }
    } catch (e) {
      console.log('Não foi possível abrir o link da fonte:', e);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={['#1F7C46', '#268E52']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerCircleTop} />
          <View style={styles.headerCircleBottom} />

          <View style={styles.headerRow}>
            <View style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
              <Text style={styles.headerSaudacao}>Bem-vindo de volta,</Text>
              <Text style={styles.headerNome} numberOfLines={1}>Olá, {primeiroNome}! 👋</Text>
            </View>

            <TouchableOpacity style={styles.notifBtn} activeOpacity={0.8}>
              <Ionicons name="notifications" size={20} color="#FFFFFF" />
              <View style={styles.notifBadge} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.bodyWrapper}>
          {/* --- CARD SEU IMPACTO ECOLÓGICO --- */}
          <View style={styles.cardImpacto}>
            <View style={styles.impactoHeader}>
              <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                <Text style={styles.impactoSubtitulo}>SEU IMPACTO ECOLÓGICO</Text>
                <Text style={styles.impactoMes}>
                  {new Date()
                    .toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
                    .replace(' de ', ' ')
                    .replace(/^./, (c) => c.toUpperCase())}
                </Text>
              </View>

              <View style={styles.nivelBadge}>
                <Text style={styles.nivelTexto}>✦ {nivelUsuario}</Text>
              </View>
            </View>

            <View style={styles.metricasRow}>
              {/* CO2 Evitado */}
              <View style={[styles.metricaBox, { backgroundColor: '#EAF7EE' }]}>
                <Ionicons name="leaf" size={18} color="#16A34A" />
                <Text style={[styles.metricaValor, { color: '#14532D' }]}>
                  {co2Total} kg
                </Text>
                <Text style={styles.metricaRotulo}>CO₂ evitados</Text>
              </View>

              {/* Água Preservada */}
              <View style={[styles.metricaBox, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="water" size={18} color="#0284C7" />
                <Text style={[styles.metricaValor, { color: '#0369A1' }]}>
                  {aguaTotal} L
                </Text>
                <Text style={styles.metricaRotulo}>Água preservada</Text>
              </View>

              {/* Energia Salva */}
              <View style={[styles.metricaBox, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="flash" size={18} color="#D97706" />
                <Text style={[styles.metricaValor, { color: '#B45309' }]}>
                  {energiaTotal} kWh
                </Text>
                <Text style={styles.metricaRotulo}>Energia salva</Text>
              </View>
            </View>

            <View style={styles.progressoInfo}>
              <Text style={styles.progressoRotulo} numberOfLines={1}>
                {proximoNivel === null
                  ? 'Parabéns! Você atingiu o Nível Ouro'
                  : `Progresso para ${proximoNivel}`}
              </Text>
              <Text style={styles.progressoMetas}>
                {proximoNivel === null
                  ? `${impacto.pontos.toLocaleString('pt-BR')} pts`
                  : `${impacto.pontos.toLocaleString('pt-BR')} / ${metaProximoNivel.toLocaleString('pt-BR')} pts`}
              </Text>
            </View>
            <View style={styles.progressoTrilha}>
              <View style={[styles.progressoBarra, { width: `${progressoPercentual}%` }]} />
            </View>
          </View>

          <View style={styles.secaoHeaderRow}>
            <Text style={styles.secaoTitulo}>Categorias de Descarte</Text>

            <View style={styles.setasCategoriasRow}>
              <TouchableOpacity
                style={[styles.setaCategoriaBtn, scrollCategoriasX <= 0 && styles.setaCategoriaBtnDesativada]}
                onPress={() => rolarCategorias('esquerda')}
                activeOpacity={0.75}
                disabled={scrollCategoriasX <= 0}
              >
                <Ionicons name="chevron-back" size={15} color={scrollCategoriasX <= 0 ? '#94A3B8' : '#15803D'} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.setaCategoriaBtn}
                onPress={() => rolarCategorias('direita')}
                activeOpacity={0.75}
              >
                <Ionicons name="chevron-forward" size={15} color="#15803D" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            ref={categoriasScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => setScrollCategoriasX(e.nativeEvent.contentOffset.x)}
            scrollEventThrottle={16}
            contentContainerStyle={styles.categoriasScroll}
          >
            {CATEGORIAS_INFO.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.categoriaCard}
                activeOpacity={0.75}
                onPress={() => setCategoriaInfoModal(cat)}
              >
                <View style={styles.categoriaIconeBox}>
                  <Text style={{ fontSize: 22 }}>{cat.icone}</Text>
                </View>
                <Text style={styles.categoriaTexto} numberOfLines={1}>
                  {cat.nome.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* --- PONTOS DE COLETA --- */}
          <View style={styles.secaoHeaderRow}>
            <Text style={styles.secaoTitulo}>Pontos de Coleta</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/explorar')}>
              <Text style={styles.linkVerTodos}>Ver todos</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.mapaCard}>
            <View style={styles.radarBackground}>
              <View style={styles.radarGridLineHorizontal} />
              <View style={styles.radarGridLineVertical} />
              <View style={[styles.radarPin, { top: 20, left: '32%' }]}>
                <View style={styles.radarPinInner} />
              </View>
              <View style={[styles.radarPin, { top: 16, right: '28%' }]}>
                <View style={styles.radarPinInner} />
              </View>
              <View style={[styles.radarPin, { top: 60, right: '18%' }]}>
                <View style={styles.radarPinInner} />
              </View>

              <View style={styles.pinFlutuanteTag}>
                <Ionicons name="location-sharp" size={14} color="#EF4444" />
                <Text style={styles.pinFlutuanteTexto}>7 pontos próximos a você</Text>
              </View>
            </View>

            <View style={styles.mapaRodape}>
              <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                <Text style={styles.mapaTitulo} numberOfLines={1}>Pontos de coleta próximos</Text>
                <Text style={styles.mapaSubtitulo} numberOfLines={1}>Baseado na sua localização atual</Text>
              </View>

              <TouchableOpacity style={styles.btnVerMapa} onPress={() => router.push('/(tabs)/explorar')} activeOpacity={0.85}>
                <Text style={styles.btnVerMapaTexto}>Ver mapa</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* --- ATIVIDADE RECENTE --- */}
          <View style={[styles.secaoHeaderRow, { marginTop: 22 }]}>
            <Text style={styles.secaoTitulo}>Atividade Recente</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/agenda')}>
              <Text style={styles.linkVerTodos}>Ver histórico</Text>
            </TouchableOpacity>
          </View>

          {atividadesRecentes.length === 0 ? (
            <View style={styles.emptyAtividadeCard}>
              <Ionicons name="leaf-outline" size={32} color="#A7F3D0" />
              <Text style={styles.emptyAtividadeTitulo}>Nenhum descarte realizado ainda</Text>
              <Text style={styles.emptyAtividadeSub}>
                Seus descartes e pontuações aparecerão aqui assim que realizar seu primeiro agendamento.
              </Text>
            </View>
          ) : (
            <View style={styles.atividadesContainer}>
              {atividadesRecentes.map((item, idx) => {
                const nomeMaterial = item.categoria_nome || item.material || item.nome || 'Resíduo';
                return (
                  <View key={item.id || idx} style={styles.atividadeItem}>
                    <View style={styles.atividadeIconBox}>
                      <Text style={{ fontSize: 20 }}>{obterIconeMaterial(nomeMaterial)}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.atividadeNome} numberOfLines={1}>{nomeMaterial}</Text>
                      <Text style={styles.atividadeData} numberOfLines={1}>{item.ponto_nome || 'Ecoponto'}</Text>
                    </View>
                    {item.status === 'CONCLUIDO' && Number(item.peso_kg) > 0 ? (
                      <View style={styles.ptsBadge}>
                        <Text style={styles.ptsBadgeTexto}>
                          +{Math.floor(Number(item.peso_kg) * PONTOS_POR_KG)} pts
                        </Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}

          <TouchableOpacity style={styles.btnAgendarHome} onPress={() => router.push('/agendamento/novo')} activeOpacity={0.88}>
            <Ionicons name="calendar-outline" size={20} color="#FFFFFF" />
            <Text style={styles.btnAgendarHomeTexto}>Agendar Novo Descarte</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnGerenteBanner} onPress={() => setModalVisivel(true)} activeOpacity={0.88}>
            <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
              <Text style={styles.gerenteCargo}>Calculadora Ecológica</Text>
              <Text style={styles.gerenteAcao}>Simular Impacto</Text>
            </View>

            <View style={styles.gerentePlusCirculo}>
              <Ionicons name="calculator-outline" size={22} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {categoriaInfoModal && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setCategoriaInfoModal(null)} />

          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />

            {/* Cabeçalho do Guia */}
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, paddingRight: 8 }}>
                <View style={styles.categoriaModalIconeBox}>
                  <Text style={{ fontSize: 24 }}>{categoriaInfoModal.icone}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.modalPreTitulo}>Instruções de Descarte</Text>
                  <Text style={styles.modalTitulo} numberOfLines={1}>{categoriaInfoModal.nome}</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setCategoriaInfoModal(null)} activeOpacity={0.7}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
              {/* O que é aceito */}
              <View style={styles.infoModalBloco}>
                <View style={styles.infoBlocoHeader}>
                  <Ionicons name="checkmark-circle-outline" size={16} color="#15803D" />
                  <Text style={styles.infoModalTitulo}>O que é aceito?</Text>
                </View>
                <Text style={styles.infoModalTexto}>{categoriaInfoModal.descricao}</Text>
              </View>

              {/* Como preparar para o descarte */}
              <View style={[styles.infoModalBloco, { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0', borderWidth: 1 }]}>
                <View style={styles.infoBlocoHeader}>
                  <Ionicons name="construct-outline" size={16} color="#0284C7" />
                  <Text style={[styles.infoModalTitulo, { color: '#0369A1' }]}>Como preparar o material?</Text>
                </View>
                <Text style={styles.infoModalTextoDestaque}>{categoriaInfoModal.comoPreparar}</Text>
              </View>

              {/* Impacto positivo e Fonte */}
              <View style={[styles.infoModalBloco, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1 }]}>
                <View style={styles.infoBlocoHeader}>
                  <Ionicons name="leaf-outline" size={16} color="#15803D" />
                  <Text style={[styles.infoModalTitulo, { color: '#15803D' }]}>Impacto Ecológico</Text>
                </View>
                <Text style={[styles.infoModalTexto, { color: '#166534' }]}>{categoriaInfoModal.impacto}</Text>

                {categoriaInfoModal.fonteUrl && (
                  <TouchableOpacity
                    style={styles.fonteBtn}
                    onPress={() => void handleAbrirFonte(categoriaInfoModal.fonteUrl)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="information-circle-outline" size={15} color="#15803D" />
                    <Text style={styles.fonteTexto} numberOfLines={1}>
                      Fonte: {categoriaInfoModal.fonteNome || 'Saber mais'}
                    </Text>
                    <Ionicons name="open-outline" size={13} color="#15803D" />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity style={styles.btnEntendido} onPress={() => setCategoriaInfoModal(null)} activeOpacity={0.85}>
                <Text style={styles.btnEntendidoTexto}>Entendi, fechar instruções</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}

      {modalVisivel && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalVisivel(false)} />

          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />

            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.modalPreTitulo}>Calculadora Ecológica</Text>
                <Text style={styles.modalTitulo}>Simular Impacto</Text>
              </View>

              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setModalVisivel(false)} activeOpacity={0.7}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
              <Text style={styles.inputSecaoLabel}>CATEGORIA DO MATERIAL</Text>
              <TouchableOpacity
                style={styles.dropdownSelector}
                onPress={() => setCategoriaAberta(!categoriaAberta)}
                activeOpacity={0.8}
              >
                <Text style={styles.dropdownEmoji}>{categoriaSelecionada?.icone || '♻️'}</Text>
                <Text style={styles.dropdownValor} numberOfLines={1}>
                  {categoriaSelecionada?.nome || 'Materiais indisponíveis'}
                </Text>
                <Ionicons name={categoriaAberta ? 'chevron-up' : 'chevron-down'} size={18} color="#475569" />
              </TouchableOpacity>

              {categoriaAberta && (
                <View style={styles.dropdownListContainer}>
                  {materiaisSimulador.map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.dropdownItem,
                        cat.id === categoriaSelecionada?.id && styles.dropdownItemAtivo,
                      ]}
                      onPress={() => {
                        setCategoriaSelecionada(cat);
                        setCategoriaAberta(false);
                      }}
                    >
                      <Text style={styles.dropdownEmoji}>{cat.icone}</Text>
                      <Text style={styles.dropdownItemTexto}>{cat.nome}</Text>
                      {cat.id === categoriaSelecionada?.id && <Ionicons name="checkmark" size={18} color="#15803D" />}
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={[styles.inputSecaoLabel, { marginTop: 14 }]}>QUANTIDADE ESTIMADA</Text>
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
                <Text style={styles.impactoEstimadoTitulo}>✦ PREVISÃO DO SEU IMPACTO</Text>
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
                    <Text style={{ fontSize: 14 }}>🪙</Text>
                    <Text style={styles.estimadoValor}>{pontosEstimados}</Text>
                    <Text style={styles.estimadoLabel}>Pontos previstos</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.btnConfirmarTriagem, { marginTop: 18 }]}
                onPress={handleAgendarDaSimulacao}
                activeOpacity={0.85}
              >
                <Text style={styles.btnConfirmarTexto}>Agendar Este Descarte</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAF7',
    position: 'relative',
    overflow: 'hidden',
  },
  scrollContent: {
    paddingBottom: 84,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 42,
    paddingBottom: 24,
    paddingHorizontal: 18,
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
  },
  headerSaudacao: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  headerNome: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
  },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  notifBadge: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EAB308',
  },
  bodyWrapper: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  cardImpacto: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  impactoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  impactoSubtitulo: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  impactoMes: {
    fontSize: 15,
    fontWeight: '800',
    color: '#15803D',
    marginTop: 2,
  },
  nivelBadge: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 14,
    flexShrink: 0,
  },
  nivelTexto: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#15803D',
  },
  metricasRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 7,
    marginBottom: 14,
  },
  metricaBox: {
    flex: 1,
    minWidth: 0,
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 5,
    alignItems: 'center',
  },
  metricaValor: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 4,
  },
  metricaRotulo: {
    fontSize: 9,
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
  },
  progressoInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  progressoRotulo: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },
  progressoMetas: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
    flexShrink: 0,
  },
  progressoTrilha: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressoBarra: {
    height: '100%',
    backgroundColor: '#16A34A',
    borderRadius: 4,
  },
  secaoTitulo: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  categoriasScroll: {
    paddingBottom: 16,
    paddingRight: 16,
    gap: 10,
  },
  setasCategoriasRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  setaCategoriaBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  setaCategoriaBtnDesativada: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  categoriaCard: {
    width: 92,
    height: 94,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  categoriaIconeBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAF8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  categoriaTexto: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  secaoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  linkVerTodos: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  mapaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    overflow: 'hidden',
  },
  radarBackground: {
    height: 120,
    backgroundColor: '#A7F3D0',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radarGridLineHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  radarGridLineVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  radarPin: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarPinInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  pinFlutuanteTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pinFlutuanteTexto: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  mapaRodape: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mapaTitulo: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  mapaSubtitulo: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
  },
  btnVerMapa: {
    backgroundColor: '#268E52',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    flexShrink: 0,
  },
  btnVerMapaTexto: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyAtividadeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    marginBottom: 16,
    gap: 6,
  },
  emptyAtividadeTitulo: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 4,
  },
  emptyAtividadeSub: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 260,
  },
  atividadesContainer: {
    gap: 8,
    marginBottom: 16,
  },
  atividadeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    gap: 10,
  },
  atividadeIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F8FAF8',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  atividadeNome: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  atividadeData: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  ptsBadge: {
    backgroundColor: '#DCFCE7',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 14,
    flexShrink: 0,
  },
  ptsBadgeTexto: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  btnAgendarHome: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15803D',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  btnAgendarHomeTexto: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  btnGerenteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#268E52',
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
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
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  gerentePlusCirculo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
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
    paddingHorizontal: 18,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  categoriaModalIconeBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    flexShrink: 0,
  },
  modalPreTitulo: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  modalTitulo: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  infoBlocoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  infoModalBloco: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  infoModalTitulo: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#334155',
  },
  infoModalTexto: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
  infoModalTextoDestaque: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 19,
    fontWeight: '500',
  },
  fonteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#DCFCE7',
    gap: 6,
  },
  fonteTexto: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#15803D',
    flex: 1,
    textDecorationLine: 'underline',
  },
  btnEntendido: {
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  btnEntendidoTexto: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
  },
  inputSecaoLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 6,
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
    minWidth: 0,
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
    minWidth: 0,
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
    minWidth: 0,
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
    textAlign: 'center',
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
});