
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { api, registrarAoExpirarSessao } from '../services/api';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  tipo_perfil: 'CIDADAO' | 'GESTOR' | 'ADMINISTRADOR';
  token?: string;
  status_homologacao?: string;
  data_cadastro?: string;
  telefone?: string | null;
}

interface AuthContextData {
  usuario: Usuario | null;
  token: string | null;
  autenticado: boolean;
  carregando: boolean;
  loading: boolean;
  login: (email: string, senha: string) => Promise<Usuario>;
  logout: () => Promise<void>;
  setUsuario: (user: Usuario | null) => Promise<void>;
}

const AuthContext = createContext<AuthContextData>(
  {} as AuthContextData
);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuario, setUsuarioState] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState<boolean>(true);
  // Referência ao usuário atual para o listener de outras abas (registrado uma única vez).
  const usuarioRef = useRef<Usuario | null>(null);
  usuarioRef.current = usuario;

  useEffect(() => {
    const carregarArmazenamento = async () => {
      try {
        const dadosArmazenados = await AsyncStorage.getItem('@ecolog_usuario');

        if (dadosArmazenados) {
          const usuarioSalvo: Usuario = JSON.parse(dadosArmazenados);
          const tokenSalvo = await AsyncStorage.getItem('@ecolog_token');

          setUsuarioState({
            ...usuarioSalvo,
            token: usuarioSalvo.token || tokenSalvo || undefined,
          });
        }
      } catch (e) {
        console.warn('Erro ao carregar dados do usuário:', e);
      } finally {
        setCarregando(false);
      }
    };

    carregarArmazenamento();
  }, []);

  // S3: quando a API responde 401, a sessão local é descartada e os guardas redirecionam ao login.
  useEffect(() => {
    registrarAoExpirarSessao(() => setUsuarioState(null));
    return () => registrarAoExpirarSessao(null);
  }, []);

  // Sessão entre abas (web): login, logout ou troca de usuário em outra aba chega pelo evento
  // "storage". Outro usuário: recarrega a página para nenhuma tela manter dados do anterior.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const aoMudarArmazenamento = (evento: StorageEvent) => {
      if (evento.key !== null && evento.key !== '@ecolog_usuario' && evento.key !== '@ecolog_token') {
        return;
      }
      let novo: Usuario | null = null;
      try {
        const bruto = window.localStorage.getItem('@ecolog_usuario');
        novo = bruto ? JSON.parse(bruto) : null;
        const tokenNovo = window.localStorage.getItem('@ecolog_token');
        if (novo && !novo.token && tokenNovo) novo = { ...novo, token: tokenNovo };
      } catch {
        novo = null;
      }
      const atual = usuarioRef.current;
      if (novo && atual && (atual.id !== novo.id || atual.token !== novo.token)) {
        window.location.reload();
        return;
      }
      setUsuarioState(novo);
    };
    window.addEventListener('storage', aoMudarArmazenamento);
    return () => window.removeEventListener('storage', aoMudarArmazenamento);
  }, []);

  const setUsuario = async (user: Usuario | null) => {
    try {
      if (user) {
        await AsyncStorage.setItem('@ecolog_usuario', JSON.stringify(user));

        if (user.token) {
          await AsyncStorage.setItem('@ecolog_token', user.token);
        } else {
          await AsyncStorage.removeItem('@ecolog_token');
        }
      } else {
        await AsyncStorage.multiRemove(['@ecolog_usuario', '@ecolog_token']);
      }

      setUsuarioState(user);
    } catch (e) {
      console.error('Erro ao persistir usuário:', e);
    }
  };

  const login = async (email: string, senha: string) => {
    try {
      const resposta = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        senha,
      });

      const usuarioBackend = resposta.data?.usuario || resposta.data?.user;
      const token = resposta.data?.token;

      if (!usuarioBackend) {
        throw new Error('Formato de resposta inesperado do backend');
      }

      const usuarioCompleto: Usuario = {
        ...usuarioBackend,
        token: token || usuarioBackend.token,
      };

      await setUsuario(usuarioCompleto);

return usuarioCompleto;
    } catch (err: any) {
      console.warn('Falha na autenticação via API:', err?.message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.multiRemove(['@ecolog_usuario', '@ecolog_token']);
      setUsuarioState(null);
    } catch (e) {
      console.error('Erro ao realizar logout:', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token: usuario?.token || null,
        autenticado: !!usuario,
        carregando,
        loading: carregando,
        login,
        logout,
        setUsuario,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextData {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }

  return context;
}
