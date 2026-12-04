// Tela pública "Sobre": propósito do EcoLog, ODS atendidos e conteúdos educativos (GET /api/conteudos).
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { conteudosAPI } from '../src/services/api';
import { mensagemDaApi } from '../src/services/erros';
import { EcoLogTheme } from '../src/constants/ecoLogTheme';

type Conteudo = {
  id: number;
  titulo: string;
  tipo: string;
  corpo_texto: string;
  categoria_nome?: string | null;
};

type Ods = {
  numero: number;
  titulo: string;
  cor: string;
  icone: keyof typeof Ionicons.glyphMap;
  texto: string;
  secundario?: boolean;
};

// Cores oficiais dos ícones de cada ODS (ONU).
const ODS: Ods[] = [
  {
    numero: 11,
    titulo: 'Cidades e comunidades sustentáveis',
    cor: '#FD9D24',
    icone: 'business-outline',
    texto: 'Reúne ecopontos, cooperativas e instituições de Nova Lima em um mapa, com rota e materiais aceitos.',
  },
  {
    numero: 12,
    titulo: 'Consumo e produção responsáveis',
    cor: '#BF8B2E',
    icone: 'repeat-outline',
    texto: 'Incentiva a reciclagem e a doação com agendamentos, guias de triagem e o registro do peso recebido.',
  },
  {
    numero: 13,
    titulo: 'Ação contra a mudança do clima',
    cor: '#3F7E44',
    icone: 'leaf-outline',
    texto: 'Mostra o CO₂ evitado por cada descarte concluído, tornando visível o efeito de cada ação.',
  },
  {
    numero: 6,
    titulo: 'Água potável e saneamento',
    cor: '#26BDE2',
    icone: 'water-outline',
    texto: 'Estima a água preservada pela reciclagem e reduz o descarte irregular que contamina solo e rios.',
    secundario: true,
  },
];

const C = EcoLogTheme.colors;

export default function Sobre() {
  const [conteudos, setConteudos] = useState<Conteudo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState<number | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const dados: unknown = await conteudosAPI.listarConteudos();
      setConteudos(Array.isArray(dados) ? (dados as Conteudo[]) : []);
    } catch (e) {
      setErro(mensagemDaApi(e, 'Não foi possível carregar os conteúdos.'));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Pressable onPress={voltar} style={styles.back} accessibilityRole="button" accessibilityLabel="Voltar">
        <Ionicons name="chevron-back" size={16} color={C.primary} />
        <Text style={styles.backText}>Voltar</Text>
      </Pressable>

      <Text style={styles.eyebrow}>SOBRE O ECOLOG</Text>
      <Text style={styles.title}>Descarte consciente em Nova Lima</Text>
      <Text style={styles.paragraph}>
        O EcoLog conecta cidadãos a ecopontos, cooperativas e instituições parceiras para que materiais
        recicláveis e doações cheguem ao destino certo, e mostra o impacto ambiental de cada entrega.
      </Text>

      <Text style={styles.section}>Objetivos de Desenvolvimento Sustentável</Text>
      <Text style={styles.caption}>Agenda 2030 da ONU</Text>

      {ODS.map((o) => (
        <View key={o.numero} style={styles.odsCard} accessible accessibilityLabel={`ODS ${o.numero}: ${o.titulo}. ${o.texto}`}>
          <View style={[styles.odsBadge, { backgroundColor: o.cor }]}>
            <Text style={styles.odsNumber}>{o.numero}</Text>
            <Ionicons name={o.icone} size={16} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.odsTitle}>
              {o.titulo}
              {o.secundario ? <Text style={styles.odsTag}>  secundário</Text> : null}
            </Text>
            <Text style={styles.odsText}>{o.texto}</Text>
          </View>
        </View>
      ))}

      <Text style={styles.section}>Conteúdos educativos</Text>
      <Text style={styles.caption}>Dicas de separação e preparo dos materiais</Text>

      {carregando ? (
        <ActivityIndicator color={C.primary} style={{ marginTop: 16 }} />
      ) : erro ? (
        <View style={styles.card}>
          <Text style={styles.error}>{erro}</Text>
          <Pressable onPress={() => void carregar()} style={styles.retry}>
            <Text style={styles.retryText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : conteudos.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>Nenhum conteúdo publicado ainda.</Text>
        </View>
      ) : (
        conteudos.map((c) => {
          const expandido = aberto === c.id;
          return (
            <Pressable
              key={c.id}
              onPress={() => setAberto(expandido ? null : c.id)}
              style={styles.card}
              accessibilityRole="button"
              accessibilityState={{ expanded: expandido }}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.tag}>{c.tipo}</Text>
                {c.categoria_nome ? <Text style={styles.tagMuted}>{c.categoria_nome}</Text> : null}
                <Ionicons
                  name={expandido ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={C.textSecondary}
                  style={{ marginLeft: 'auto' }}
                />
              </View>
              <Text style={styles.cardTitle}>{c.titulo}</Text>
              <Text style={styles.cardText} numberOfLines={expandido ? undefined : 2}>
                {c.corpo_texto}
              </Text>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  container: { padding: 20, paddingBottom: 48, maxWidth: 760, width: '100%', alignSelf: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
  backText: { color: C.primary, fontWeight: '600' },
  eyebrow: { color: C.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  title: { color: C.text, fontSize: 24, fontWeight: '800', marginTop: 4 },
  paragraph: { color: C.textSecondary, marginTop: 8, lineHeight: 21 },
  section: { color: C.text, fontSize: 18, fontWeight: '800', marginTop: 28 },
  caption: { color: C.textSecondary, fontSize: 12, marginTop: 2, marginBottom: 12 },
  odsCard: {
    flexDirection: 'row', gap: 12, backgroundColor: C.surface, borderRadius: 14,
    borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 10,
  },
  odsBadge: { width: 52, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  odsNumber: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  odsTitle: { color: C.text, fontWeight: '700' },
  odsTag: { color: C.textSecondary, fontSize: 11, fontWeight: '600' },
  odsText: { color: C.textSecondary, marginTop: 4, lineHeight: 19 },
  card: {
    backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border,
    padding: 14, marginBottom: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  tag: {
    backgroundColor: C.primaryLight, color: C.primary, fontSize: 11, fontWeight: '700',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden',
  },
  tagMuted: {
    backgroundColor: C.borderLight, color: C.textSecondary, fontSize: 11, fontWeight: '600',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden',
  },
  cardTitle: { color: C.text, fontWeight: '700', fontSize: 15 },
  cardText: { color: C.textSecondary, marginTop: 4, lineHeight: 20 },
  muted: { color: C.textSecondary },
  error: { color: C.dangerText },
  retry: { marginTop: 10, alignSelf: 'flex-start' },
  retryText: { color: C.primary, fontWeight: '600' },
});
