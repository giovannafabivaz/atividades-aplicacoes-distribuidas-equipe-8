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
  nomeApp: 'Reciclagem de Embalagens',
  emoji: '♻️',
  cor: '#2E7D32',
  itemSingular: 'embalagem',
  itemPlural: 'embalagens',
  feminino: true,
  campoTitulo: 'embalagem',
  camposCard: ['material', 'quantidade', 'peso', 'pontoColeta', 'responsavel'],
  campoResumo: 'material',
  campos: [
    { chave: 'embalagem', rotulo: 'Descrição da embalagem', dica: 'Ex.: Garrafa PET 2L', obrigatorio: true },
    { chave: 'material', rotulo: 'Material', tipo: 'opcoes', opcoes: ['Plástico', 'Vidro', 'Papel/Papelão', 'Metal', 'Outros'], obrigatorio: true },
    { chave: 'quantidade', rotulo: 'Quantidade (unidades)', dica: 'Ex.: 25', tipo: 'numero', obrigatorio: true },
    { chave: 'peso', rotulo: 'Peso total (kg)', dica: 'Ex.: 1,5', tipo: 'numero', sufixo: ' kg' },
    { chave: 'pontoColeta', rotulo: 'Ponto de coleta', tipo: 'opcoes', opcoes: ['Ponto Centro', 'Ponto Norte', 'Ponto Sul'] },
    { chave: 'responsavel', rotulo: 'Quem está entregando', dica: 'Nome do responsável', obrigatorio: true },
    { chave: 'observacoes', rotulo: 'Observações', dica: 'Ex.: embalagens lavadas e sem tampa', tipo: 'longo' },
  ] as Campo[],
  inicial: [
    { id: '1', embalagem: 'Garrafa PET 2L', material: 'Plástico', quantidade: '40', peso: '2,4', pontoColeta: 'Ponto Centro', responsavel: 'Carlos Mendes', observacoes: 'Lavadas e sem tampa' },
    { id: '2', embalagem: 'Potes de vidro de conserva', material: 'Vidro', quantidade: '18', peso: '6', pontoColeta: 'Ponto Norte', responsavel: 'Fernanda Alves', observacoes: '' },
    { id: '3', embalagem: 'Caixas de papelão', material: 'Papel/Papelão', quantidade: '12', peso: '5', pontoColeta: 'Ponto Sul', responsavel: 'Rafael Costa', observacoes: 'Desmontadas' },
  ] as Item[],
};
