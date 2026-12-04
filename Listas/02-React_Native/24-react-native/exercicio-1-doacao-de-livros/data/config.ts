export type Tipo = "texto" | "numero" | "telefone" | "longo" | "opcoes";

export type Campo = {
  chave: string;
  rotulo: string;
  dica?: string;
  tipo?: Tipo;
  opcoes?: string[];
  obrigatorio?: boolean;
  prefixo?: string; // exibido antes do valor na lista (ex.: "R$ ")
  sufixo?: string; // exibido depois do valor na lista (ex.: " kg")
};

// Cada registro tem um id e os campos definidos em "campos"
export type Item = { id: string } & Record<string, string>;

export const config = {
  nomeApp: 'Doação de Livros',
  emoji: '📚',
  cor: '#5E35B1',
  itemSingular: 'livro',
  itemPlural: 'livros',
  feminino: false,
  campoTitulo: 'titulo',
  camposCard: ['autor', 'genero', 'estado', 'doador', 'telefone'],
  campoResumo: 'estado',
  campos: [
    { chave: 'titulo', rotulo: 'Título', dica: 'Ex.: Dom Casmurro', obrigatorio: true },
    { chave: 'autor', rotulo: 'Autor', dica: 'Ex.: Machado de Assis', obrigatorio: true },
    { chave: 'genero', rotulo: 'Gênero', tipo: 'opcoes', opcoes: ['Romance', 'Infantil', 'Didático', 'Técnico', 'Outros'] },
    { chave: 'estado', rotulo: 'Estado do livro', tipo: 'opcoes', opcoes: ['Novo', 'Bom', 'Regular', 'Desgastado'], obrigatorio: true },
    { chave: 'doador', rotulo: 'Nome do doador', dica: 'Quem está doando', obrigatorio: true },
    { chave: 'telefone', rotulo: 'Telefone para contato', dica: '(31) 99999-9999', tipo: 'telefone' },
    { chave: 'observacoes', rotulo: 'Observações', dica: 'Ex.: possui dedicatória na primeira página', tipo: 'longo' },
  ] as Campo[],
  inicial: [
    { id: '1', titulo: 'Dom Casmurro', autor: 'Machado de Assis', genero: 'Romance', estado: 'Bom', doador: 'Maria Souza', telefone: '(31) 99111-2222', observacoes: '' },
    { id: '2', titulo: 'O Pequeno Príncipe', autor: 'Antoine de Saint-Exupéry', genero: 'Infantil', estado: 'Novo', doador: 'João Pereira', telefone: '(31) 99333-4444', observacoes: 'Edição de capa dura' },
    { id: '3', titulo: 'Algoritmos: Teoria e Prática', autor: 'Thomas Cormen', genero: 'Técnico', estado: 'Regular', doador: 'Ana Lima', telefone: '', observacoes: 'Algumas páginas com anotações' },
  ] as Item[],
};
