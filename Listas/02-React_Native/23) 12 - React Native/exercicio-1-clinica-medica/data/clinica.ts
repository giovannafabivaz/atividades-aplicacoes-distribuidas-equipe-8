export type Especialidade = { id: string; nome: string; emoji: string; descricao: string };
export type Profissional = {
  id: string;
  nome: string;
  especialidadeId: string;
  crm: string;
  horarios: string[];
};

export const especialidades: Especialidade[] = [
  { id: '1', nome: 'Cardiologia', emoji: '❤️', descricao: 'Coração e sistema circulatório' },
  { id: '2', nome: 'Dermatologia', emoji: '🧴', descricao: 'Pele, cabelos e unhas' },
  { id: '3', nome: 'Pediatria', emoji: '🧸', descricao: 'Saúde de crianças e adolescentes' },
  { id: '4', nome: 'Ortopedia', emoji: '🦴', descricao: 'Ossos, músculos e articulações' },
  { id: '5', nome: 'Oftalmologia', emoji: '👁️', descricao: 'Saúde dos olhos e da visão' },
  { id: '6', nome: 'Clínica Geral', emoji: '🩺', descricao: 'Atendimento geral e check-up' },
];

export const profissionais: Profissional[] = [
  { id: '1', nome: 'Dr. Carlos Mendes', especialidadeId: '1', crm: 'CRM-MG 11.234', horarios: ['Seg 08:00', 'Seg 09:00', 'Qua 14:00', 'Qua 15:00'] },
  { id: '2', nome: 'Dra. Helena Rocha', especialidadeId: '1', crm: 'CRM-MG 22.871', horarios: ['Ter 08:30', 'Ter 10:00', 'Qui 13:30', 'Qui 15:00'] },
  { id: '3', nome: 'Dra. Marina Duarte', especialidadeId: '2', crm: 'CRM-MG 18.540', horarios: ['Seg 10:00', 'Qua 10:00', 'Sex 09:00', 'Sex 11:00'] },
  { id: '4', nome: 'Dr. Paulo Vieira', especialidadeId: '2', crm: 'CRM-MG 30.102', horarios: ['Ter 14:00', 'Ter 15:00', 'Qui 16:00'] },
  { id: '5', nome: 'Dra. Ana Beatriz Lima', especialidadeId: '3', crm: 'CRM-MG 25.660', horarios: ['Seg 08:00', 'Seg 08:40', 'Qua 09:00', 'Qua 09:40'] },
  { id: '6', nome: 'Dr. Rafael Souza', especialidadeId: '3', crm: 'CRM-MG 27.019', horarios: ['Ter 13:00', 'Qui 13:00', 'Qui 13:40'] },
  { id: '7', nome: 'Dr. Eduardo Campos', especialidadeId: '4', crm: 'CRM-MG 14.388', horarios: ['Seg 15:00', 'Qua 16:00', 'Sex 14:00'] },
  { id: '8', nome: 'Dra. Juliana Prado', especialidadeId: '4', crm: 'CRM-MG 33.457', horarios: ['Ter 09:00', 'Qui 09:00', 'Qui 10:00'] },
  { id: '9', nome: 'Dra. Camila Torres', especialidadeId: '5', crm: 'CRM-MG 21.904', horarios: ['Seg 13:00', 'Seg 14:00', 'Sex 08:00'] },
  { id: '10', nome: 'Dr. Fernando Alves', especialidadeId: '5', crm: 'CRM-MG 16.725', horarios: ['Qua 08:00', 'Qua 09:00', 'Sex 10:00'] },
  { id: '11', nome: 'Dr. Ricardo Nunes', especialidadeId: '6', crm: 'CRM-MG 12.098', horarios: ['Seg 08:00', 'Ter 08:00', 'Qua 08:00', 'Qui 08:00'] },
  { id: '12', nome: 'Dra. Patrícia Gomes', especialidadeId: '6', crm: 'CRM-MG 29.311', horarios: ['Seg 16:00', 'Ter 16:00', 'Qui 16:00', 'Sex 16:00'] },
];
