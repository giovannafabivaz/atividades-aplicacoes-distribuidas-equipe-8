import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
  StatusBar,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pontosAPI } from '../../src/services/api';
import { useRouter } from 'expo-router';

interface PontoColeta {
  id: number | string;
  nome: string;
  endereco: string;
  latitude: number;
  longitude: number;
  materiais?: any[];
  categorias?: any[];
}

// Lista atualizada contendo todas as categorias do banco de dados (categoria_material)
const FILTROS_CATEGORIAS = [
  'Todos',
  'Eletrônicos',
  'Óleo',
  'Roupas',
  'Móveis',
  'Papel',
  'Eletrodomésticos',
  'Vidros',
  'Pilhas',
];

// Mapeamento das categorias para os IDs da tabela categoria_material do banco
const MAPA_CATEGORIA_NOME_PARA_ID: Record<string, number> = {
  'Eletrônicos': 1,
  'Óleo': 2,
  'Roupas': 3,
  'Móveis': 4,
  'Papel': 5,
  'Eletrodomésticos': 10,
  'Vidros': 8,
  'Pilhas': 9,
};

// Relações da tabela relacional ponto_categoria do PostgreSQL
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

export default function ExplorarScreen() {
  const [modoVisualizacao, setModoVisualizacao] = useState<'lista' | 'mapa'>('lista');
  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [pontos, setPontos] = useState<PontoColeta[]>([]);
  const [pontoSelecionado, setPontoSelecionado] = useState<PontoColeta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const router = useRouter();

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro('');

    pontosAPI
      .listar({
        busca: busca.trim() || undefined,
        categoria: categoriaAtiva === 'Todos' ? undefined : categoriaAtiva,
      })
      .then((resultado) => {
        if (!ativo) return;
        if (!Array.isArray(resultado)) {
          throw new Error('A API retornou uma lista de pontos inválida.');
        }
        setPontos(resultado);
        setPontoSelecionado(null);
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        console.error('Erro ao carregar pontos de coleta:', error);
        setErro('Não foi possível carregar os pontos. Verifique a conexão com o servidor.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [busca]);

  // Função para checar se o ponto aceita a categoria selecionada na pílula
  const pontoAceitaCategoria = (ponto: PontoColeta, categoriaNome: string) => {
    if (categoriaNome === 'Todos') return true;

    const catTargetId = MAPA_CATEGORIA_NOME_PARA_ID[categoriaNome];
    const numericPontoId = Number(ponto.id);

    // 1. Tenta validar pelos dados retornados da API
    const materiais = ponto.materiais || ponto.categorias;
    if (Array.isArray(materiais) && materiais.length > 0) {
      const aceitaPelaApi = materiais.some((item: any) => {
        if (typeof item === 'number' || typeof item === 'string') {
          if (catTargetId && Number(item) === catTargetId) return true;
          return String(item).toLowerCase().includes(categoriaNome.toLowerCase());
        }
        if (item && typeof item === 'object') {
          if (catTargetId && Number(item.id) === catTargetId) return true;
          const str = (item.nome || item.descricao || '').toLowerCase();
          return str.includes(categoriaNome.toLowerCase());
        }
        return false;
      });
      if (aceitaPelaApi) return true;
    }

    // 2. Valida através do mapa da tabela ponto_categoria
    const categoriasDoPonto = MAPA_PONTO_CATEGORIAS_BANCO[numericPontoId];
    if (categoriasDoPonto && catTargetId) {
      return categoriasDoPonto.includes(catTargetId);
    }

    return false;
  };

  // Pontos filtrados conforme a pílula de categoria selecionada
  const pontosFiltrados = useMemo(() => {
    return pontos.filter((p) => pontoAceitaCategoria(p, categoriaAtiva));
  }, [pontos, categoriaAtiva]);

  // Função para abrir o Google Maps traçando rota até as coordenadas do ponto
  const abrirRotaNoMaps = (ponto: PontoColeta) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${ponto.latitude},${ponto.longitude}`;
    if (Platform.OS === 'web') {
      window.open(url, '_blank');
    } else {
      Linking.openURL(url);
    }
  };

  // Gera o HTML do mapa Leaflet com marcadores interativos
  const mapaHtml = useMemo(() => {
    const markersJs = pontosFiltrados
      .map(
        (p) => `
        L.marker([${p.latitude}, ${p.longitude}], {
          icon: L.divIcon({
            className: 'custom-pin',
            html: '<div style="background-color: #15803D; width: 26px; height: 26px; border-radius: 13px; border: 2.5px solid #FFFFFF; box-shadow: 0 3px 6px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center;"><div style="width: 8px; height: 8px; border-radius: 4px; background-color: #FFFFFF;"></div></div>',
            iconSize: [26, 26],
            iconAnchor: [13, 13]
          })
        }).addTo(map).on('click', function() {
          window.parent.postMessage({ type: 'PONTO_CLICADO', id: '${String(p.id)}' }, '*');
        });
      `
      )
      .join('\n');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body, html, #map { margin: 0; padding: 0; height: 100%; width: 100%; }
          .leaflet-control-attribution { display: none !important; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map', { zoomControl: false }).setView([-19.9855, -43.8600], 13);
          
          L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
            maxZoom: 19,
            subdomains: 'abc',
          }).addTo(map);

          ${markersJs}
        </script>
      </body>
      </html>
    `;
  }, [pontosFiltrados]);

  // Listener para capturar o toque no marcador no navegador web
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'PONTO_CLICADO') {
          const ponto = pontosFiltrados.find((p) => String(p.id) === String(event.data.id));
          if (ponto) setPontoSelecionado(ponto);
        }
      };
      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
    }
  }, [pontosFiltrados]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* --- CABEÇALHO VERDE COM ALTERNADOR DE MODO --- */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTextos}>
            <Text style={styles.headerTitulo} numberOfLines={1}>Pontos de Coleta</Text>
            <Text style={styles.headerSubtitulo} numberOfLines={2}>Ecopontos e acolhimento em Nova Lima</Text>
          </View>

          {/* Toggle Lista / Mapa */}
          <View style={styles.toggleContainer}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                modoVisualizacao === 'lista' && styles.toggleBtnAtivo,
              ]}
              onPress={() => setModoVisualizacao('lista')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="list"
                size={18}
                color={modoVisualizacao === 'lista' ? '#15803D' : '#FFFFFF'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toggleBtn,
                modoVisualizacao === 'mapa' && styles.toggleBtnAtivo,
              ]}
              onPress={() => setModoVisualizacao('mapa')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="map"
                size={18}
                color={modoVisualizacao === 'mapa' ? '#15803D' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Barra de Pesquisa */}
        <View style={styles.buscaBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.buscaInput}
            placeholder="Buscar por bairro, nome ou material..."
            placeholderTextColor="#94A3B8"
            value={busca}
            onChangeText={setBusca}
          />
          {busca.length > 0 && (
            <TouchableOpacity onPress={() => setBusca('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filtros em Pílulas */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtrosScroll}
        >
          {FILTROS_CATEGORIAS.map((cat) => {
            const ativo = categoriaAtiva === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.filtroPilula, ativo && styles.filtroPilulaAtiva]}
                onPress={() => setCategoriaAtiva(cat)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filtroPilulaTexto,
                    ativo && styles.filtroPilulaTextoAtivo,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* --- CONTEÚDO PRINCIPAL (LISTA OU MAPA) --- */}
      {modoVisualizacao === 'lista' ? (
        /* VISUALIZAÇÃO EM LISTA DE CARDS */
        <ScrollView
          contentContainerStyle={styles.listaScroll}
          showsVerticalScrollIndicator={false}
        >
          {pontosFiltrados.length === 0 ? (
            <View style={styles.emptyContainer}>
              {carregando ? (
                <ActivityIndicator size="large" color="#15803D" />
              ) : (
                <Ionicons name="location-outline" size={48} color="#CBD5E1" />
              )}
              <Text style={styles.emptyTexto}>
                {erro ||
                  (carregando
                    ? 'Carregando pontos de coleta...'
                    : `Nenhum ponto de coleta aceita ${categoriaAtiva.toLowerCase()} no momento.`)}
              </Text>
            </View>
          ) : (
            pontosFiltrados.map((ponto) => (
              <TouchableOpacity
                key={ponto.id}
                style={styles.pontoCard}
                activeOpacity={0.85}
                onPress={() => {
                  setPontoSelecionado(ponto);
                  setModoVisualizacao('mapa');
                }}
              >
                <View style={styles.pontoIconeBox}>
                  <Text style={{ fontSize: 22 }}>🏢</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.pontoNome}>{ponto.nome}</Text>
                  <View style={styles.pontoEnderecoRow}>
                    <Ionicons name="location" size={14} color="#EF4444" />
                    <Text style={styles.pontoEnderecoTexto}>{ponto.endereco}</Text>
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      ) : (
        /* VISUALIZAÇÃO EM MAPA INTERATIVO */
        <View style={styles.mapaContainer}>
          {Platform.OS === 'web' ? (
            // Renderização do Mapa via iframe sem depender de chaves pagas
            <iframe
              srcDoc={mapaHtml}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
              }}
              title="Mapa EcoLog"
            />
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyTexto}>Visualização disponível na Web.</Text>
            </View>
          )}

          {/* Card Flutuante Inferior com Detalhes do Marcador Clicado */}
          <View style={styles.bottomCardWrapper}>
            {pontoSelecionado ? (
              <View style={styles.pontoDetalheCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pontoDetalheTitulo}>{pontoSelecionado.nome}</Text>
                  <Text style={styles.pontoDetalheSub}>{pontoSelecionado.endereco}</Text>

                  {/* Container de Ações */}
                  <View style={styles.botoesCardRow}>
                    {/* Botão de Ver Rota */}
                    <TouchableOpacity
                      style={styles.btnRota}
                      onPress={() => abrirRotaNoMaps(pontoSelecionado)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="navigate-outline" size={15} color="#FFFFFF" />
                      <Text style={styles.btnRotaTexto}>Rota</Text>
                    </TouchableOpacity>

                    {/* Botão de Agendar Descarte */}
                    <TouchableOpacity
                      style={styles.btnAgendar}
                      onPress={() => {
                        const targetCatId = MAPA_CATEGORIA_NOME_PARA_ID[categoriaAtiva];
                        router.push({
                          pathname: '/agendamento/novo',
                          params: {
                            ponto_id: String(pontoSelecionado.id),
                            ponto_nome: pontoSelecionado.nome,
                            categoria_id: targetCatId ? String(targetCatId) : undefined,
                          },
                        });
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="calendar-outline" size={15} color="#FFFFFF" />
                      <Text style={styles.btnRotaTexto}>Agendar Descarte</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.btnFecharDetalhe}
                  onPress={() => setPontoSelecionado(null)}
                >
                  <Ionicons name="close" size={16} color="#64748B" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.instrucaoCard}>
                <Text style={{ fontSize: 16 }}>🗺️</Text>
                <Text style={styles.instrucaoTexto}>
                  Toque em um marcador para ver detalhes
                </Text>
              </View>
            )}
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
  },
  header: {
    backgroundColor: '#1E7C46',
    paddingTop: Platform.OS === 'ios' ? 52 : 38,
    paddingBottom: 16,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  // AU7: o bloco de textos encolhe para o seletor Lista/Mapa não sobrepor o subtítulo a 320 px.
  headerTextos: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  headerTitulo: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  headerSubtitulo: {
    fontSize: 12,
    color: '#DCFCE7',
    marginTop: 2,
  },
  toggleContainer: {
    flexShrink: 0,
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 20,
    padding: 3,
    gap: 4,
  },
  toggleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBtnAtivo: {
    backgroundColor: '#FFFFFF',
  },
  buscaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
    gap: 8,
  },
  buscaInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
  },
  filtrosScroll: {
    gap: 8,
    paddingRight: 10,
  },
  filtroPilula: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  filtroPilulaAtiva: {
    backgroundColor: '#14532D',
  },
  filtroPilulaTexto: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  filtroPilulaTextoAtivo: {
    color: '#FFFFFF',
  },
  // Lista
  listaScroll: {
    padding: 18,
    gap: 12,
    paddingBottom: 40,
  },
  pontoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  pontoIconeBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pontoNome: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  pontoEnderecoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  pontoEnderecoTexto: {
    fontSize: 11.5,
    color: '#64748B',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTexto: {
    fontSize: 13.5,
    color: '#94A3B8',
    fontWeight: '600',
  },
  // Mapa
  mapaContainer: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  bottomCardWrapper: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    zIndex: 100,
  },
  instrucaoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 22,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  },
  instrucaoTexto: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  pontoDetalheCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  pontoDetalheTitulo: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  pontoDetalheSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  btnFecharDetalhe: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  botoesCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  btnRota: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#64748B',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 6,
  },
  btnAgendar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15803D',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 6,
  },
  btnRotaTexto: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});