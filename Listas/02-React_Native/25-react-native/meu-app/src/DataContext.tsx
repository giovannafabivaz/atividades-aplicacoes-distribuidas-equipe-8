import React, { createContext, useContext, useMemo, useState } from 'react';

export type Category = 'agricultura' | 'mei' | 'doacoes';
export type RecordItem = { id: string; title: string; subtitle: string; fields: Record<string, string> };
type Store = {
  records: Record<Category, RecordItem[]>;
  add: (category: Category, item: Omit<RecordItem, 'id'>) => string;
  update: (category: Category, id: string, item: Omit<RecordItem, 'id'>) => void;
  remove: (category: Category, id: string) => void;
};
const initial: Record<Category, RecordItem[]> = {
  agricultura: [
    { id: 'ag-1', title: 'Tomate italiano', subtitle: 'Hortaliças • R$ 8,00/kg', fields: { Produto: 'Tomate italiano', Categoria: 'Hortaliças', 'Preço': '8,00', Unidade: 'kg', Quantidade: '30', Produtor: 'Sítio Boa Vista' } },
    { id: 'ag-2', title: 'Mel artesanal', subtitle: 'Produção local • R$ 25,00/un', fields: { Produto: 'Mel artesanal', Categoria: 'Produção local', 'Preço': '25,00', Unidade: 'unidade', Quantidade: '12', Produtor: 'Apiário Serra' } },
  ],
  mei: [
    { id: 'mei-1', title: 'Ana Souza', subtitle: 'Ateliê de Costura • Serviços', fields: { Nome: 'Ana Souza', 'Nome fantasia': 'Ateliê de Costura', Atividade: 'Costura', CNPJ: '00.000.000/0001-00', Telefone: '(31) 99999-0000', Endereço: 'Centro' } },
  ],
  doacoes: [
    { id: 'do-1', title: 'Cestas básicas', subtitle: 'Alimentos • 10 unidades', fields: { Doação: 'Cestas básicas', Categoria: 'Alimentos', Quantidade: '10', Unidade: 'unidades', Doador: 'Mercado Esperança', Destinatário: 'Instituição Vida' } },
    { id: 'do-2', title: 'Roupas de inverno', subtitle: 'Vestuário • 25 peças', fields: { Doação: 'Roupas de inverno', Categoria: 'Vestuário', Quantidade: '25', Unidade: 'peças', Doador: 'Comunidade local', Destinatário: 'A definir' } },
  ],
};
const DataContext = createContext<Store | null>(null);
export function DataProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState(initial);
  const value = useMemo<Store>(() => ({
    records,
    add: (category, item) => {
      const id = `${category}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
      setRecords(prev => ({ ...prev, [category]: [...prev[category], { ...item, id }] }));
      return id;
    },
    update: (category, id, item) => setRecords(prev => ({ ...prev, [category]: prev[category].map(r => r.id === id ? { ...item, id } : r) })),
    remove: (category, id) => setRecords(prev => ({ ...prev, [category]: prev[category].filter(r => r.id !== id) })),
  }), [records]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
export function useData() {
  const value = useContext(DataContext);
  if (!value) throw new Error('useData deve ser usado dentro de DataProvider');
  return value;
}
