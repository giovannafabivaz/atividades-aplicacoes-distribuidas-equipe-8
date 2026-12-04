import { Ionicons } from '@expo/vector-icons';
import { Category } from './DataContext';

export const config: Record<Category, {
  title: string; singular: string; description: string; icon: keyof typeof Ionicons.glyphMap; color: string;
  fields: { key: string; label: string; placeholder: string }[];
}> = {
  agricultura: {
    title: 'Produtos agrícolas', singular: 'Produto', description: 'Comercialização de produtos da agricultura familiar', icon: 'leaf-outline', color: '#287A4B',
    fields: [
      { key: 'Produto', label: 'Nome do produto', placeholder: 'Ex.: Queijo artesanal' },
      { key: 'Categoria', label: 'Categoria', placeholder: 'Ex.: Laticínios' },
      { key: 'Preço', label: 'Preço (R$)', placeholder: 'Ex.: 15,00' },
      { key: 'Unidade', label: 'Unidade de venda', placeholder: 'Ex.: kg, unidade, litro' },
      { key: 'Quantidade', label: 'Quantidade disponível', placeholder: 'Ex.: 20' },
      { key: 'Produtor', label: 'Nome do produtor', placeholder: 'Ex.: Sítio da Serra' },
    ],
  },
  entregas: {
    title: 'Entregas e-commerce', singular: 'Entrega', description: 'Acompanhamento da entrega de produtos de um e-commerce', icon: 'cube-outline', color: '#2864A8',
    fields: [
      { key: 'Pedido', label: 'Número do pedido', placeholder: 'Ex.: #1025' },
      { key: 'Cliente', label: 'Nome do cliente', placeholder: 'Nome completo' },
      { key: 'Produto', label: 'Produto', placeholder: 'Produto do pedido' },
      { key: 'Quantidade', label: 'Quantidade', placeholder: 'Ex.: 1' },
      { key: 'Endereço', label: 'Endereço de entrega', placeholder: 'Rua, número e bairro' },
      { key: 'Status', label: 'Status da entrega', placeholder: 'Ex.: Em trânsito, Entregue' },
    ],
  },
  trocas: {
    title: 'Troca de usados', singular: 'Anúncio', description: 'Cadastro de produtos usados disponíveis para troca', icon: 'repeat-outline', color: '#A45A25',
    fields: [
      { key: 'Produto', label: 'Nome do produto', placeholder: 'Ex.: Bicicleta' },
      { key: 'Categoria', label: 'Categoria', placeholder: 'Ex.: Esportes' },
      { key: 'Estado', label: 'Estado de conservação', placeholder: 'Ex.: Bom estado' },
      { key: 'Descrição', label: 'Descrição', placeholder: 'Descreva o produto' },
      { key: 'Proprietário', label: 'Proprietário', placeholder: 'Nome do proprietário' },
      { key: 'Interesse em troca', label: 'O que deseja receber?', placeholder: 'Produto de interesse' },
    ],
  },
};
