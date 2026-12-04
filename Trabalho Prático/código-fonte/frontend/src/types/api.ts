/**
 * Tipagens TypeScript Estritas alinhadas com o DER do Backend Node.js/PostgreSQL
 * Projeto EcoLog - Nova Lima (MG)
 */

export type TipoPerfil = 'CIDADAO' | 'GESTOR' | 'ADMINISTRADOR';

export type TipoAgendamento = 'ENTREGA' | 'RECOLHIMENTO';

export type StatusAgendamento = 'PENDENTE' | 'APROVADO' | 'CONCLUIDO' | 'CANCELADO';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  tipo_perfil: TipoPerfil;
  telefone?: string;
  bairro?: string;
  cidade?: string;
  created_at?: string;
}

export interface CategoriaResiduo {
  id: string;
  nome: string;
  icone: string;
  descricao: string;
  cor?: string;
}

export interface PontoColeta {
  id: string;
  nome: string;
  endereco: string;
  bairro?: string;
  latitude: number;
  longitude: number;
  horario_funcionamento: string;
  telefone?: string;
  responsavel?: string;
  distancia_km?: number;
  categorias_aceitas: string[];
}

export interface Agendamento {
  id: string;
  usuario_id: string;
  ponto_id: string;
  ponto?: PontoColeta;
  categoria_id: string;
  categoria_nome?: string;
  data_hora: string;
  tipo: TipoAgendamento;
  status: StatusAgendamento;
  observacoes?: string;
  quantidade_estimada?: string;
  created_at: string;
}

export interface ImpactoEcologico {
  co2_evitado_kg: number;
  agua_preservada_l: number;
  energia_salva_kwh: number;
  nivel: string;
  pontos: number;
  proximo_nivel_pontos?: number;
  total_descartes?: number;
}

export interface HistoricoDescarte {
  id: string;
  data: string;
  categoria: string;
  peso_kg: number;
  co2_evitado_kg: number;
  pontos_ganhos: number;
  ponto_nome: string;
  status: 'VALIDADO' | 'PENDENTE';
}

// DTOs de Requisição
export interface RegisterPayload {
  nome: string;
  email: string;
  senha: string;
  tipo_perfil?: TipoPerfil;
  telefone?: string;
}

export interface LoginPayload {
  email: string;
  senha: string;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface CriarAgendamentoPayload {
  ponto_id: string;
  categoria_id: string;
  data_hora: string;
  tipo: TipoAgendamento;
  observacoes?: string;
  quantidade_estimada?: string;
}
