// CRUD de conteúdo educativo (administrador): lista, cadastra, edita e exclui
// via GET/POST/PUT/DELETE /api/conteudos.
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
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { api } from '../../src/services/api';
import { mensagemDaApi } from '../../src/services/erros';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';

type Conteudo = {
  id: number;
  titulo: string;
  tipo: string;
  corpo_texto: string;
  categoria_id: number | null;
  categoria_nome?: string | null;
};

type Categoria = { id: number; nome: string };

type Formulario = {
  titulo: string;
  tipo: string;
  corpo_texto: string;
  categoria_id: number | null;
};

const C = EcoLogTheme.colors;
const TIPOS_SUGERIDOS = ['ARTIGO', 'DICA', 'GUIA', 'VIDEO'];
const VAZIO: Formulario = { titulo: '', tipo: 'ARTIGO', corpo_texto: '', categoria_id: null };

function validar(f: Formulario): string {
  const titulo = f.titulo.trim();
  const tipo = f.tipo.trim();
  const corpo = f.corpo_texto.trim();
  if (titulo.length < 3 || titulo.length > 150) return 'Informe um título com 3 a 150 caracteres.';
  if (tipo.length < 2 || tipo.length > 50) return 'Informe o tipo do conteúdo (2 a 50 caracteres).';
  if (corpo.length < 10) return 'O texto deve ter pelo menos 10 caracteres.';
  return '';
}

export default function AdminConteudos() {
  const [conteudos, setConteudos] = useState<Conteudo[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState('');
  const [aviso, setAviso] = useState('');

  // Formulário (criar quando editandoId === null; editar caso contrário).
  const [formAberto, setFormAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<Formulario>(VAZIO);
  const [erroForm, setErroForm] = useState('');
  const [salvando, setSalvando] = useState(false);

  const [paraExcluir, setParaExcluir] = useState<Conteudo | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroLista('');
    try {
      const [resConteudos, resCategorias] = await Promise.all([
        api.get<Conteudo[]>('/conteudos'),
        api.get<Categoria[] | { materiais: Categoria[] }>('/admin/materiais'),
      ]);
      setConteudos(Array.isArray(resConteudos.data) ? resConteudos.data : []);
      const cats = resCategorias.data;
      setCategorias(Array.isArray(cats) ? cats : cats?.materiais ?? []);
    } catch (e) {
      setErroLista(mensagemDaApi(e, 'Não foi possível carregar os conteúdos.'));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    if (!termo) return conteudos;
    return conteudos.filter(
      (c) =>
        c.titulo.toLocaleLowerCase('pt-BR').includes(termo) ||
        c.tipo.toLocaleLowerCase('pt-BR').includes(termo) ||
        (c.categoria_nome ?? '').toLocaleLowerCase('pt-BR').includes(termo),
    );
  }, [conteudos, busca]);

  function abrirNovo() {
    setEditandoId(null);
    setForm(VAZIO);
    setErroForm('');
    setFormAberto(true);
  }

  function abrirEdicao(c: Conteudo) {
    setEditandoId(c.id);
    setForm({ titulo: c.titulo, tipo: c.tipo, corpo_texto: c.corpo_texto, categoria_id: c.categoria_id });
    setErroForm('');
    setFormAberto(true);
  }

  async function salvar() {
    const problema = validar(form);
    if (problema) {
      setErroForm(problema);
      return;
    }
    setSalvando(true);
    setErroForm('');
    const dados = {
      titulo: form.titulo.trim(),
      tipo: form.tipo.trim().toUpperCase(),
      corpo_texto: form.corpo_texto.trim(),
      categoria_id: form.categoria_id,
    };
    try {
      if (editandoId === null) await api.post('/conteudos', dados);
      else await api.put(`/conteudos/${editandoId}`, dados);
      setFormAberto(false);
      setAviso(editandoId === null ? 'Conteúdo cadastrado com sucesso.' : 'Conteúdo atualizado com sucesso.');
      await carregar();
    } catch (e) {
      setErroForm(mensagemDaApi(e, 'Não foi possível salvar o conteúdo.'));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!paraExcluir || excluindo) return;
    setExcluindo(true);
    try {
      await api.delete(`/conteudos/${paraExcluir.id}`);
      setConteudos((lista) => lista.filter((c) => c.id !== paraExcluir.id));
      setAviso(`Conteúdo "${paraExcluir.titulo}" excluído.`);
      setParaExcluir(null);
    } catch (e) {
      setAviso(mensagemDaApi(e, 'Não foi possível excluir o conteúdo.'));
      setParaExcluir(null);
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Conteúdos educativos' }} />

      <View style={styles.topNav}>
        <Pressable onPress={() => router.replace('/admin')} style={styles.linkBtn} accessibilityRole="button">
          <Ionicons name="chevron-back" size={16} color={C.primary} />
          <Text style={styles.linkText}>Painel Admin</Text>
        </Pressable>
        <Pressable onPress={abrirNovo} style={styles.primaryBtn} accessibilityRole="button">
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Novo conteúdo</Text>
        </Pressable>
      </View>

      <Text style={styles.eyebrow}>EDUCAÇÃO AMBIENTAL</Text>
      <Text style={styles.title}>Conteúdos educativos</Text>
      <Text style={styles.subtitle}>Dicas e guias de descarte exibidos aos cidadãos.</Text>

      <View style={styles.searchWrapper}>
        <Ionicons name="search" size={17} color={C.textSecondary} />
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar por título, tipo ou categoria..."
          placeholderTextColor={C.textSecondary}
          accessibilityLabel="Buscar conteúdos"
          style={styles.searchInput}
        />
      </View>

      {aviso ? (
        <Pressable onPress={() => setAviso('')} style={styles.banner}>
          <Text style={styles.bannerText}>{aviso}</Text>
        </Pressable>
      ) : null}

      {carregando ? (
        <ActivityIndicator color={C.primary} size="large" style={{ marginTop: 32 }} />
      ) : erroLista ? (
        <View style={styles.card}>
          <Text style={styles.errorText}>{erroLista}</Text>
          <Pressable onPress={() => void carregar()} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : filtrados.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nenhum conteúdo encontrado</Text>
          <Text style={styles.cardText}>Cadastre o primeiro conteúdo em “Novo conteúdo”.</Text>
        </View>
      ) : (
        filtrados.map((c) => (
          <View key={c.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.tag}>{c.tipo}</Text>
              {c.categoria_nome ? <Text style={styles.tagMuted}>{c.categoria_nome}</Text> : null}
            </View>
            <Text style={styles.cardTitle}>{c.titulo}</Text>
            <Text style={styles.cardText} numberOfLines={3}>
              {c.corpo_texto}
            </Text>
            <View style={styles.actions}>
              <Pressable onPress={() => abrirEdicao(c)} style={styles.secondaryBtn} accessibilityRole="button">
                <Ionicons name="create-outline" size={15} color={C.primary} />
                <Text style={styles.secondaryBtnText}>Editar</Text>
              </Pressable>
              <Pressable onPress={() => setParaExcluir(c)} style={styles.dangerBtn} accessibilityRole="button">
                <Ionicons name="trash-outline" size={15} color={C.dangerText} />
                <Text style={styles.dangerBtnText}>Excluir</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}

      {/* FORMULÁRIO (criar/editar) */}
      <Modal visible={formAberto} transparent animationType="fade" onRequestClose={() => setFormAberto(false)}>
        <View style={styles.overlay}>
          <ScrollView style={styles.modal} contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>{editandoId === null ? 'Novo conteúdo' : 'Editar conteúdo'}</Text>

            <Text style={styles.label}>Título</Text>
            <TextInput
              value={form.titulo}
              onChangeText={(titulo) => setForm((f) => ({ ...f, titulo }))}
              style={styles.input}
              maxLength={150}
              accessibilityLabel="Título"
            />

            <Text style={styles.label}>Tipo</Text>
            <View style={styles.chips}>
              {TIPOS_SUGERIDOS.map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setForm((f) => ({ ...f, tipo: t }))}
                  style={[styles.chip, form.tipo === t && styles.chipOn]}
                >
                  <Text style={[styles.chipText, form.tipo === t && styles.chipTextOn]}>{t}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={form.tipo}
              onChangeText={(tipo) => setForm((f) => ({ ...f, tipo }))}
              style={styles.input}
              maxLength={50}
              autoCapitalize="characters"
              accessibilityLabel="Tipo"
            />

            <Text style={styles.label}>Categoria de material (opcional)</Text>
            <View style={styles.chips}>
              <Pressable
                onPress={() => setForm((f) => ({ ...f, categoria_id: null }))}
                style={[styles.chip, form.categoria_id === null && styles.chipOn]}
              >
                <Text style={[styles.chipText, form.categoria_id === null && styles.chipTextOn]}>Nenhuma</Text>
              </Pressable>
              {categorias.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => setForm((f) => ({ ...f, categoria_id: cat.id }))}
                  style={[styles.chip, form.categoria_id === cat.id && styles.chipOn]}
                >
                  <Text style={[styles.chipText, form.categoria_id === cat.id && styles.chipTextOn]}>{cat.nome}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Texto</Text>
            <TextInput
              value={form.corpo_texto}
              onChangeText={(corpo_texto) => setForm((f) => ({ ...f, corpo_texto }))}
              style={[styles.input, styles.textArea]}
              multiline
              maxLength={10000}
              accessibilityLabel="Texto do conteúdo"
            />

            {erroForm ? <Text style={styles.errorText}>{erroForm}</Text> : null}

            <View style={styles.actions}>
              <Pressable onPress={() => setFormAberto(false)} style={styles.secondaryBtn} disabled={salvando}>
                <Text style={styles.secondaryBtnText}>Cancelar</Text>
              </Pressable>
              <Pressable onPress={() => void salvar()} style={styles.primaryBtn} disabled={salvando}>
                {salvando ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.primaryBtnText}>Salvar</Text>}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* CONFIRMAÇÃO DE EXCLUSÃO */}
      <Modal visible={paraExcluir !== null} transparent animationType="fade" onRequestClose={() => setParaExcluir(null)}>
        <View style={styles.overlay}>
          <View style={[styles.modal, { padding: 20 }]}>
            <Text style={styles.modalTitle}>Excluir conteúdo?</Text>
            <Text style={styles.cardText}>“{paraExcluir?.titulo}” deixará de aparecer para os cidadãos.</Text>
            <View style={styles.actions}>
              <Pressable onPress={() => setParaExcluir(null)} style={styles.secondaryBtn} disabled={excluindo}>
                <Text style={styles.secondaryBtnText}>Cancelar</Text>
              </Pressable>
              <Pressable onPress={() => void excluir()} style={styles.dangerBtn} disabled={excluindo}>
                {excluindo ? <ActivityIndicator color={C.dangerText} size="small" /> : <Text style={styles.dangerBtnText}>Excluir</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  container: { padding: 20, paddingBottom: 48, maxWidth: 760, width: '100%', alignSelf: 'center' },
  topNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkText: { color: C.primary, fontWeight: '600' },
  eyebrow: { color: C.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  title: { color: C.text, fontSize: 24, fontWeight: '800', marginTop: 4 },
  subtitle: { color: C.textSecondary, marginTop: 4, marginBottom: 16 },
  searchWrapper: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface,
    borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 12, marginBottom: 16,
  },
  searchInput: { flex: 1, paddingVertical: 10, color: C.text },
  banner: { backgroundColor: C.successBackground, borderRadius: 10, padding: 12, marginBottom: 12 },
  bannerText: { color: C.successText, fontWeight: '600' },
  card: {
    backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border,
    padding: 16, marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  tag: {
    backgroundColor: C.primaryLight, color: C.primary, fontSize: 11, fontWeight: '700',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden',
  },
  tagMuted: {
    backgroundColor: C.borderLight, color: C.textSecondary, fontSize: 11, fontWeight: '600',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden',
  },
  cardTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  cardText: { color: C.textSecondary, marginTop: 4, lineHeight: 20 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 14 },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.primary,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, minWidth: 80, justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
  },
  secondaryBtnText: { color: C.primary, fontWeight: '600' },
  dangerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.dangerBackground,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, minWidth: 80, justifyContent: 'center',
  },
  dangerBtnText: { color: C.dangerText, fontWeight: '700' },
  errorText: { color: C.dangerText, marginTop: 10 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: C.surface, borderRadius: 16, maxHeight: '90%', width: '100%', maxWidth: 560, alignSelf: 'center' },
  modalTitle: { color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 8 },
  label: { color: C.text, fontWeight: '600', marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12,
    paddingVertical: 9, color: C.text, backgroundColor: C.background,
  },
  textArea: { minHeight: 140, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chip: { borderWidth: 1, borderColor: C.border, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { color: C.textSecondary, fontSize: 12, fontWeight: '600' },
  chipTextOn: { color: '#FFFFFF' },
});
