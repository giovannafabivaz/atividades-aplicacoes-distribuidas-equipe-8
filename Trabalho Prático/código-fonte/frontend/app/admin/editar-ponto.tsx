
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
import {
  Redirect,
  Stack,
  router,
  useLocalSearchParams,
} from 'expo-router';

import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/services/api';
import { EcoLogTheme } from '../../src/constants/ecoLogTheme';
import { EcoCard } from '../../src/components/EcoCard';
import { mensagemDaApi } from '../../src/services/erros';

type Ponto = {
  id: number;
  gestor_id: number;
  nome: string;
  tipo_entidade: string;
  endereco: string;
  latitude: number | string | null;
  longitude: number | string | null;
  capacidade_recebimento: number;
  status_homologacao: string;
  materiais: string[] | string | null;
};

type Opcao = {
  id: number;
  nome: string;
};

type Formulario = {
  gestor_id: string;
  nome: string;
  tipo_entidade: string;
  endereco: string;
  latitude: string;
  longitude: string;
  capacidade_recebimento: string;
  materiais: string[];
};

const GREEN = EcoLogTheme.colors.primary;
const DARK = EcoLogTheme.colors.text;

function converterMateriais(
  valor: Ponto['materiais']
): string[] {
  if (Array.isArray(valor)) {
    return valor;
  }

  if (typeof valor === 'string' && valor.trim()) {
    return valor
      .split(',')
      .map((material) => material.trim())
      .filter(Boolean);
  }

  return [];
}

export default function EditarPonto() {
  const { usuario, token, loading } = useAuth();

  const parametros = useLocalSearchParams<{
    id?: string | string[];
  }>();

  const idTexto = Array.isArray(parametros.id)
    ? parametros.id[0]
    : parametros.id;

  const pontoId = Number(idTexto);

  const [formulario, setFormulario] =
    useState<Formulario | null>(null);

  const [gestores, setGestores] = useState<Opcao[]>([]);
  const [tipos, setTipos] = useState<Opcao[]>([]);

  const [
    materiaisDisponiveis,
    setMateriaisDisponiveis,
  ] = useState<Opcao[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const carregarDados = useCallback(async () => {
    if (!token) {
      setCarregando(false);
      return;
    }

    if (!Number.isInteger(pontoId) || pontoId <= 0) {
      setErro('Ponto de coleta inválido.');
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro('');

    try {
      const [
        pontos,
        dadosGestores,
        dadosTipos,
        dadosMateriais,
      ] = await Promise.all([
        (await api.get<Ponto[]>('/admin/pontos')).data,
        (await api.get<Opcao[]>('/admin/gestores')).data,
        (await api.get<Opcao[]>('/admin/tipos-entidade')).data,
        (await api.get<Opcao[]>('/admin/materiais')).data,
      ]);

      const ponto = pontos.find(
        (item) => Number(item.id) === pontoId
      );

      if (!ponto) {
        setErro('Ponto de coleta não encontrado.');
        return;
      }

      setGestores(
        Array.isArray(dadosGestores) ? dadosGestores : []
      );

      setTipos(
        Array.isArray(dadosTipos) ? dadosTipos : []
      );

      setMateriaisDisponiveis(
        Array.isArray(dadosMateriais)
          ? dadosMateriais
          : []
      );

      setFormulario({
        gestor_id: String(ponto.gestor_id ?? ''),
        nome: ponto.nome ?? '',
        tipo_entidade: ponto.tipo_entidade ?? '',
        endereco: ponto.endereco ?? '',
        latitude:
          ponto.latitude == null
            ? ''
            : String(ponto.latitude),
        longitude:
          ponto.longitude == null
            ? ''
            : String(ponto.longitude),
        capacidade_recebimento: String(
          ponto.capacidade_recebimento ?? ''
        ),
        materiais: converterMateriais(
          ponto.materiais
        ),
      });
    } catch (e) {
      setErro(
        mensagemDaApi(e, 'Não foi possível carregar os dados do ponto.')
      );
    } finally {
      setCarregando(false);
    }
  }, [token, pontoId]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  function alterarCampo(
    campo: Exclude<keyof Formulario, 'materiais'>,
    valor: string
  ) {
    setFormulario((atual) =>
      atual
        ? {
            ...atual,
            [campo]: valor,
          }
        : atual
    );

    setErro('');
    setSucesso('');
  }

  function alternarMaterial(nome: string) {
    setFormulario((atual) => {
      if (!atual) {
        return atual;
      }

      const selecionado =
        atual.materiais.includes(nome);

      return {
        ...atual,
        materiais: selecionado
          ? atual.materiais.filter(
              (item) => item !== nome
            )
          : [...atual.materiais, nome],
      };
    });

    setErro('');
    setSucesso('');
  }

  function voltarAoPainel() {
    if (salvando) {
      return;
    }

    router.replace('/admin/pontos');
  }

  function cancelar() {
    if (salvando) {
      return;
    }

    router.replace('/admin/pontos');
  }

  async function salvar() {
    if (!token || !formulario || salvando) {
      return;
    }

    setErro('');
    setSucesso('');

    const gestorId = Number(
      formulario.gestor_id
    );

    const latitude = Number(
      formulario.latitude.replace(',', '.')
    );

    const longitude = Number(
      formulario.longitude.replace(',', '.')
    );

    const capacidade = Number(
      formulario.capacidade_recebimento
    );

    if (
      !Number.isInteger(gestorId) ||
      gestorId <= 0 ||
      !formulario.nome.trim() ||
      !formulario.tipo_entidade.trim() ||
      !formulario.endereco.trim() ||
      !formulario.latitude.trim() ||
      !formulario.longitude.trim() ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180 ||
      !formulario.capacidade_recebimento.trim() ||
      !Number.isInteger(capacidade) ||
      capacidade < 0 ||
      formulario.materiais.length === 0
    ) {
      setErro(
        'Preencha todos os campos corretamente e selecione pelo menos um material.'
      );
      return;
    }

    setSalvando(true);

    try {
      await api.patch(`/admin/pontos/${pontoId}`, {
          gestor_id: gestorId,
          nome: formulario.nome.trim(),
          tipo_entidade:
            formulario.tipo_entidade.trim(),
          endereco: formulario.endereco.trim(),
          latitude,
          longitude,
          capacidade_recebimento: capacidade,
          materiais: formulario.materiais,
        });

      setSucesso(
        'Ponto de coleta atualizado com sucesso.'
      );
    } catch (e) {
      setErro(
        mensagemDaApi(e, 'Não foi possível salvar as alterações.')
      );
    } finally {
      setSalvando(false);
    }
  }

  if (loading) {
    return (
      <ActivityIndicator
        style={styles.loading}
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

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{
          title: 'Editar ponto de coleta',
        }}
      />

      <Pressable
        onPress={voltarAoPainel}
        disabled={salvando}
        style={styles.backButton}
      >
        <Text style={styles.backText}>
          ‹ Voltar aos pontos
        </Text>
      </Pressable>

      <Text style={styles.brand}>EcoLog</Text>

      <Text style={styles.title}>
        Editar ponto de coleta
      </Text>

      <Text style={styles.subtitle}>
        Atualize as informações do ponto e salve
        as alterações.
      </Text>

      {carregando ? (
        <ActivityIndicator
          color={GREEN}
          size="large"
          style={styles.loadingData}
        />
      ) : formulario ? (
        <EcoCard style={styles.card}>
          <Text style={styles.label}>
            Nome do ponto
          </Text>

          <TextInput
            value={formulario.nome}
            onChangeText={(valor) =>
              alterarCampo('nome', valor)
            }
            style={styles.input}
            placeholder="Nome do ponto"
            editable={!salvando}
          />

          <Text style={styles.label}>
            Gestor responsável
          </Text>

          <View style={styles.options}>
            {gestores.map((gestor) => {
              const selecionado =
                formulario.gestor_id ===
                String(gestor.id);

              return (
                <Pressable
                  key={gestor.id}
                  disabled={salvando}
                  onPress={() =>
                    alterarCampo(
                      'gestor_id',
                      String(gestor.id)
                    )
                  }
                  style={[
                    styles.option,
                    selecionado &&
                      styles.optionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selecionado &&
                        styles.optionTextSelected,
                    ]}
                  >
                    {selecionado ? '✓ ' : ''}
                    {gestor.nome}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>
            Tipo de entidade
          </Text>

          <View style={styles.options}>
            {tipos.map((tipo) => {
              const selecionado =
                formulario.tipo_entidade ===
                tipo.nome;

              return (
                <Pressable
                  key={tipo.id}
                  disabled={salvando}
                  onPress={() =>
                    alterarCampo(
                      'tipo_entidade',
                      tipo.nome
                    )
                  }
                  style={[
                    styles.option,
                    selecionado &&
                      styles.optionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      selecionado &&
                        styles.optionTextSelected,
                    ]}
                  >
                    {selecionado ? '✓ ' : ''}
                    {tipo.nome}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>
            Endereço
          </Text>

          <TextInput
            value={formulario.endereco}
            onChangeText={(valor) =>
              alterarCampo('endereco', valor)
            }
            style={styles.input}
            placeholder="Endereço completo"
            editable={!salvando}
          />

          <Text style={styles.label}>
            Latitude
          </Text>

          <TextInput
            value={formulario.latitude}
            onChangeText={(valor) =>
              alterarCampo('latitude', valor)
            }
            style={styles.input}
            keyboardType="numbers-and-punctuation"
            placeholder="Ex.: -20.6600"
            editable={!salvando}
          />

          <Text style={styles.label}>
            Longitude
          </Text>

          <TextInput
            value={formulario.longitude}
            onChangeText={(valor) =>
              alterarCampo('longitude', valor)
            }
            style={styles.input}
            keyboardType="numbers-and-punctuation"
            placeholder="Ex.: -43.7900"
            editable={!salvando}
          />

          <Text style={styles.label}>
            Capacidade de recebimento
          </Text>

          <TextInput
            value={
              formulario.capacidade_recebimento
            }
            onChangeText={(valor) =>
              alterarCampo(
                'capacidade_recebimento',
                valor
              )
            }
            style={styles.input}
            keyboardType="numeric"
            placeholder="Capacidade"
            editable={!salvando}
          />

          <Text style={styles.label}>
            Materiais aceitos
          </Text>

          <Text style={styles.helpText}>
            Selecione pelo menos um material.
          </Text>

          <View style={styles.options}>
            {materiaisDisponiveis.map(
              (material) => {
                const selecionado =
                  formulario.materiais.includes(
                    material.nome
                  );

                return (
                  <Pressable
                    key={material.id}
                    disabled={salvando}
                    onPress={() =>
                      alternarMaterial(
                        material.nome
                      )
                    }
                    style={[
                      styles.option,
                      selecionado &&
                        styles.optionSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        selecionado &&
                          styles.optionTextSelected,
                      ]}
                    >
                      {selecionado
                        ? '☑ '
                        : '☐ '}
                      {material.nome}
                    </Text>
                  </Pressable>
                );
              }
            )}
          </View>

          {erro ? (
            <Text style={styles.errorText}>
              {erro}
            </Text>
          ) : null}

          {sucesso ? (
            <Text style={styles.successText}>
              {sucesso}
            </Text>
          ) : null}

          <Pressable
            onPress={() => void salvar()}
            disabled={salvando}
            style={[
              styles.saveButton,
              salvando &&
                styles.disabledButton,
            ]}
          >
            {salvando ? (
              <ActivityIndicator
                color="#FFFFFF"
              />
            ) : (
              <Text
                style={styles.saveButtonText}
              >
                Salvar alterações
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={cancelar}
            disabled={salvando}
            style={[
              styles.cancelButton,
              salvando &&
                styles.disabledButton,
            ]}
          >
            <Text
              style={styles.cancelButtonText}
            >
              Cancelar
            </Text>
          </Pressable>
        </EcoCard>
      ) : (
        <EcoCard style={styles.card}>
          <Text style={styles.errorText}>
            {erro ||
              'Não foi possível abrir o ponto de coleta.'}
          </Text>

          <Pressable
            onPress={() =>
              void carregarDados()
            }
            style={styles.cancelButton}
          >
            <Text
              style={styles.cancelButtonText}
            >
              Tentar novamente
            </Text>
          </Pressable>
        </EcoCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
  },

  screen: {
    flex: 1,
    backgroundColor:
      EcoLogTheme.colors.background,
  },

  container: {
  padding: EcoLogTheme.spacing.screenPadding,
  paddingTop: 55,
  paddingBottom: 32,
},

  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    marginBottom: 14,
  },

  backText: {
    color: GREEN,
    fontSize: 14,
    fontWeight: '700',
  },

  brand: {
    color: GREEN,
    fontSize: 18,
    fontWeight: '800',
  },

  title: {
    color: DARK,
    fontSize: 26,
    fontWeight: '800',
    marginTop: 8,
  },

  subtitle: {
    color:
      EcoLogTheme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 20,
  },

  loadingData: {
    marginVertical: 32,
  },

  card: {
    marginTop: 4,
  },

  label: {
    color: DARK,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },

  input: {
    backgroundColor:
      EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor:
      EcoLogTheme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: DARK,
    fontSize: 14,
  },

  helpText: {
    color:
      EcoLogTheme.colors.textSecondary,
    fontSize: 12,
    marginBottom: 10,
  },

  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  option: {
    backgroundColor:
      EcoLogTheme.colors.surface,
    borderWidth: 1,
    borderColor:
      EcoLogTheme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  optionSelected: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },

  optionText: {
    color: DARK,
    fontSize: 12,
    fontWeight: '600',
  },

  optionTextSelected: {
    color: '#FFFFFF',
  },

  errorText: {
    color:
      EcoLogTheme.colors.dangerText,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 16,
  },

  successText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 16,
  },

  saveButton: {
    backgroundColor: GREEN,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.6,
  },

  cancelButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },

  cancelButtonText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: '700',
  },
});