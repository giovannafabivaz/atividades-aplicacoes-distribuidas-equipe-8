import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Detecta automaticamente o endereço da API.
// No GitHub Codespaces, utiliza a porta 3000 do mesmo Codespace.
// No desenvolvimento local, utiliza localhost.
const getBaseUrl = (): string => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const hostname = window.location.hostname;

    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:3000/api';
    }

    if (hostname.endsWith('.app.github.dev')) {
      const backendHost = hostname.replace(
        /-\d+\.app\.github\.dev$/,
        '-3000.app.github.dev'
      );
      return 'https://' + backendHost + '/api';
    }

    // Produção (Vercel)
    return 'https://ecolog-backend-mauk.onrender.com/api';
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000/api';
  }

  return 'https://ecolog-backend-mauk.onrender.com/api';
};

// Cliente principal da API
export const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Adiciona automaticamente o token de autenticação
api.interceptors.request.use(
  async (config) => {
    try {
      // 1. Tenta recuperar pelas chaves individuais conhecidas
      let token =
        (await AsyncStorage.getItem('@ecolog_token')) ||
        (await AsyncStorage.getItem('@EcoLog:token'));

      // 2. Se não encontrar solto, recupera de dentro do objeto do usuário
      if (!token) {
        const usuarioArmazenado = await AsyncStorage.getItem('@ecolog_usuario');
        if (usuarioArmazenado) {
          const parsed = JSON.parse(usuarioArmazenado);
          token = parsed?.token;
        }
      }

      // 3. Injeta no cabeçalho Authorization
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('Erro ao carregar token no interceptor da API:', err);
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// S3: em 401 numa chamada autenticada, a sessão salva não vale mais no servidor.
// Limpa o armazenamento e avisa o AuthContext, que leva o usuário ao login.
let aoExpirarSessao: (() => void) | null = null;

export function registrarAoExpirarSessao(funcao: (() => void) | null) {
  aoExpirarSessao = funcao;
}

api.interceptors.response.use(
  (resposta) => resposta,
  async (erro) => {
    const status = erro?.response?.status;
    const enviouToken = Boolean(erro?.config?.headers?.Authorization);
    const ehLogin = String(erro?.config?.url || '').includes('/auth/login');
    if (status === 401 && enviouToken && !ehLogin) {
      try {
        await AsyncStorage.multiRemove(['@ecolog_usuario', '@ecolog_token']);
      } catch {
        // Sem armazenamento disponível: o estado em memória ainda será limpo abaixo.
      }
      aoExpirarSessao?.();
    }
    return Promise.reject(erro);
  }
);

// Autenticação
export const authAPI = {
  login: async (credentials: {
    email: string;
    senha: string;
  }) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  registro: async (dados: {
    nome: string;
    email: string;
    senha: string;
    tipo?: 'CIDADAO' | 'GESTOR';
    tipo_perfil?: 'CIDADAO' | 'GESTOR';
    documento?: string;
  }) => {
  const payload = {
    ...dados,
    tipo: dados.tipo || dados.tipo_perfil || 'CIDADAO',
    tipo_perfil: dados.tipo_perfil || dados.tipo || 'CIDADAO'
  };
  const response = await api.post('/usuarios', payload);
  return response.data;
  },
};

// Usuários
export const usuariosAPI = {
  getPerfil: async () => {
    const response = await api.get('/usuarios/me');
    return response.data;
  },

  // Atualiza nome e/ou telefone do próprio usuário (PATCH /api/usuarios/me).
  atualizarPerfil: async (dados: { nome?: string; telefone?: string }) => {
    const response = await api.patch('/usuarios/me', dados);
    return response.data;
  },
};

// Pontos de coleta
export const pontosAPI = {
  listar: async (filtros?: {
    busca?: string;
    categoria?: string;
  }) => {
    const response = await api.get('/pontos', {
      params: filtros,
    });
    return response.data;
  },

  listarPontos: async (filtros?: {
    busca?: string;
    categoria?: string;
  }) => {
    return pontosAPI.listar(filtros);
  },

  obterPontoPorId: async (id: number | string) => {
    const response = await api.get(`/pontos/${encodeURIComponent(id)}/mapa`);
    return response.data;
  },
};

// Agendamentos
export const agendamentosAPI = {
  listarMeus: async () => {
    const response = await api.get('/agendamentos');
    return response.data;
  },

  criar: async (dados: any) => {
    const response = await api.post('/agendamentos', dados);
    return response.data;
  },

  atualizar: async (
    id: number | string,
    dados: any
  ) => {
    const response = await api.put(
      '/agendamentos/' + id,
      dados
    );
    return response.data;
  },

  atualizarStatus: async (
    id: number | string,
    dados: { status: 'PENDENTE' | 'APROVADO' | 'CONCLUIDO'; peso_kg?: number; reverter?: boolean }
  ) => {
    const response = await api.patch('/agendamentos/' + id + '/status', dados);
    return response.data;
  },

  cancelar: async (id: number | string) => {
    const response = await api.patch('/agendamentos/' + id + '/status', {
      status: 'CANCELADO',
    });
    return response.data;
  },

  excluir: async (id: number | string) => {
    const response = await api.delete(
      '/agendamentos/' + id
    );
    return response.data;
  },
};

// Impacto ambiental
export const impactoAPI = {
  obterMeu: async () => {
    const response = await api.get('/usuarios/me/impacto');
    return response.data;
  },

  obterHistorico: async () => {
    const response = await api.get('/usuarios/me/impacto/historico');
    return response.data;
  },

  obterImpactoUsuario: async () => {
    const response = await api.get('/usuarios/me/impacto');
    return response.data;
  },

  obterEstatisticasGerais: async () => {
    const response = await api.get('/dashboard/geral');
    return response.data;
  },
};

// Conteúdos educativos
export const conteudosAPI = {
  listarConteudos: async () => {
    const response = await api.get('/conteudos');
    return response.data;
  },

  obterConteudoPorId: async (
    id: number | string
  ) => {
    const response = await api.get(
      '/conteudos/' + id
    );
    return response.data;
  },
};

// Denúncias/feedback sobre pontos de coleta
export const feedbackAPI = {
  enviarFeedback: async (dados: {
    ponto_id: number;
    motivo: string;
  }) => {
    const response = await api.post(
      '/denuncias',
      dados
    );
    return response.data;
  },
};

export default api;
