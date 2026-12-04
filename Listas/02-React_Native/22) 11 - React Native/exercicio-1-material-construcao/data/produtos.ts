export type Produto = {
  id: string;
  nome: string;
  categoria: string;
  preco: string;
  marca: string;
  unidade: string;
  estoque: number;
  descricao: string;
};

export const produtos: Produto[] = [
  { id: '1', nome: 'Cimento CP II 50kg', categoria: 'Cimentos e Argamassas', preco: 'R$ 36,90', marca: 'Votoran', unidade: 'Saco 50kg', estoque: 240, descricao: 'Cimento Portland composto, ideal para fundações, lajes, pisos e reboco.' },
  { id: '2', nome: 'Tijolo Cerâmico 8 Furos', categoria: 'Alvenaria', preco: 'R$ 1,15', marca: 'Cerâmica Minas', unidade: 'Unidade', estoque: 5000, descricao: 'Tijolo baiano 9x19x19 cm para vedação de paredes.' },
  { id: '3', nome: 'Tinta Acrílica Branca 18L', categoria: 'Tintas', preco: 'R$ 289,90', marca: 'Suvinil', unidade: 'Lata 18L', estoque: 35, descricao: 'Tinta acrílica fosca para paredes internas e externas, rendimento de até 400 m² por demão.' },
  { id: '4', nome: 'Furadeira de Impacto 650W', categoria: 'Ferramentas', preco: 'R$ 249,00', marca: 'Bosch', unidade: 'Unidade', estoque: 18, descricao: 'Furadeira de impacto com mandril de 13 mm e velocidade variável.' },
  { id: '5', nome: 'Tubo PVC Esgoto 100mm 6m', categoria: 'Hidráulica', preco: 'R$ 118,50', marca: 'Tigre', unidade: 'Barra 6m', estoque: 60, descricao: 'Tubo de PVC rígido para esgoto predial, ponta e bolsa.' },
  { id: '6', nome: 'Piso Porcelanato 60x60', categoria: 'Revestimentos', preco: 'R$ 59,90', marca: 'Portinari', unidade: 'm²', estoque: 320, descricao: 'Porcelanato polido retificado, acabamento acetinado, uso residencial.' },
];
