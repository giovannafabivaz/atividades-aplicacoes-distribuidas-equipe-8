import React, { createContext, useContext, useMemo, useState } from 'react';

export type Category = 'agricultura' | 'entregas' | 'trocas';
export type Item = { id: string; title: string; subtitle: string; fields: Record<string, string> };
type ContextType = {
  records: Record<Category, Item[]>;
  add: (category: Category, item: Omit<Item, 'id'>) => void;
  update: (category: Category, id: string, item: Omit<Item, 'id'>) => void;
  remove: (category: Category, id: string) => void;
};
const initial: Record<Category, Item[]> = {
  agricultura: [
    { id: 'ag-1', title: 'Tomate orgânico', subtitle: 'Hortaliças • R$ 8,00/kg', fields: { Produto: 'Tomate orgânico', Categoria: 'Hortaliças', Preço: '8,00', Unidade: 'kg', Quantidade: '30', Produtor: 'Sítio Boa Vista' } },
    { id: 'ag-2', title: 'Queijo artesanal', subtitle: 'Laticínios • R$ 32,00/unidade', fields: { Produto: 'Queijo artesanal', Categoria: 'Laticínios', Preço: '32,00', Unidade: 'unidade', Quantidade: '15', Produtor: 'Fazenda Serra' } },
  ],
  entregas: [
    { id: 'en-1', title: 'Pedido #1024', subtitle: 'Em separação • Maria Oliveira', fields: { Pedido: '#1024', Cliente: 'Maria Oliveira', Produto: 'Cafeteira elétrica', Quantidade: '1', Endereço: 'Rua das Flores, 120', Status: 'Em separação' } },
  ],
  trocas: [
    { id: 'tr-1', title: 'Bicicleta usada', subtitle: 'Esportes • Bom estado', fields: { Produto: 'Bicicleta usada', Categoria: 'Esportes', Estado: 'Bom estado', Descrição: 'Bicicleta revisada, com marcas de uso', Proprietário: 'João', 'Interesse em troca': 'Skate ou videogame' } },
  ],
};
const DataContext = createContext<ContextType | null>(null);
export function DataProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState(initial);
  const value = useMemo<ContextType>(() => ({
    records,
    add: (category, item) => {
      const id = `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setRecords(prev => ({ ...prev, [category]: [...prev[category], { ...item, id }] }));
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
