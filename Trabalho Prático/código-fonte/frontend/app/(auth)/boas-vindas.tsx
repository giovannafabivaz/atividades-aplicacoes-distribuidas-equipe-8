import React, { useRef, useState } from 'react';

import {

  View,

  Text,

  StyleSheet,

  TouchableOpacity,

  useWindowDimensions,

  Platform,

  StatusBar,

  Image,

  ScrollView,

  NativeSyntheticEvent,

  NativeScrollEvent,

} from 'react-native';

import { Redirect, useRouter } from 'expo-router';

import { LinearGradient } from 'expo-linear-gradient';

import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../src/context/AuthContext';
import { rotaInicialPorPerfil } from '../../src/navigation/rotas';



const logoEcoLog = require('../../assets/LogoEcolog.png');



// Altura do card de botões

const CARD_HEIGHT = 330;



export default function WelcomeScreen() {

  const router = useRouter();

  const { height } = useWindowDimensions();

  const scrollViewRef = useRef<ScrollView>(null);

  const auth = useAuth() as any;

  const [scrollY, setScrollY] = useState(0);



  // Rola até a parada exata do card

  const handleAbrirCard = () => {

    scrollViewRef.current?.scrollTo({

      y: CARD_HEIGHT,

      animated: true,

    });

  };



  // Rola de volta para o topo (fecha o card)

  const handleFecharCard = () => {

    scrollViewRef.current?.scrollTo({

      y: 0,

      animated: true,

    });

  };



  const handleIrParaLogin = () => {

    router.push('/(auth)/login');

  };



  const handleIrParaCadastro = () => {

    router.push('/(auth)/register');

  };



  const handleEntrarComoAdmin = () => {

  if (Platform.OS === 'web' && typeof window !== 'undefined') {

    const urlAtual = window.location.href;



    if (urlAtual.includes('-8082.')) {

      window.location.href = urlAtual.replace('-8082.', '-8081.');

      return;

    }

    if (urlAtual.includes(':8082')) {

      window.location.href = urlAtual.replace(':8082', ':8081');

      return;

    }

  }



  router.push('/(auth)/login');

};

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {

    setScrollY(event.nativeEvent.contentOffset.y);

  };



  // Com sessão salva, vai direto para a área do perfil (evita "perder" o login ao recarregar).
  if (!auth?.carregando && auth?.usuario?.token) {
    return <Redirect href={rotaInicialPorPerfil(auth.usuario) as any} />;
  }

  return (

    <View style={styles.container}>

      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />



      {/* --- PARTE 1: FUNDO FIXO COM LOGO E TEXTO ELEVADOS --- */}

      <View style={StyleSheet.absoluteFill}>

        <LinearGradient

          colors={['#064E3B', '#047857', '#10B981']}

          start={{ x: 0, y: 0 }}

          end={{ x: 1, y: 1 }}

          style={styles.gradientBackground}

        >

          <View style={styles.decorativeSphere1} />

          <View style={styles.decorativeSphere2} />

          <View style={styles.decorativeSphere3} />



          {/* Wrapper posicionado para manter o conteúdo legível acima da borda */}

          <View style={styles.heroCenterWrapper}>

            <View style={styles.logoBadge}>

              <Image

                source={logoEcoLog}

                style={styles.logoImage}

                resizeMode="contain"

              />

            </View>



            <Text style={styles.brandTitle}>EcoLog</Text>

            <Text style={styles.heroTagline}>

              Transforme o seu descarte em{'\n'}impacto sustentável

            </Text>

            <Text style={styles.heroDescription}>

              Agende coletas, localize ecopontos parceiros e acompanhe o ciclo de reciclagem em Nova Lima.

            </Text>

          </View>

        </LinearGradient>

      </View>



      {/* --- PARTE 2: BOTÃO FLUTUANTE INICIAL --- */}

      {scrollY < 20 && (

        <View style={styles.fixedIndicatorContainer} pointerEvents="box-none">

          <TouchableOpacity

            style={styles.subtleIndicator}

            onPress={handleAbrirCard}

            activeOpacity={0.75}

          >

            <Ionicons name="chevron-up" size={16} color="rgba(255, 255, 255, 0.95)" />

            <Text style={styles.subtleText}>Deslize para acessar</Text>

          </TouchableOpacity>

        </View>

      )}



      {/* --- PARTE 3: SCROLLVIEW INTERATIVO COM TRAVA RÍGIDA --- */}

      <ScrollView

        ref={scrollViewRef}

        style={StyleSheet.absoluteFill}

        contentContainerStyle={styles.scrollContent}

        showsVerticalScrollIndicator={false}

        bounces={false}

        overScrollMode="never"

        onScroll={handleScroll}

        scrollEventThrottle={16}

        snapToOffsets={[0, CARD_HEIGHT]}

        snapToEnd={false}

        decelerationRate="fast"

      >

        {/* Espaço inicial do tamanho exato da tela */}

        <View style={{ height }} />



        {/* Card Branco com botões */}

        <View style={styles.bottomSheet}>

          <TouchableOpacity

            activeOpacity={0.6}

            onPress={handleFecharCard}

            style={styles.handleContainer}

          >

            <View style={styles.handleBar} />

          </TouchableOpacity>



          <Text style={styles.ctaTitle}>Bem-vindo ao EcoLog</Text>

          <Text style={styles.ctaSubtitle}>Escolha como deseja acessar a plataforma:</Text>



          <View style={styles.buttonsContainer}>

            {/* 1. Entrar (Cidadão e Gestor entram por aqui) */}

            <TouchableOpacity

              style={styles.btnLoginContainer}

              onPress={handleIrParaLogin}

              activeOpacity={0.88}

            >

              <LinearGradient

                colors={['#16A34A', '#15803D']}

                start={{ x: 0, y: 0 }}

                end={{ x: 1, y: 0 }}

                style={styles.gradientBtn}

              >

                <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />

                <Text style={styles.btnLoginText}>Entrar na Minha Conta</Text>

              </LinearGradient>

            </TouchableOpacity>



            {/* 2. Criar Conta */}

            <TouchableOpacity

              style={styles.btnRegister}

              onPress={handleIrParaCadastro}

              activeOpacity={0.85}

            >

              <Ionicons name="person-add-outline" size={18} color="#15803D" />

              <Text style={styles.btnRegisterText}>Criar Nova Conta</Text>

            </TouchableOpacity>



            {/* Sobre o app e os ODS (público) */}
            <TouchableOpacity
              style={styles.linkSobre}
              onPress={() => router.push('/sobre')}
              activeOpacity={0.7}
              accessibilityRole="link"
            >
              <Ionicons name="leaf-outline" size={15} color="#15803D" />
              <Text style={styles.linkSobreText}>Conheça o EcoLog e os ODS</Text>
            </TouchableOpacity>

            {/* Divisor */}

            <View style={styles.dividerRow}>

              <View style={styles.dividerLine} />

              <Text style={styles.dividerText}>ACESSO RESTRITO</Text>

              <View style={styles.dividerLine} />

            </View>



            {/* 3. Acesso Direto Administrador */}

            <TouchableOpacity

              style={styles.btnAdmin}

              onPress={handleEntrarComoAdmin}

              activeOpacity={0.85}

            >

              <View style={styles.adminIconBox}>

                <Ionicons name="shield-checkmark" size={15} color="#B45309" />

              </View>



              <View style={{ flex: 1 }}>

                <Text style={styles.btnAdminTitle}>Acessar como Administrador</Text>

                <Text style={styles.btnAdminSub}>Painel geral, homologações e rotas</Text>

              </View>

              <Ionicons name="chevron-forward" size={16} color="#B45309" />

            </TouchableOpacity>

          </View>

        </View>

      </ScrollView>

    </View>

  );

}



const styles = StyleSheet.create({
  linkSobre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  linkSobreText: {
    color: '#15803D',
    fontWeight: '600',
    fontSize: 13,
  },

  container: {

    flex: 1,

    backgroundColor: '#064E3B',

  },

  gradientBackground: {

    flex: 1,

    justifyContent: 'center',

    alignItems: 'center',

  },

  decorativeSphere1: {

    position: 'absolute',

    top: -40,

    right: -50,

    width: 220,

    height: 220,

    borderRadius: 110,

    backgroundColor: 'rgba(255, 255, 255, 0.08)',

  },

  decorativeSphere2: {

    position: 'absolute',

    top: '25%',

    left: -60,

    width: 180,

    height: 180,

    borderRadius: 90,

    backgroundColor: 'rgba(255, 255, 255, 0.05)',

  },

  decorativeSphere3: {

    position: 'absolute',

    top: '15%',

    right: 20,

    width: 90,

    height: 90,

    borderRadius: 45,

    backgroundColor: 'rgba(255, 255, 255, 0.06)',

  },

  heroCenterWrapper: {

    paddingHorizontal: 28,

    alignItems: 'center',

    justifyContent: 'center',

    width: '100%',

    marginTop: -68,

  },

  logoBadge: {

    width: 92,

    height: 92,

    borderRadius: 46,

    backgroundColor: '#FFFFFF',

    alignItems: 'center',

    justifyContent: 'center',

    padding: 11,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 6 },

    shadowOpacity: 0.16,

    shadowRadius: 12,

    elevation: 8,

    marginBottom: 14,

    overflow: 'hidden',

  },

  logoImage: {

    width: '100%',

    height: '100%',

  },

  brandTitle: {

    fontSize: 34,

    fontWeight: '900',

    color: '#FFFFFF',

    letterSpacing: 0.5,

  },

  heroTagline: {

    fontSize: 18,

    fontWeight: '700',

    color: '#F0FDF4',

    textAlign: 'center',

    marginTop: 8,

    lineHeight: 24,

    maxWidth: 320,

  },

  heroDescription: {

    fontSize: 12,

    color: 'rgba(240, 253, 244, 0.85)',

    textAlign: 'center',

    marginTop: 6,

    lineHeight: 17,

    maxWidth: 290,

  },

  fixedIndicatorContainer: {

    position: 'absolute',

    bottom: Platform.OS === 'ios' ? 34 : 24,

    left: 0,

    right: 0,

    alignItems: 'center',

    zIndex: 10,

  },

  subtleIndicator: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 6,

    backgroundColor: 'rgba(0, 0, 0, 0.22)',

    paddingVertical: 7,

    paddingHorizontal: 16,

    borderRadius: 20,

    borderWidth: 1,

    borderColor: 'rgba(255, 255, 255, 0.3)',

    shadowColor: '#000',

    shadowOffset: { width: 0, height: 2 },

    shadowOpacity: 0.15,

    shadowRadius: 4,

    elevation: 3,

  },

  subtleText: {

    color: '#FFFFFF',

    fontSize: 12,

    fontWeight: '600',

    letterSpacing: 0.2,

    opacity: 0.95,

  },

  scrollContent: {

    flexGrow: 1,

  },

  bottomSheet: {

    height: CARD_HEIGHT,

    backgroundColor: '#FFFFFF',

    borderTopLeftRadius: 32,

    borderTopRightRadius: 32,

    paddingHorizontal: 22,

    paddingTop: 10,

    paddingBottom: Platform.OS === 'ios' ? 24 : 16,

    shadowColor: '#000',

    shadowOffset: { width: 0, height: -10 },

    shadowOpacity: 0.12,

    shadowRadius: 18,

    elevation: 14,

    justifyContent: 'space-between',

  },

  handleContainer: {

    alignItems: 'center',

    paddingVertical: 4,

  },

  handleBar: {

    width: 38,

    height: 4,

    borderRadius: 2,

    backgroundColor: '#E2E8F0',

  },

  ctaTitle: {

    fontSize: 17,

    fontWeight: '800',

    color: '#0F172A',

    textAlign: 'center',

  },

  ctaSubtitle: {

    fontSize: 11.5,

    color: '#64748B',

    textAlign: 'center',

    marginTop: 1,

    marginBottom: 8,

  },

  buttonsContainer: {

    gap: 8,

  },

  btnLoginContainer: {

    borderRadius: 14,

    overflow: 'hidden',

  },

  gradientBtn: {

    height: 46,

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 8,

  },

  btnLoginText: {

    color: '#FFFFFF',

    fontSize: 14,

    fontWeight: '700',

  },

  btnRegister: {

    height: 46,

    borderRadius: 14,

    backgroundColor: '#F0FDF4',

    borderWidth: 1.5,

    borderColor: '#BBF7D0',

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: 8,

  },

  btnRegisterText: {

    color: '#15803D',

    fontSize: 14,

    fontWeight: '700',

  },

  dividerRow: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 10,

    marginVertical: 2,

  },

  dividerLine: {

    flex: 1,

    height: 1,

    backgroundColor: '#E2E8F0',

  },

  dividerText: {

    fontSize: 9,

    fontWeight: '700',

    color: '#94A3B8',

    letterSpacing: 0.8,

  },

  btnAdmin: {

    flexDirection: 'row',

    alignItems: 'center',

    backgroundColor: '#FFFBEB',

    borderWidth: 1.5,

    borderColor: '#FDE68A',

    borderRadius: 14,

    paddingHorizontal: 14,

    paddingVertical: 8,

    gap: 10,

  },

  adminIconBox: {

    width: 28,

    height: 28,

    borderRadius: 14,

    backgroundColor: '#FEF3C7',

    alignItems: 'center',

    justifyContent: 'center',

  },

  btnAdminTitle: {

    fontSize: 12,

    fontWeight: '700',

    color: '#92400E',

  },

  btnAdminSub: {

    fontSize: 10,

    color: '#B45309',

  },

});