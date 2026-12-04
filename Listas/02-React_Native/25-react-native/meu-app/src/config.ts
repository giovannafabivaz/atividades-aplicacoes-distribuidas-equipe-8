import { Category } from './DataContext';
import { Ionicons } from '@expo/vector-icons';
export const config: Record<Category, { label: string; singular: string; description: string; icon: keyof typeof Ionicons.glyphMap; color: string; fields: { key: string; label: string; placeholder: string }[] }> = {
  agricultura: {
    label: 'Agricultura', singular: 'Produto', description: 'Produtos da agricultura familiar', icon: 'leaf-outline', color: '#287A4B',
    fields: [
      { key: 'Produto', label: 'Nome do produto', placeholder: 'Ex.: Queijo artesanal' },
      { key: 'Categoria', label: 'Categoria', placeholder: 'Ex.: Laticínios' },
      { key: 'Preço', label: 'Preço (R$)', placeholder: 'Ex.: 15,00' },
      { key: 'Unidade', label: 'Unidade de venda', placeholder: 'Ex.: kg, unidade, litro' },
      { key: 'Quantidade', label: 'Quantidade disponível', placeholder: 'Ex.: 20' },
      { key: 'Produtor', label: 'Nome do produtor', placeholder: 'Ex.: Sítio da Serra' },
    ],
  },
  mei: {
    label: 'MEIs', singular: 'Empreendedor', description: 'Cadastro de microempreendedores individuais', icon: 'briefcase-outline', color: '#315DAB',
    fields: [
      { key: 'Nome', label: 'Nome do empreendedor', placeholder: 'Nome completo' },
      { key: 'Nome fantasia', label: 'Nome fantasia', placeholder: 'Nome do negócio' },
      { key: 'Atividade', label: 'Área de atuação', placeholder: 'Ex.: Alimentação' },
      { key: 'CNPJ', label: 'CNPJ', placeholder: '00.000.000/0001-00' },
      { key: 'Telefone', label: 'Telefone', placeholder: '(31) 99999-9999' },
      { key: 'Endereço', label: 'Endereço', placeholder: 'Rua, número e bairro' },
    ],
  },
  doacoes: {
    label: 'Doações', singular: 'Doação', description: 'Controle de doações recebidas e destinadas', icon: 'heart-outline', color: '#B45375',
    fields: [
      { key: 'Doação', label: 'Nome da doação', placeholder: 'Ex.: Alimentos não perecíveis' },
      { key: 'Categoria', label: 'Categoria', placeholder: 'Ex.: Alimentos, roupas, móveis' },
      { key: 'Quantidade', label: 'Quantidade', placeholder: 'Ex.: 10' },
      { key: 'Unidade', label: 'Unidade', placeholder: 'Ex.: kg, peças, unidades' },
      { key: 'Doador', label: 'Nome do doador', placeholder: 'Pessoa ou organização' },
      { key: 'Destinatário', label: 'Destinatário', placeholder: 'Pessoa ou instituição' },
    ],
  },
};
