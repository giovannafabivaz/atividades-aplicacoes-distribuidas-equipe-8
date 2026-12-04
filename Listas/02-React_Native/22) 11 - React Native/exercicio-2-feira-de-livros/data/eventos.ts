export type Evento = {
  id: string;
  titulo: string;
  local: string;
  dia: string;
  horario: string;
  valor: string;
  descricao: string;
};

export const eventos: Evento[] = [
  { id: '1', titulo: 'Abertura da Feira', local: 'Palco Principal', dia: '10/10/2026', horario: '09:00', valor: 'Gratuito', descricao: 'Cerimônia de abertura com apresentação musical e corte da fita inaugural.' },
  { id: '2', titulo: 'Bate-papo com Autores Locais', local: 'Sala Machado de Assis', dia: '10/10/2026', horario: '14:00', valor: 'R$ 15,00', descricao: 'Autores da região falam sobre o processo de criação e publicação independente.' },
  { id: '3', titulo: 'Oficina de Escrita Criativa', local: 'Sala Clarice Lispector', dia: '11/10/2026', horario: '10:00', valor: 'R$ 40,00', descricao: 'Oficina prática de 3 horas com técnicas de narrativa e construção de personagens.' },
  { id: '4', titulo: 'Contação de Histórias Infantil', local: 'Espaço Kids', dia: '11/10/2026', horario: '15:30', valor: 'Gratuito', descricao: 'Histórias, fantoches e brincadeiras para crianças de 3 a 10 anos.' },
  { id: '5', titulo: 'Lançamento de Livros', local: 'Auditório Cecília Meireles', dia: '12/10/2026', horario: '18:00', valor: 'R$ 10,00', descricao: 'Noite de autógrafos com lançamentos de novos títulos de editoras convidadas.' },
  { id: '6', titulo: 'Feira de Troca de Livros', local: 'Pátio Central', dia: '12/10/2026', horario: '08:00', valor: 'Gratuito', descricao: 'Traga um livro usado e leve outro. Incentivo à leitura e ao reaproveitamento.' },
];
