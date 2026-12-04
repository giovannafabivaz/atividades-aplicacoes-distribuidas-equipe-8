import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';
import { mensagemDaApi } from '../../src/services/erros';

type Gestor = {
  id: number;
  nome: string;
  email?: string;
};

type Opcao = {
  id: number;
  nome: string;
};

type Categoria = 'tipo' | 'material';

type RespostaGestores = Gestor[] | { gestores: Gestor[] };
type RespostaTipos = Opcao[] | { tipos: Opcao[] };
type RespostaMateriais = Opcao[] | { materiais: Opcao[] };

type RespostaTipo = {
  mensagem: string;
  tipo: Opcao;
};

type RespostaMaterial = {
  mensagem: string;
  material: Opcao;
};

type EdicaoAtiva = {
  categoria: Categoria;
  id: number;
  nomeAnterior: string;
};

type ExclusaoPendente = {
  categoria: Categoria;
  id: number;
  nome: string;
};

const GREEN = EcoLogTheme.colors.primary;

function ordenarOpcoes(opcoes: Opcao[]): Opcao[] {
  return [...opcoes].sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR'),
  );
}

function normalizarOpcoes(opcoes: Opcao[]): Opcao[] {
  return ordenarOpcoes(
    opcoes.filter(
      (item) =>
        Number.isSafeInteger(Number(item.id)) &&
        Number(item.id) > 0 &&
        typeof item.nome === 'string' &&
        item.nome.trim().length > 0,
    ),
  );
}

function mensagemDeErro(
  erro: unknown,
  padrao: string,
): string {
  return mensagemDaApi(erro, padrao);
}

export default function NovoPonto() {
  const router = useRouter();
  const { usuario, token, loading } = useAuth();

  const [gestores, setGestores] = useState<Gestor[]>([]);
  const [tiposDisponiveis, setTiposDisponiveis] =
    useState<Opcao[]>([]);
  const [materiaisDisponiveis, setMateriaisDisponiveis] =
    useState<Opcao[]>([]);

  const [gestorId, setGestorId] = useState<number | null>(null);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('');
  const [endereco, setEndereco] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [capacidade, setCapacidade] = useState('');
  const [materiais, setMateriais] = useState<string[]>([]);

  const [mostrarNovoTipo, setMostrarNovoTipo] = useState(false);
  const [novoTipo, setNovoTipo] = useState('');

  const [mostrarNovoMaterial, setMostrarNovoMaterial] =
    useState(false);
  const [novoMaterial, setNovoMaterial] = useState('');

  const [edicaoAtiva, setEdicaoAtiva] =
    useState<EdicaoAtiva | null>(null);
  const [nomeEmEdicao, setNomeEmEdicao] = useState('');

  const [exclusaoPendente, setExclusaoPendente] =
    useState<ExclusaoPendente | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [salvandoTipo, setSalvandoTipo] = useState(false);
  const [salvandoMaterial, setSalvandoMaterial] = useState(false);
  const [processandoOpcao, setProcessandoOpcao] = useState(false);

  const [erro, setErro] = useState('');
  const [erroOpcao, setErroOpcao] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [sucessoTipo, setSucessoTipo] = useState('');
  const [sucessoMaterial, setSucessoMaterial] = useState('');

  const operacaoBloqueada =
    salvando ||
    carregando ||
    salvandoTipo ||
    salvandoMaterial ||
    processandoOpcao;

  const carregarDados = useCallback(async () => {
    if (!token) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro('');

    try {
      const [respostaGestores, respostaTipos, respostaMateriais] =
        await Promise.all([
          api.get<RespostaGestores>('/admin/gestores'),
          api.get<RespostaTipos>('/admin/tipos-entidade'),
          api.get<RespostaMateriais>('/admin/materiais'),
        ]);

      const dadosGestores = respostaGestores.data;
      const dadosTipos = respostaTipos.data;
      const dadosMateriais = respostaMateriais.data;

      const listaGestores = Array.isArray(dadosGestores)
        ? dadosGestores
        : dadosGestores.gestores;

      const listaTipos = Array.isArray(dadosTipos)
        ? dadosTipos
        : dadosTipos.tipos;

      const listaMateriais = Array.isArray(dadosMateriais)
        ? dadosMateriais
        : dadosMateriais.materiais;

      setGestores(
        Array.isArray(listaGestores) ? listaGestores : [],
      );

      const tipos = normalizarOpcoes(
        Array.isArray(listaTipos) ? listaTipos : [],
      );

      const categorias = normalizarOpcoes(
        Array.isArray(listaMateriais) ? listaMateriais : [],
      );

      setTiposDisponiveis(tipos);
      setMateriaisDisponiveis(categorias);

      setTipo((atual) =>
        tipos.some((item) => item.nome === atual)
          ? atual
          : '',
      );

      setMateriais((atual) =>
        atual.filter((material) =>
          categorias.some((item) => item.nome === material),
        ),
      );
    } catch (e) {
      setErro(
        mensagemDeErro(
          e,
          'Não foi possível carregar os dados do cadastro.',
        ),
      );
    } finally {
      setCarregando(false);
    }
  }, [token]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  function alternarMaterial(material: string) {
    setMateriais((atual) =>
      atual.includes(material)
        ? atual.filter((item) => item !== material)
        : [...atual, material],
    );
  }

  function limparMensagensDasOpcoes() {
    setErro('');
    setErroOpcao('');
    setSucessoTipo('');
    setSucessoMaterial('');
  }

  async function adicionarTipo() {
    if (operacaoBloqueada) return;

    setErro('');
    setSucessoTipo('');

    const nomeTipo = novoTipo.trim();

    if (!token) {
      setErro('Sua sessão expirou. Entre novamente.');
      return;
    }

    if (!nomeTipo) {
      setErro('Digite o nome do novo tipo de entidade.');
      return;
    }

    if (nomeTipo.length > 50) {
      setErro(
        'O tipo de entidade deve ter no máximo 50 caracteres.',
      );
      return;
    }

    setSalvandoTipo(true);

    try {
      const resposta = await api.post<RespostaTipo>('/admin/tipos-entidade', { nome: nomeTipo }).then((r) => r.data);

      const criado = resposta.tipo;

      setTiposDisponiveis((atual) =>
        ordenarOpcoes([...atual, criado]),
      );

      setTipo(criado.nome);
      setNovoTipo('');
      setMostrarNovoTipo(false);

      setSucessoTipo(
        `Tipo de entidade "${criado.nome}" cadastrado com sucesso!`,
      );
    } catch (e) {
      setErro(
        mensagemDeErro(
          e,
          'Não foi possível cadastrar o tipo de entidade.',
        ),
      );
    } finally {
      setSalvandoTipo(false);
    }
  }

  async function adicionarMaterial() {
    if (operacaoBloqueada) return;

    setErro('');
    setSucessoMaterial('');

    const nomeMaterial = novoMaterial.trim();

    if (!token) {
      setErro('Sua sessão expirou. Entre novamente.');
      return;
    }

    if (!nomeMaterial) {
      setErro('Digite o nome do novo material.');
      return;
    }

    if (nomeMaterial.length > 80) {
      setErro(
        'O nome do material deve ter no máximo 80 caracteres.',
      );
      return;
    }

    setSalvandoMaterial(true);

    try {
      const resposta = await api.post<RespostaMaterial>('/admin/materiais', { nome: nomeMaterial }).then((r) => r.data);

      const criado = resposta.material;

      setMateriaisDisponiveis((atual) =>
        ordenarOpcoes([...atual, criado]),
      );

      setMateriais((atual) =>
        atual.includes(criado.nome)
          ? atual
          : [...atual, criado.nome],
      );

      setNovoMaterial('');
      setMostrarNovoMaterial(false);

      setSucessoMaterial(
        `Material "${criado.nome}" cadastrado com sucesso!`,
      );
    } catch (e) {
      setErro(
        mensagemDeErro(
          e,
          'Não foi possível cadastrar o material.',
        ),
      );
    } finally {
      setSalvandoMaterial(false);
    }
  }

  function iniciarEdicao(
    categoria: Categoria,
    opcao: Opcao,
  ) {
    if (operacaoBloqueada) return;

    limparMensagensDasOpcoes();
    setExclusaoPendente(null);

    setEdicaoAtiva({
      categoria,
      id: opcao.id,
      nomeAnterior: opcao.nome,
    });

    setNomeEmEdicao(opcao.nome);
  }

  function cancelarEdicao() {
    if (processandoOpcao) return;

    setEdicaoAtiva(null);
    setNomeEmEdicao('');
    setErro('');
    setErroOpcao('');
  }

  async function salvarEdicao() {
    if (!edicaoAtiva || operacaoBloqueada) return;

    limparMensagensDasOpcoes();

    if (!token) {
      setErroOpcao('Sua sessão expirou. Entre novamente.');
      return;
    }

    const novoNome = nomeEmEdicao.trim();

    if (!novoNome) {
      setErroOpcao('O nome não pode ficar vazio.');
      return;
    }

    const limite =
      edicaoAtiva.categoria === 'tipo' ? 50 : 80;

    if (novoNome.length > limite) {
      setErroOpcao(
        `O nome deve ter no máximo ${limite} caracteres.`,
      );
      return;
    }

    if (novoNome === edicaoAtiva.nomeAnterior) {
      cancelarEdicao();
      return;
    }

    setProcessandoOpcao(true);

    try {
      if (edicaoAtiva.categoria === 'tipo') {
        const resposta = await api.patch<RespostaTipo>(`/admin/tipos-entidade/${edicaoAtiva.id}`, { nome: novoNome }).then((r) => r.data);

        const atualizado = resposta.tipo;

        setTiposDisponiveis((atual) =>
          ordenarOpcoes(
            atual.map((item) =>
              item.id === edicaoAtiva.id
                ? atualizado
                : item,
            ),
          ),
        );

        setTipo((atual) =>
          atual === edicaoAtiva.nomeAnterior
            ? atualizado.nome
            : atual,
        );

        setSucessoTipo(
          `Tipo de entidade alterado para "${atualizado.nome}" com sucesso!`,
        );
      } else {
        const resposta =
          await api.patch<RespostaMaterial>(`/admin/materiais/${edicaoAtiva.id}`, { nome: novoNome }).then((r) => r.data);

        const atualizado = resposta.material;

        setMateriaisDisponiveis((atual) =>
          ordenarOpcoes(
            atual.map((item) =>
              item.id === edicaoAtiva.id
                ? atualizado
                : item,
            ),
          ),
        );

        setMateriais((atual) =>
          atual.map((item) =>
            item === edicaoAtiva.nomeAnterior
              ? atualizado.nome
              : item,
          ),
        );

        setSucessoMaterial(
          `Material alterado para "${atualizado.nome}" com sucesso!`,
        );
      }

      setEdicaoAtiva(null);
      setNomeEmEdicao('');
    } catch (e) {
      setErroOpcao(
        mensagemDeErro(
          e,
          'Não foi possível alterar o nome.',
        ),
      );
    } finally {
      setProcessandoOpcao(false);
    }
  }

  function solicitarExclusao(
    categoria: Categoria,
    opcao: Opcao,
  ) {
    if (operacaoBloqueada) return;

    limparMensagensDasOpcoes();

    setEdicaoAtiva(null);
    setNomeEmEdicao('');

    setExclusaoPendente({
      categoria,
      id: opcao.id,
      nome: opcao.nome,
    });
  }

  function cancelarExclusao() {
    if (processandoOpcao) return;

    setExclusaoPendente(null);
    setErroOpcao('');
    setErro('');
  }

  async function confirmarExclusao() {
    if (!exclusaoPendente || operacaoBloqueada) return;

    limparMensagensDasOpcoes();

    if (!token) {
      setErroOpcao('Sua sessão expirou. Entre novamente.');
      return;
    }

    setProcessandoOpcao(true);

    try {
      if (exclusaoPendente.categoria === 'tipo') {
        await api.delete(`/admin/tipos-entidade/${exclusaoPendente.id}`);

        setTiposDisponiveis((atual) =>
          atual.filter(
            (item) => item.id !== exclusaoPendente.id,
          ),
        );

        setTipo((atual) =>
          atual === exclusaoPendente.nome ? '' : atual,
        );

        setSucessoTipo(
          `Tipo de entidade "${exclusaoPendente.nome}" excluído com sucesso!`,
        );
      } else {
        await api.delete(`/admin/materiais/${exclusaoPendente.id}`);

        setMateriaisDisponiveis((atual) =>
          atual.filter(
            (item) => item.id !== exclusaoPendente.id,
          ),
        );

        setMateriais((atual) =>
          atual.filter(
            (item) => item !== exclusaoPendente.nome,
          ),
        );

        setSucessoMaterial(
          `Material "${exclusaoPendente.nome}" excluído com sucesso!`,
        );
      }

      setExclusaoPendente(null);
    } catch (e) {
      // CORREÇÃO:
      // O erro aparece junto da opção,
      // e não no final do formulário.
      setErroOpcao(
        mensagemDeErro(
          e,
          'Não foi possível excluir esta opção. Ela pode estar vinculada a algum ponto de coleta.',
        ),
      );
    } finally {
      setProcessandoOpcao(false);
    }
  }

  async function cadastrar() {
    if (
      operacaoBloqueada ||
      edicaoAtiva !== null ||
      exclusaoPendente !== null
    ) {
      return;
    }

    setErro('');
    setSucesso('');
    setSucessoTipo('');
    setSucessoMaterial('');

    if (!token) {
      setErro('Sua sessão expirou. Entre novamente.');
      return;
    }

    if (!gestorId) {
      setErro('Selecione um gestor responsável.');
      return;
    }

    if (!nome.trim()) {
      setErro('Preencha o nome do ponto.');
      return;
    }

    if (
      !tipo ||
      !tiposDisponiveis.some((item) => item.nome === tipo)
    ) {
      setErro('Selecione um tipo de entidade válido.');
      return;
    }

    if (!endereco.trim()) {
      setErro('Preencha o endereço.');
      return;
    }

    if (!latitude.trim() || !longitude.trim()) {
      setErro('Preencha a latitude e a longitude.');
      return;
    }

    const lat = Number(
      latitude.trim().replace(',', '.'),
    );

    const lon = Number(
      longitude.trim().replace(',', '.'),
    );

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setErro('Informe coordenadas válidas.');
      return;
    }

    if (!capacidade.trim()) {
      setErro('Preencha a capacidade de recebimento.');
      return;
    }

    const cap = Number(capacidade.trim());

    if (!Number.isInteger(cap) || cap < 0) {
      setErro(
        'A capacidade deve ser um número inteiro maior ou igual a zero.',
      );
      return;
    }

    if (materiais.length === 0) {
      setErro('Marque pelo menos um material aceito.');
      return;
    }

    const nomesMateriaisDisponiveis =
      materiaisDisponiveis.map((item) => item.nome);

    if (
      materiais.some(
        (item) =>
          !nomesMateriaisDisponiveis.includes(item),
      )
    ) {
      setErro(
        'Existe um material selecionado que não está mais disponível.',
      );
      return;
    }

    setSalvando(true);

    try {
      await api.post<unknown>('/admin/pontos', {
          gestor_id: gestorId,
          nome: nome.trim(),
          tipo_entidade: tipo,
          endereco: endereco.trim(),
          latitude: lat,
          longitude: lon,
          capacidade_recebimento: cap,
          materiais,
        }).then((r) => r.data);

      setSucesso(
        'Ponto de coleta cadastrado com sucesso!',
      );

      setGestorId(null);
      setNome('');
      setTipo('');
      setEndereco('');
      setLatitude('');
      setLongitude('');
      setCapacidade('');
      setMateriais([]);
    } catch (e) {
      setErro(
        mensagemDeErro(
          e,
          'Não foi possível cadastrar o ponto.',
        ),
      );
    } finally {
      setSalvando(false);
    }
  }

  // Esta função monta as opções de tipos e materiais.
  // O erro aparece diretamente na opção editada/excluída.
  function renderizarOpcao(
    opcao: Opcao,
    categoria: Categoria,
  ) {
    const ehTipo = categoria === 'tipo';

    const selecionado = ehTipo
      ? tipo === opcao.nome
      : materiais.includes(opcao.nome);

    const editando =
      edicaoAtiva?.categoria === categoria &&
      edicaoAtiva.id === opcao.id;

    const confirmandoExclusao =
      exclusaoPendente?.categoria === categoria &&
      exclusaoPendente.id === opcao.id;

    return (
      <View
        key={`${categoria}-${opcao.id}`}
        style={styles.optionContainer}
      >
        <View style={styles.optionRow}>
          <Pressable
            accessibilityRole={
              ehTipo ? 'radio' : 'checkbox'
            }
            accessibilityState={{
              checked: selecionado,
            }}
            disabled={operacaoBloqueada}
            onPress={() => {
              if (ehTipo) {
                setTipo(opcao.nome);
              } else {
                alternarMaterial(opcao.nome);
              }
            }}
            style={[
              styles.optionFlexible,
              ehTipo
                ? styles.option
                : styles.materialOption,
              selecionado && styles.selected,
            ]}
          >
            {ehTipo ? (
              <Text style={styles.optionText}>
                {selecionado ? '◉ ' : '○ '}
                {opcao.nome}
              </Text>
            ) : (
              <>
                <View
                  style={[
                    styles.checkbox,
                    selecionado &&
                      styles.checkboxSelected,
                  ]}
                >
                  {selecionado && (
                    <Text style={styles.checkmark}>
                      ✓
                    </Text>
                  )}
                </View>

                <Text
                  style={[
                    styles.optionText,
                    styles.materialName,
                  ]}
                >
                  {opcao.nome}
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Editar nome de ${opcao.nome}`}
            disabled={operacaoBloqueada}
            onPress={() =>
              iniciarEdicao(categoria, opcao)
            }
            style={[
              styles.iconButton,
              operacaoBloqueada && styles.disabled,
            ]}
          >
            <Text style={styles.iconText}>
              ✏️
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Excluir ${opcao.nome}`}
            disabled={operacaoBloqueada}
            onPress={() =>
              solicitarExclusao(categoria, opcao)
            }
            style={[
              styles.iconButton,
              operacaoBloqueada && styles.disabled,
            ]}
          >
            <Text style={styles.iconText}>
              🗑️
            </Text>
          </Pressable>
        </View>

        {editando && (
          <View style={styles.actionBox}>
            <Text style={styles.actionTitle}>
              {ehTipo
                ? 'Editar nome do tipo de entidade'
                : 'Editar nome do material'}
            </Text>

            <TextInput
              style={styles.input}
              value={nomeEmEdicao}
              onChangeText={setNomeEmEdicao}
              placeholder={
                ehTipo
                  ? 'Nome do tipo de entidade'
                  : 'Nome do material'
              }
              maxLength={ehTipo ? 50 : 80}
              autoCapitalize="sentences"
              editable={!processandoOpcao}
            />

            {!!erroOpcao && (
              <View style={styles.errorBoxLocal}>
                <Text style={styles.errorText}>
                  {erroOpcao}
                </Text>
              </View>
            )}

            <View style={styles.actionButtons}>
              <Pressable
                disabled={processandoOpcao}
                onPress={cancelarEdicao}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                disabled={processandoOpcao}
                onPress={() => void salvarEdicao()}
                style={[
                  styles.confirmButton,
                  processandoOpcao && styles.disabled,
                ]}
              >
                {processandoOpcao ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryText}>
                    Salvar nome
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}

        {confirmandoExclusao && (
          <View style={styles.deleteBox}>
            <Text style={styles.actionTitle}>
              {ehTipo
                ? 'Excluir tipo de entidade?'
                : 'Excluir material?'}
            </Text>

            <Text style={styles.actionDescription}>
              Deseja realmente excluir "{opcao.nome}"?
            </Text>

            <Text style={styles.hint}>
                Se estiver sendo utilizado por algum ponto de coleta, a exclusão será impedida.
            </Text>

            {/* ERRO EXIBIDO AQUI, PERTO DA OPÇÃO */}
            {!!erroOpcao && (
              <View style={styles.errorBoxLocal}>
                <Text style={styles.errorText}>
                  {erroOpcao}
                </Text>
              </View>
            )}

            <View style={styles.actionButtons}>
              <Pressable
                disabled={processandoOpcao}
                onPress={cancelarExclusao}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>
                  Cancelar
                </Text>
              </Pressable>

              <Pressable
                disabled={processandoOpcao}
                onPress={() =>
                  void confirmarExclusao()
                }
                style={[
                  styles.deleteButton,
                  processandoOpcao && styles.disabled,
                ]}
              >
                {processandoOpcao ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryText}>
                    Sim, excluir
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    );
  }

  if (loading) {
    return (
      <ActivityIndicator
        style={{ flex: 1 }}
        color={GREEN}
      />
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

  const cadastroBloqueado =
    operacaoBloqueada ||
    edicaoAtiva !== null ||
    exclusaoPendente !== null ||
    gestores.length === 0 ||
    tiposDisponiveis.length === 0 ||
    materiaisDisponiveis.length === 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{ title: 'Novo Ponto' }}
      />

      <Pressable
        onPress={() => router.replace('/admin')}
        style={styles.backButton}
      >
        <Text style={styles.backText}>
          ← Voltar ao painel
        </Text>
      </Pressable>

      <Text style={styles.title}>
        Cadastrar ponto de coleta
      </Text>

      <Text style={styles.hint}>
        Preencha os campos obrigatórios e selecione as opções disponíveis.
      </Text>

      {carregando ? (
        <View style={styles.loading}>
          <ActivityIndicator color={GREEN} />

          <Text style={styles.hint}>
            Carregando gestores, entidades e materiais...
          </Text>
        </View>
      ) : (
        <>
          {/* GESTOR RESPONSÁVEL */}

          <Text style={styles.label}>
            Gestor responsável *
          </Text>

          <View style={styles.options}>
            {gestores.length === 0 && (
              <Text style={styles.hint}>
                Nenhum gestor homologado encontrado.
              </Text>
            )}

            {gestores.map((gestor) => {
              const selecionado =
                gestorId === gestor.id;

              return (
                <Pressable
                  key={gestor.id}
                  accessibilityRole="radio"
                  accessibilityState={{
                    checked: selecionado,
                  }}
                  onPress={() =>
                    setGestorId(gestor.id)
                  }
                  style={[
                    styles.option,
                    selecionado && styles.selected,
                  ]}
                >
                  <Text style={styles.optionText}>
                    {selecionado ? '◉ ' : '○ '}
                    {gestor.nome}
                  </Text>

                  {!!gestor.email && (
                    <Text style={styles.hint}>
                      {gestor.email}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* NOME DO PONTO */}

          <Text style={styles.label}>
            Nome do ponto *
          </Text>

          <TextInput
            style={styles.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Ex.: Ecoponto Central"
          />

          {/* TIPOS DE ENTIDADE */}

          <Text style={styles.label}>
            Tipo de entidade *
          </Text>

          <Text style={styles.hint}>
            Selecione um tipo cadastrado no sistema.
          </Text>

          <View style={styles.options}>
            {tiposDisponiveis.length === 0 && (
              <Text style={styles.hint}>
                Nenhum tipo de entidade cadastrado.
              </Text>
            )}

            {tiposDisponiveis.map((opcao) =>
              renderizarOpcao(opcao, 'tipo'),
            )}
          </View>

          {!!sucessoTipo && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                ✓ {sucessoTipo}
              </Text>
            </View>
          )}

          {/* ADICIONAR TIPO */}

          <Pressable
            disabled={operacaoBloqueada}
            onPress={() => {
              setMostrarNovoTipo(
                (atual) => !atual,
              );
              setErro('');
              setSucessoTipo('');
            }}
            style={[
              styles.secondary,
              operacaoBloqueada && styles.disabled,
            ]}
          >
            <Text style={styles.secondaryText}>
              {mostrarNovoTipo
                ? '− Cancelar novo tipo'
                : '+ Adicionar novo tipo de entidade'}
            </Text>
          </Pressable>

          {mostrarNovoTipo && (
            <View style={styles.addBox}>
              <Text style={styles.hint}>
                O novo tipo ficará disponível para os próximos cadastros.
              </Text>

              <TextInput
                style={styles.input}
                value={novoTipo}
                onChangeText={setNovoTipo}
                placeholder="Ex.: Associação comunitária"
                maxLength={50}
                autoCapitalize="sentences"
              />

              <Pressable
                disabled={operacaoBloqueada}
                onPress={() => void adicionarTipo()}
                style={[
                  styles.addButton,
                  operacaoBloqueada && styles.disabled,
                ]}
              >
                {salvandoTipo ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryText}>
                    Salvar novo tipo
                  </Text>
                )}
              </Pressable>
            </View>
          )}

          {/* ENDEREÇO */}

          <Text style={styles.label}>
            Endereço *
          </Text>

          <TextInput
            style={styles.input}
            value={endereco}
            onChangeText={setEndereco}
            placeholder="Rua, número, bairro e cidade"
            multiline
          />

          {/* LATITUDE */}

          <Text style={styles.label}>
            Latitude *
          </Text>

          <TextInput
            style={styles.input}
            value={latitude}
            onChangeText={setLatitude}
            keyboardType="numbers-and-punctuation"
            placeholder="Ex.: -20.6600"
          />

          {/* LONGITUDE */}

          <Text style={styles.label}>
            Longitude *
          </Text>

          <TextInput
            style={styles.input}
            value={longitude}
            onChangeText={setLongitude}
            keyboardType="numbers-and-punctuation"
            placeholder="Ex.: -43.7900"
          />

          {/* CAPACIDADE */}

          <Text style={styles.label}>
            Capacidade de recebimento *
          </Text>

          <TextInput
            style={styles.input}
            value={capacidade}
            onChangeText={setCapacidade}
            keyboardType="number-pad"
            placeholder="Número inteiro (0 ou maior)"
          />

          {/* MATERIAIS ACEITOS */}

          <Text style={styles.label}>
            Materiais aceitos *
          </Text>

          <Text style={styles.hint}>
            Marque todos os materiais aceitos pelo ponto.
          </Text>

          <View style={styles.options}>
            {materiaisDisponiveis.length === 0 && (
              <Text style={styles.hint}>
                Nenhum material cadastrado.
              </Text>
            )}

            {materiaisDisponiveis.map((material) =>
              renderizarOpcao(material, 'material'),
            )}
          </View>

          {!!sucessoMaterial && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                ✓ {sucessoMaterial}
              </Text>
            </View>
          )}

          {/* ADICIONAR MATERIAL */}

          <Pressable
            disabled={operacaoBloqueada}
            onPress={() => {
              setMostrarNovoMaterial(
                (atual) => !atual,
              );
              setErro('');
              setSucessoMaterial('');
            }}
            style={[
              styles.secondary,
              operacaoBloqueada && styles.disabled,
            ]}
          >
            <Text style={styles.secondaryText}>
              {mostrarNovoMaterial
                ? '− Cancelar novo material'
                : '+ Adicionar novo material'}
            </Text>
          </Pressable>

          {mostrarNovoMaterial && (
            <View style={styles.addBox}>
              <Text style={styles.hint}>
                O novo material ficará disponível para todos os pontos.
              </Text>

              <TextInput
                style={styles.input}
                value={novoMaterial}
                onChangeText={setNovoMaterial}
                placeholder="Ex.: Pilhas e baterias"
                maxLength={80}
                autoCapitalize="sentences"
              />

              <Pressable
                disabled={operacaoBloqueada}
                onPress={() =>
                  void adicionarMaterial()
                }
                style={[
                  styles.addButton,
                  operacaoBloqueada && styles.disabled,
                ]}
              >
                {salvandoMaterial ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryText}>
                    Salvar novo material
                  </Text>
                )}
              </Pressable>
            </View>
          )}
        </>
      )}

      {/* ERROS GERAIS DO FORMULÁRIO */}

      {!!erro && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {erro}
          </Text>
        </View>
      )}

      {/* SUCESSO DO CADASTRO DO PONTO */}

      {!!sucesso && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            ✓ {sucesso}
          </Text>

          <Pressable
            onPress={() =>
              router.replace('/admin')
            }
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>
              ← Voltar ao painel
            </Text>
          </Pressable>
        </View>
      )}

      {/* CADASTRAR PONTO */}

      <Pressable
        disabled={cadastroBloqueado}
        onPress={() => void cadastrar()}
        style={[
          styles.primary,
          cadastroBloqueado && styles.disabled,
        ]}
      >
        {salvando ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryText}>
            Cadastrar ponto
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: EcoLogTheme.colors.background,
  },

  content: {
  padding: 20,
  paddingTop: 55,
  paddingBottom: 45,
},

  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 10,
  },

  backText: {
    color: GREEN,
    fontWeight: '700',
  },

  title: {
    color: EcoLogTheme.colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },

  hint: {
    color: EcoLogTheme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },

  label: {
    color: EcoLogTheme.colors.text,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 7,
  },

  loading: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 10,
  },

  input: {
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 10,
    backgroundColor: EcoLogTheme.colors.surface,
    padding: 13,
    color: EcoLogTheme.colors.text,
    minHeight: 48,
  },

  options: {
    gap: 8,
  },

  option: {
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 10,
    padding: 12,
    backgroundColor: EcoLogTheme.colors.surface,
  },

  selected: {
    borderColor: GREEN,
    borderWidth: 2,
  },

  optionText: {
    color: EcoLogTheme.colors.text,
    fontWeight: '600',
    textAlign: 'left',
  },

  // CORREÇÃO:
  // Materiais alinhados à esquerda.
  materialOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 10,
    padding: 14,
    backgroundColor: EcoLogTheme.colors.surface,
  },

  materialName: {
    flexShrink: 1,
    textAlign: 'left',
  },

  checkbox: {
    width: 23,
    height: 23,
    borderWidth: 2,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkboxSelected: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },

  checkmark: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  addBox: {
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    backgroundColor: EcoLogTheme.colors.surface,
    borderRadius: 12,
    padding: 14,
    marginTop: 5,
    gap: 10,
  },

  addButton: {
    backgroundColor: GREEN,
    borderRadius: 10,
    padding: 13,
    alignItems: 'center',
    marginTop: 4,
  },

  errorBox: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.dangerText,
    borderRadius: 10,
    padding: 14,
    marginTop: 18,
  },

  // CORREÇÃO:
  // Erro local, sem empurrar a mensagem
  // para o final do formulário.
  errorBoxLocal: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.dangerText,
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },

  errorText: {
    color: EcoLogTheme.colors.dangerText,
    fontWeight: '600',
  },

  successBox: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
    marginBottom: 4,
  },

  successText: {
    color: GREEN,
    fontWeight: '700',
  },

  secondary: {
    paddingVertical: 10,
    alignSelf: 'flex-start',
  },

  secondaryText: {
    color: GREEN,
    fontWeight: '700',
  },

  primary: {
    backgroundColor: GREEN,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },

  primaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    textAlign: 'center',
  },

  disabled: {
    opacity: 0.5,
  },

  optionContainer: {
    gap: 6,
  },

  optionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
  },

  optionFlexible: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },

  iconButton: {
    width: 42,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 10,
  },

  iconText: {
    fontSize: 19,
  },

  actionBox: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },

  actionTitle: {
    color: EcoLogTheme.colors.text,
    fontSize: 14,
    fontWeight: '800',
  },

  actionDescription: {
    color: EcoLogTheme.colors.text,
    fontSize: 13,
    lineHeight: 19,
  },

  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },

  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.border,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: EcoLogTheme.colors.text,
    fontWeight: '700',
  },

  confirmButton: {
    flex: 1,
    backgroundColor: GREEN,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  deleteBox: {
    backgroundColor: EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor: EcoLogTheme.colors.dangerText,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },

  deleteButton: {
    flex: 1,
    backgroundColor: EcoLogTheme.colors.dangerText,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});