import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  StatusBar,
  Modal,
  TextInput,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../src/context/AuthContext';
import { usuariosAPI } from '../../src/services/api';
import { mensagemDaApi } from '../../src/services/erros';
import { useImpactoCidadao } from '../../src/hooks/useImpactoCidadao';
import { nivelPorPontos } from '../../src/constants/impacto';
import { formatarIndicador } from '../../src/constants/impacto';

export default function PerfilScreen() {
  const router = useRouter();
  const { usuario, logout, setUsuario } = useAuth() as any;

  // Indicadores do servidor (GET /api/usuarios/me/impacto): mesma fonte da tela Início (D9).
  const { impacto, erro: erroImpacto } = useImpactoCidadao();

  // Estados de controle dos modais de configurações
  const [modalEditarPerfil, setModalEditarPerfil] = useState(false);
  const [modalNotificacoes, setModalNotificacoes] = useState(false);
  const [modalLocalizacao, setModalLocalizacao] = useState(false);
  const [modalPrivacidade, setModalPrivacidade] = useState(false);
  const [modalIdioma, setModalIdioma] = useState(false);
  const [modalAjuda, setModalAjuda] = useState(false);

  // Estados dos formulários de edição
  const [nomeForm, setNomeForm] = useState('');
  const [telefoneForm, setTelefoneForm] = useState('');
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [mensagemPerfil, setMensagemPerfil] = useState({ tipo: '', texto: '' });

  // Estados de preferências
  const [notifPush, setNotifPush] = useState(true);
  const [notifLembretes, setNotifLembretes] = useState(true);
  const [gpsAtivo, setGpsAtivo] = useState(true);
  const [perfilAnonimo, setPerfilAnonimo] = useState(false);
  const [idiomaSelecionado, setIdiomaSelecionado] = useState('pt');

  const executarLogout = async () => {
    try {
      if (typeof logout === 'function') {
        await logout();
      }
    } catch (erro) {
      console.error('Erro ao efetuar logout:', erro);
    } finally {
      if (Platform.OS === 'web') {
        window.location.href = '/';
        return;
      }
      router.dismissAll();
      router.replace('/');
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      const confirmou = window.confirm('Deseja realmente desconectar a sua conta do EcoLog?');
      if (confirmou) {
        void executarLogout();
      }
      return;
    }

    Alert.alert('Sair da Conta', 'Deseja realmente desconectar a sua conta do EcoLog?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void executarLogout() },
    ]);
  };

  const handleAbrirEditarPerfil = async () => {
    setNomeForm(usuario?.nome || usuario?.nome_completo || '');
    setTelefoneForm(usuario?.telefone || '');
    setMensagemPerfil({ tipo: '', texto: '' });
    setModalEditarPerfil(true);
    // Busca os dados atuais no servidor (inclui o telefone, que não vem no login).
    try {
      const atual = await usuariosAPI.getPerfil();
      if (atual?.nome) setNomeForm(atual.nome);
      setTelefoneForm(atual?.telefone || '');
    } catch {
      // Mantém os dados locais; o erro real aparece ao salvar, se persistir.
    }
  };

  const handleSalvarPerfil = async () => {
    setMensagemPerfil({ tipo: '', texto: '' });
    const nomeLimpo = nomeForm.trim().replace(/\s+/g, ' ');
    const telefoneLimpo = telefoneForm.trim();

    if (nomeLimpo.length < 2) {
      setMensagemPerfil({ tipo: 'erro', texto: 'Informe um nome com pelo menos 2 letras.' });
      return;
    }

    const digitosTelefone = telefoneLimpo.replace(/\D/g, '');
    if (telefoneLimpo && (digitosTelefone.length < 10 || digitosTelefone.length > 11)) {
      setMensagemPerfil({ tipo: 'erro', texto: 'Informe o telefone com DDD (10 ou 11 dígitos).' });
      return;
    }

    try {
      setSalvandoPerfil(true);

      // Única rota de atualização: PATCH /api/usuarios/me.
      const resposta = await usuariosAPI.atualizarPerfil({
        nome: nomeLimpo,
        telefone: telefoneLimpo,
      });
      const atualizado = resposta?.usuario || {};

      // Só atualiza a sessão local depois da resposta 2xx, com os dados devolvidos pela API.
      if (typeof setUsuario === 'function') {
        await setUsuario({
          ...usuario,
          nome: atualizado.nome ?? nomeLimpo,
          telefone: atualizado.telefone ?? null,
        });
      }

      setMensagemPerfil({ tipo: 'sucesso', texto: resposta?.mensagem || 'Perfil atualizado com sucesso!' });
      setTimeout(() => {
        setModalEditarPerfil(false);
      }, 1200);
    } catch (error) {
      setMensagemPerfil({
        tipo: 'erro',
        texto: mensagemDaApi(error, 'Não foi possível salvar as alterações.'),
      });
    } finally {
      setSalvandoPerfil(false);
    }
  };

  const nomeExibicao = usuario?.nome || usuario?.nome_completo || 'Cidadão EcoLog';

  const fmt = formatarIndicador;
  const totalReciclado = fmt(impacto.totalKg);
  const co2Evitado = fmt(impacto.co2Kg);
  const aguaPreservada = fmt(impacto.aguaL);
  const energiaSalva = fmt(impacto.energiaKwh);
  const pontosEcoLog = impacto.pontos;
  // Coletas = agendamentos CONCLUÍDOS (não conta pendentes nem cancelados).
  const totalAgendamentos = impacto.coletas;

  const nivelExibicao = `Reciclador ${nivelPorPontos(pontosEcoLog).nivel} ✦`;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* CABEÇALHO COM DIMENSÕES PADRÃO MOBILE */}
        <LinearGradient
          colors={['#1F7C46', '#268E52']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerCircleTop} />
          <View style={styles.headerCircleBottom} />

          <View style={styles.headerContent}>
            <View style={styles.avatarBorder}>
              <View style={styles.avatarInner}>
                <Ionicons name="person" size={32} color="#FFFFFF" />
              </View>
            </View>

            <View style={styles.headerTextContainer}>
              <Text style={styles.headerUserName} numberOfLines={1}>
                {nomeExibicao}
              </Text>
              <View style={styles.nivelBadge}>
                <Text style={styles.nivelBadgeTexto} numberOfLines={1}>{nivelExibicao}</Text>
              </View>
              <Text style={styles.headerUserEmail} numberOfLines={1}>
                {usuario?.email || 'eco.cidadao@ecolog.com'}
              </Text>
            </View>

            <TouchableOpacity style={styles.btnEditarIconeTopo} onPress={handleAbrirEditarPerfil} activeOpacity={0.8}>
              <Ionicons name="pencil" size={15} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.bodyContent}>
          {/* --- REQUISITO 12: IMPACTO ECOLÓGICO DAS DOAÇÕES (PROPORÇÃO IDÊNTICA AO DASHBOARD) --- */}
          <View style={styles.cardImpacto}>
            <View style={styles.impactoHeaderRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.impactoSubtitulo}>HISTÓRICO ACUMULADO</Text>
                <Text style={styles.impactoTitulo}>Seu Impacto das Doações</Text>
              </View>
              <View style={styles.badgeKilos}>
                <Ionicons name="planet" size={13} color="#15803D" />
                <Text style={styles.badgeKilosTexto}>{totalReciclado} kg</Text>
              </View>
            </View>

            {/* Grid 3 Colunas com os mesmos paddings e raio de borda do Card de Impacto da Home */}
            <View style={styles.metricasRow}>
              <View style={[styles.metricaBox, { backgroundColor: '#EAF7EE' }]}>
                <Ionicons name="leaf" size={18} color="#16A34A" />
                <Text style={[styles.metricaValor, { color: '#14532D' }]}>{co2Evitado} kg</Text>
                <Text style={styles.metricaRotulo}>CO₂ evitado</Text>
              </View>

              <View style={[styles.metricaBox, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="water" size={18} color="#0284C7" />
                <Text style={[styles.metricaValor, { color: '#0369A1' }]}>{aguaPreservada} L</Text>
                <Text style={styles.metricaRotulo}>Água poupada</Text>
              </View>

              <View style={[styles.metricaBox, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="flash" size={18} color="#D97706" />
                <Text style={[styles.metricaValor, { color: '#B45309' }]}>{energiaSalva} kWh</Text>
                <Text style={styles.metricaRotulo}>Energia salva</Text>
              </View>
            </View>

            {/* Linha de rodapé do card */}
            <View style={styles.impactoRodape}>
              <View style={styles.impactoRodapeItem}>
                <Ionicons name="calendar-outline" size={14} color="#64748B" />
                <Text style={styles.impactoRodapeTexto}>
                  <Text style={{ fontWeight: '800', color: '#1E293B' }}>{totalAgendamentos}</Text> {totalAgendamentos === 1 ? 'coleta' : 'coletas'}
                </Text>
              </View>
              <View style={styles.impactoRodapeItem}>
                <Text style={{ fontSize: 13 }}>🪙</Text>
                <Text style={styles.impactoRodapeTexto}>
                  <Text style={{ fontWeight: '800', color: '#1E293B' }}>{pontosEcoLog.toLocaleString('pt-BR')}</Text> pontos
                </Text>
              </View>
            </View>
          </View>

          {erroImpacto ? (
            <Text style={{ color: '#B91C1C', fontSize: 13, marginBottom: 12 }}>{erroImpacto}</Text>
          ) : null}

          {/* --- CONQUISTAS --- */}
          <Text style={styles.secaoTitulo}>Conquistas</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.conquistasScroll}>
            <View style={styles.conquistaCard}>
              <View style={styles.conquistaIconCircle}>
                <Ionicons name="leaf" size={20} color="#16A34A" />
              </View>
              <Text style={styles.conquistaLabel} numberOfLines={2}>Primeiro Descarte</Text>
            </View>

            <View style={styles.conquistaCard}>
              <View style={styles.conquistaIconCircle}>
                <Ionicons name="sync" size={20} color="#16A34A" />
              </View>
              <Text style={styles.conquistaLabel} numberOfLines={2}>Reciclador Ativo</Text>
            </View>

            <View style={styles.conquistaCard}>
              <View style={styles.conquistaIconCircle}>
                <Ionicons name="water" size={20} color="#0EA5E9" />
              </View>
              <Text style={styles.conquistaLabel} numberOfLines={2}>Protetor da Água</Text>
            </View>

            <View style={styles.conquistaCard}>
              <View style={styles.conquistaIconCircle}>
                <Ionicons name="flash" size={20} color="#EAB308" />
              </View>
              <Text style={styles.conquistaLabel} numberOfLines={2}>Economizador</Text>
            </View>
          </ScrollView>

          {/* --- CONFIGURAÇÕES --- */}
          <Text style={styles.secaoTitulo}>Preferências da Conta</Text>
          <View style={styles.configCard}>
            <TouchableOpacity style={styles.configItem} onPress={handleAbrirEditarPerfil} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>👤</Text>
              <Text style={styles.configText}>Editar Perfil</Text>
              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.configItem} onPress={() => setModalNotificacoes(true)} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>🔔</Text>
              <Text style={styles.configText}>Notificações</Text>
              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.configItem} onPress={() => setModalLocalizacao(true)} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>📍</Text>
              <Text style={styles.configText}>Localização e Região</Text>
              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.configItem} onPress={() => router.push('/sobre')} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>🌱</Text>
              <Text style={styles.configText}>Sobre o EcoLog e os ODS</Text>
              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.configItem} onPress={() => setModalPrivacidade(true)} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>🔒</Text>
              <Text style={styles.configText}>Privacidade e LGPD</Text>
              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.configItem} onPress={() => setModalIdioma(true)} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>🌐</Text>
              <Text style={styles.configText}>Idioma do Aplicativo</Text>
              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.configItem} onPress={() => setModalAjuda(true)} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>❓</Text>
              <Text style={styles.configText}>Ajuda e Suporte</Text>
              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.configItem, { borderBottomWidth: 0 }]} onPress={handleLogout} activeOpacity={0.7}>
              <Text style={styles.configEmoji}>🚪</Text>
              <Text style={[styles.configText, styles.sairText]}>Sair da conta</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* --- MODAIS COM FORMATO SHEET CONTAINER (PROPORCIONAL AO RESTO DO APP) --- */}
      {/* 1: EDITAR PERFIL */}
      {modalEditarPerfil && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalEditarPerfil(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>CONFIGURAÇÃO</Text>
                <Text style={styles.modalTitulo}>Editar Perfil</Text>
              </View>
              <TouchableOpacity onPress={() => setModalEditarPerfil(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            {mensagemPerfil.texto ? (
              <View
                style={[
                  styles.statusBox,
                  mensagemPerfil.tipo === 'sucesso' ? styles.statusBoxSucesso : styles.statusBoxErro,
                ]}
              >
                <Ionicons
                  name={mensagemPerfil.tipo === 'sucesso' ? 'checkmark-circle' : 'alert-circle'}
                  size={15}
                  color={mensagemPerfil.tipo === 'sucesso' ? '#15803D' : '#DC2626'}
                />
                <Text
                  style={[
                    styles.statusBoxTexto,
                    mensagemPerfil.tipo === 'sucesso' ? { color: '#15803D' } : { color: '#DC2626' },
                  ]}
                >
                  {mensagemPerfil.texto}
                </Text>
              </View>
            ) : null}

            <Text style={styles.inputLabel}>NOME COMPLETO</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.textInput}
                value={nomeForm}
                onChangeText={setNomeForm}
                placeholder="Seu nome"
                placeholderTextColor="#94A3B8"
                maxLength={100}
              />
            </View>

            <Text style={[styles.inputLabel, { marginTop: 12 }]}>TELEFONE DE CONTATO</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.textInput}
                value={telefoneForm}
                onChangeText={setTelefoneForm}
                placeholder="(00) 00000-0000"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                maxLength={16}
              />
            </View>

            <Text style={[styles.inputLabel, { marginTop: 12 }]}>E-MAIL (SOMENTE LEITURA)</Text>
            <View style={[styles.inputWrapper, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]}>
              <TextInput
                style={[styles.textInput, { color: '#64748B' }]}
                value={usuario?.email || ''}
                editable={false}
              />
            </View>

            <TouchableOpacity
              style={styles.btnSalvar}
              onPress={handleSalvarPerfil}
              disabled={salvandoPerfil}
              activeOpacity={0.85}
            >
              {salvandoPerfil ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.btnSalvarTexto}>Salvar Alterações</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 2: NOTIFICAÇÕES */}
      {modalNotificacoes && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalNotificacoes(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>PREFERÊNCIAS</Text>
                <Text style={styles.modalTitulo}>Notificações</Text>
              </View>
              <TouchableOpacity onPress={() => setModalNotificacoes(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.switchTitulo}>Notificações Push</Text>
                <Text style={styles.switchSub}>Alertas sobre o status das coletas agendadas.</Text>
              </View>
              <Switch value={notifPush} onValueChange={setNotifPush} trackColor={{ false: '#CBD5E1', true: '#86EFAC' }} thumbColor={notifPush ? '#16A34A' : '#F1F5F9'} />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.switchTitulo}>Lembretes de Coleta</Text>
                <Text style={styles.switchSub}>Aviso no dia anterior da data agendada.</Text>
              </View>
              <Switch value={notifLembretes} onValueChange={setNotifLembretes} trackColor={{ false: '#CBD5E1', true: '#86EFAC' }} thumbColor={notifLembretes ? '#16A34A' : '#F1F5F9'} />
            </View>

            <TouchableOpacity style={styles.btnSalvar} onPress={() => setModalNotificacoes(false)}>
              <Text style={styles.btnSalvarTexto}>Salvar Preferências</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 3: LOCALIZAÇÃO */}
      {modalLocalizacao && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalLocalizacao(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>PREFERÊNCIAS</Text>
                <Text style={styles.modalTitulo}>Localização e Região</Text>
              </View>
              <TouchableOpacity onPress={() => setModalLocalizacao(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescricao}>
              Defina sua área para listar ecopontos e rotas mais próximas de você.
            </Text>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.switchTitulo}>GPS Automático</Text>
                <Text style={styles.switchSub}>Filtrar ecopontos pela distância real atual.</Text>
              </View>
              <Switch value={gpsAtivo} onValueChange={setGpsAtivo} trackColor={{ false: '#CBD5E1', true: '#86EFAC' }} thumbColor={gpsAtivo ? '#16A34A' : '#F1F5F9'} />
            </View>

            <TouchableOpacity style={styles.btnSalvar} onPress={() => setModalLocalizacao(false)}>
              <Text style={styles.btnSalvarTexto}>Concluir</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 4: PRIVACIDADE */}
      {modalPrivacidade && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalPrivacidade(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>SEGURANÇA</Text>
                <Text style={styles.modalTitulo}>Privacidade e LGPD</Text>
              </View>
              <TouchableOpacity onPress={() => setModalPrivacidade(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescricao}>
              O EcoLog garante a proteção de dados conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
            </Text>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.switchTitulo}>Perfil Anônimo</Text>
                <Text style={styles.switchSub}>Ocultar seu nome nos rankings públicos da comunidade.</Text>
              </View>
              <Switch value={perfilAnonimo} onValueChange={setPerfilAnonimo} trackColor={{ false: '#CBD5E1', true: '#86EFAC' }} thumbColor={perfilAnonimo ? '#16A34A' : '#F1F5F9'} />
            </View>

            <TouchableOpacity style={styles.btnSalvar} onPress={() => setModalPrivacidade(false)}>
              <Text style={styles.btnSalvarTexto}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 5: IDIOMA */}
      {modalIdioma && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalIdioma(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>SISTEMA</Text>
                <Text style={styles.modalTitulo}>Idioma do App</Text>
              </View>
              <TouchableOpacity onPress={() => setModalIdioma(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.idiomaItem, idiomaSelecionado === 'pt' && styles.idiomaItemAtivo]}
              onPress={() => setIdiomaSelecionado('pt')}
            >
              <Text style={styles.idiomaTexto}>🇧🇷 Português (Brasil)</Text>
              {idiomaSelecionado === 'pt' && <Ionicons name="checkmark-circle" size={16} color="#15803D" />}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.idiomaItem, idiomaSelecionado === 'en' && styles.idiomaItemAtivo]}
              onPress={() => setIdiomaSelecionado('en')}
            >
              <Text style={styles.idiomaTexto}>🇺🇸 English (US)</Text>
              {idiomaSelecionado === 'en' && <Ionicons name="checkmark-circle" size={16} color="#15803D" />}
            </TouchableOpacity>

            <TouchableOpacity style={styles.btnSalvar} onPress={() => setModalIdioma(false)}>
              <Text style={styles.btnSalvarTexto}>Confirmar Idioma</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 6: AJUDA */}
      {modalAjuda && (
        <View style={styles.phoneSheetOverlay}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={() => setModalAjuda(false)} />
          <View style={styles.sheetContainer}>
            <View style={styles.modalHandleBar} />
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalPreTitulo}>SUPORTE</Text>
                <Text style={styles.modalTitulo}>Ajuda e Suporte</Text>
              </View>
              <TouchableOpacity onPress={() => setModalAjuda(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={18} color="#475569" />
              </TouchableOpacity>
            </View>

            <View style={styles.suporteCard}>
              <Ionicons name="mail" size={18} color="#15803D" />
              <View style={{ flex: 1 }}>
                <Text style={styles.suporteCardTitulo}>E-mail de Atendimento</Text>
                <Text style={styles.suporteCardTexto}>suporte@ecolog.com.br</Text>
              </View>
            </View>

            <View style={styles.suporteCard}>
              <Ionicons name="chatbubbles" size={18} color="#15803D" />
              <View style={{ flex: 1 }}>
                <Text style={styles.suporteCardTitulo}>Dúvidas sobre Triagem</Text>
                <Text style={styles.suporteCardTexto}>Veja as diretrizes completas na tela inicial.</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.btnSalvar} onPress={() => setModalAjuda(false)}>
              <Text style={styles.btnSalvarTexto}>Fechar</Text>
            </TouchableOpacity>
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
  scrollContent: {
    paddingBottom: 36,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 40,
    paddingBottom: 24,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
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
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBorder: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
    minWidth: 0,
  },
  headerUserName: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  nivelBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 4,
    maxWidth: '100%',
  },
  nivelBadgeTexto: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  headerUserEmail: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
  },
  btnEditarIconeTopo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bodyContent: {
    paddingHorizontal: 18,
    marginTop: 18,
  },
  cardImpacto: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  impactoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 12,
  },
  impactoSubtitulo: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  impactoTitulo: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#15803D',
    marginTop: 2,
  },
  badgeKilos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexShrink: 0,
  },
  badgeKilosTexto: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  metricasRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  metricaBox: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  metricaValor: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 4,
  },
  metricaRotulo: {
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
    fontWeight: '600',
  },
  impactoRodape: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  impactoRodapeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  impactoRodapeTexto: {
    fontSize: 11,
    color: '#64748B',
  },
  secaoTitulo: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 10,
  },
  conquistasScroll: {
    paddingBottom: 18,
    paddingRight: 18,
    gap: 10,
  },
  conquistaCard: {
    width: 90,
    height: 98,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  conquistaIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  conquistaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
    textAlign: 'center',
    lineHeight: 13,
  },
  configCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#E8EFE8',
    overflow: 'hidden',
  },
  configItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  configEmoji: {
    fontSize: 15,
    width: 26,
  },
  configText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  sairText: {
    color: '#EF4444',
  },
  // MODAIS EM FORMATO SHEET IDENTICO AO DASHBOARD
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalPreTitulo: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalTitulo: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDescricao: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 5,
  },
  inputWrapper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    justifyContent: 'center',
  },
  textInput: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
  },
  btnSalvar: {
    backgroundColor: '#15803D',
    borderRadius: 14,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  btnSalvarTexto: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 8,
    marginBottom: 10,
  },
  statusBoxSucesso: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  statusBoxErro: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
  },
  statusBoxTexto: {
    fontSize: 11.5,
    fontWeight: '600',
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  switchTitulo: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  switchSub: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 14,
  },
  idiomaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  idiomaItemAtivo: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  idiomaTexto: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  suporteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    gap: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  suporteCardTitulo: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  suporteCardTexto: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
  },
});