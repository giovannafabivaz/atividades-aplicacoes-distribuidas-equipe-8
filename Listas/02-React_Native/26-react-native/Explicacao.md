# Explicação - Lista 15

## Introdução

Esta lista contém três aplicativos desenvolvidos em React Native utilizando Expo e Expo Router. O objetivo é criar telas para realizar operações CRUD (Create, Read, Update e Delete), utilizando navegação por gaveta (Drawer).

Os aplicativos desenvolvidos são: comercialização de produtos agrícolas, apoio à entrega de produtos de um e-commerce e troca de produtos usados.

## 1. Aplicativo de comercialização de produtos agrícolas

O aplicativo permite cadastrar e gerenciar produtos agrícolas.

Cada produto possui nome, categoria, preço, unidade de venda, quantidade disponível e nome do produtor.

As operações implementadas são:

- **Create:** cadastrar um novo produto.
- **Read:** visualizar a lista de produtos e os detalhes de cada cadastro.
- **Update:** editar as informações de um produto.
- **Delete:** excluir um produto após uma confirmação.

## 2. Aplicativo de entrega de produtos de um e-commerce

O aplicativo permite registrar e acompanhar entregas de pedidos de um e-commerce.

Cada registro contém número do pedido, nome do cliente, produto, quantidade, endereço de entrega e status.

As operações CRUD permitem cadastrar uma entrega, consultar os registros e seus detalhes, atualizar as informações e excluir uma entrega mediante confirmação.

## 3. Aplicativo de troca de produtos usados

O aplicativo permite cadastrar produtos usados que estão disponíveis para troca.

Cada anúncio contém nome do produto, categoria, estado de conservação, descrição, proprietário e o que ele deseja receber em troca.

As operações CRUD permitem criar anúncios, visualizar os registros, editar as informações e excluir anúncios após confirmação.

## Navegação com Drawer (Gaveta)

A navegação Drawer apresenta um menu lateral que permite acessar diferentes telas do aplicativo. O menu pode ser aberto pelo ícone de menu no cabeçalho ou pelo gesto de deslizar a partir da lateral da tela.

O arquivo `app/_layout.tsx` configura o componente `Drawer` do Expo Router e define as opções de cada rota.

As opções disponíveis no menu são:

- **Início:** apresenta a tela inicial do sistema.
- **Produtos agrícolas:** abre o gerenciamento de produtos agrícolas.
- **Entregas e-commerce:** abre o gerenciamento das entregas.
- **Troca de usados:** abre o gerenciamento de produtos usados para troca.

As telas de formulário e detalhes também são rotas do Drawer, mas ficam ocultas do menu lateral. Elas são abertas a partir das telas de listagem e dos registros.

## Organização dos arquivos

### `app/_layout.tsx`

Configura a navegação principal com o componente `Drawer`, define os títulos, ícones e aparência do menu lateral e envolve as telas com o `DataProvider`.

### `app/index.tsx`

Representa a tela inicial e apresenta uma orientação para acessar o menu lateral.

### `app/screens/agricultura.tsx`

Apresenta a listagem de produtos agrícolas.

### `app/screens/entregas.tsx`

Apresenta a listagem de entregas de produtos de e-commerce.

### `app/screens/trocas.tsx`

Apresenta a listagem de produtos usados disponíveis para troca.

### `app/screens/form.tsx`

Contém o formulário utilizado para cadastrar ou editar registros. Os campos são definidos de acordo com a categoria selecionada e são validados antes de salvar.

### `app/screens/detalhe.tsx`

Apresenta as informações completas do registro selecionado e disponibiliza as opções de edição e exclusão.

### `src/DataContext.tsx`

Define os tipos dos registros, os dados iniciais e as funções para adicionar, atualizar e remover registros. O Context API permite compartilhar os dados entre as telas.

### `src/CatalogScreen.tsx`

Contém a estrutura reutilizável das telas de listagem. Recebe a categoria e apresenta os registros correspondentes.

### `src/HomeScreen.tsx`

Contém a interface da tela inicial do aplicativo.

### `src/config.ts`

Centraliza os títulos, descrições, ícones, cores e campos de formulário de cada aplicativo.

## Operações CRUD

CRUD representa quatro operações básicas de manipulação de dados:

- **Create (Criar):** adiciona um novo registro.
- **Read (Ler):** apresenta os registros cadastrados e seus detalhes.
- **Update (Atualizar):** modifica as informações de um registro existente.
- **Delete (Excluir):** remove um registro após confirmação.

As operações são disponibilizadas pelo contexto de dados e utilizadas pelas telas de formulário, listagem e detalhes.

## Validação dos formulários

Os formulários verificam se todos os campos definidos para cada cadastro foram preenchidos. Caso algum campo esteja vazio, o aplicativo apresenta um alerta indicando o campo que precisa ser preenchido.

A exclusão também utiliza uma caixa de confirmação para evitar a remoção acidental de um registro.

## Pacotes e recursos utilizados

O projeto utiliza React Native com Expo e Expo Router.

Entre os principais recursos estão:

- `react-native`: componentes de interface, como `View`, `Text`, `TextInput`, `TouchableOpacity`, `ScrollView` e `FlatList`.
- `expo-router`: navegação baseada em arquivos e componente `Drawer`.
- `@react-navigation/drawer`: implementação da navegação por gaveta utilizada pelo Expo Router.
- `@expo/vector-icons`: ícones utilizados no menu e nas telas.
- `react`: utilização de `useState`, `useContext`, `useMemo` e Context API para gerenciamento dos dados.

## Execução do projeto

Acesse a pasta `meu-app` e instale as dependências:

```bash
npm install
```

Em seguida, inicie o Expo:

```bash
npx expo start
```

Para abrir o aplicativo no navegador, pressione a tecla `w` no terminal. Também é possível utilizar o Expo Go em um dispositivo móvel.

## Armazenamento dos dados

Os registros são mantidos em memória por meio do Context API do React. O aplicativo inicia com alguns registros de exemplo para facilitar a visualização das telas.

Como não foi implementada uma conexão com banco de dados ou armazenamento persistente, os registros adicionados ou modificados durante a execução não são mantidos após reiniciar o aplicativo.

## Conclusão

A atividade desenvolve três aplicativos com operações CRUD, utilizando navegação lateral com Drawer. A implementação aplica componentes reutilizáveis para listagens, formulários e detalhes, além de um contexto para compartilhar e manipular os dados dos três aplicativos.
