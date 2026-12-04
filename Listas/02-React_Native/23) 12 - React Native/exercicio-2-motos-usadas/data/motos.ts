export type Moto = {
  id: string;
  modelo: string;
  ano: number;
  km: string;
  cor: string;
  cilindradas: string;
  preco: string;
  emoji: string;
  vendedorIds: string[];
};

export type Vendedor = { id: string; nome: string; telefone: string; loja: string };

export const vendedores: Vendedor[] = [
  { id: '1', nome: 'Roberto Silva', telefone: '(31) 99111-2233', loja: 'Unidade Centro' },
  { id: '2', nome: 'Márcia Oliveira', telefone: '(31) 99222-3344', loja: 'Unidade Centro' },
  { id: '3', nome: 'Diego Ferreira', telefone: '(31) 99333-4455', loja: 'Unidade Norte' },
  { id: '4', nome: 'Luciana Castro', telefone: '(31) 99444-5566', loja: 'Unidade Norte' },
];

export const motos: Moto[] = [
  { id: '1', modelo: 'Honda CG 160 Titan', ano: 2020, km: '28.000 km', cor: 'Vermelha', cilindradas: '160cc', preco: 'R$ 12.900', emoji: '🏍️', vendedorIds: ['1', '2'] },
  { id: '2', modelo: 'Yamaha Fazer 250', ano: 2019, km: '35.500 km', cor: 'Azul', cilindradas: '250cc', preco: 'R$ 15.800', emoji: '🏍️', vendedorIds: ['2', '3'] },
  { id: '3', modelo: 'Honda Biz 125', ano: 2021, km: '15.200 km', cor: 'Preta', cilindradas: '125cc', preco: 'R$ 10.500', emoji: '🛵', vendedorIds: ['1', '4'] },
  { id: '4', modelo: 'Kawasaki Ninja 400', ano: 2018, km: '22.700 km', cor: 'Verde', cilindradas: '400cc', preco: 'R$ 27.900', emoji: '🏍️', vendedorIds: ['3'] },
  { id: '5', modelo: 'Honda XRE 300', ano: 2022, km: '9.800 km', cor: 'Branca', cilindradas: '300cc', preco: 'R$ 21.900', emoji: '🏍️', vendedorIds: ['1', '3', '4'] },
  { id: '6', modelo: 'Yamaha Factor 150', ano: 2021, km: '19.300 km', cor: 'Cinza', cilindradas: '150cc', preco: 'R$ 11.700', emoji: '🏍️', vendedorIds: ['2', '4'] },
];
