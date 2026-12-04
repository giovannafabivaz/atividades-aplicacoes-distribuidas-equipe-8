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
  nomeApp: 'Bazar de Antiguidades',
  emoji: '🏺',
  cor: '#8D6E63',
  itemSingular: 'antiguidade',
  itemPlural: 'antiguidades',
  feminino: true,
  campoTitulo: 'nome',
  camposCard: ['categoria', 'epoca', 'conservacao', 'preco'],
  campoResumo: 'categoria',
  campos: [
    { chave: 'nome', rotulo: 'Nome da peça', dica: 'Ex.: Relógio de parede', obrigatorio: true },
    { chave: 'categoria', rotulo: 'Categoria', tipo: 'opcoes', opcoes: ['Móveis', 'Relógios', 'Louças', 'Moedas', 'Decoração', 'Outros'], obrigatorio: true },
    { chave: 'epoca', rotulo: 'Época / ano', dica: 'Ex.: Década de 1950' },
    { chave: 'conservacao', rotulo: 'Estado de conservação', tipo: 'opcoes', opcoes: ['Excelente', 'Boa', 'Regular', 'Restaurar'] },
    { chave: 'preco', rotulo: 'Preço (R$)', dica: 'Ex.: 350', tipo: 'numero', obrigatorio: true, prefixo: 'R$ ' },
    { chave: 'descricao', rotulo: 'Descrição', dica: 'Material, medidas, histórico da peça...', tipo: 'longo' },
  ] as Campo[],
  inicial: [
    { id: '1', nome: 'Relógio de parede Pêndulo', categoria: 'Relógios', epoca: 'Década de 1940', conservacao: 'Boa', preco: '850', descricao: 'Caixa de madeira maciça, funcionando.' },
    { id: '2', nome: 'Aparador de Jacarandá', categoria: 'Móveis', epoca: 'Década de 1960', conservacao: 'Regular', preco: '1900', descricao: 'Três gavetas e puxadores originais.' },
    { id: '3', nome: 'Jogo de chá em porcelana', categoria: 'Louças', epoca: '1930', conservacao: 'Excelente', preco: '620', descricao: '6 xícaras, 6 pires e bule.' },
    { id: '4', nome: 'Moeda de 1 Cruzeiro', categoria: 'Moedas', epoca: '1945', conservacao: 'Boa', preco: '45', descricao: '' },
  ] as Item[],
};
