# Explicação - Lista 14

## Introdução

Esta lista contém três aplicativos desenvolvidos em React Native utilizando Expo e Expo Router. O objetivo é criar telas para realizar as operações CRUD (Create, Read, Update e Delete), utilizando navegação em abas (Tabs) e navegação em pilha (Stack).

Os três aplicativos desenvolvidos são: comercialização de produtos da agricultura familiar, apoio a microempreendedores individuais (MEIs) e gestão de doações.

## 1. Aplicativo de agricultura familiar

O aplicativo permite cadastrar e gerenciar produtos comercializados por produtores da agricultura familiar.

As funcionalidades implementadas são:

- **Create:** cadastrar um produto informando nome, categoria, preço, unidade de venda, quantidade disponível e produtor.
- **Read:** visualizar a lista de produtos cadastrados e abrir a tela de detalhes de cada produto.
- **Update:** alterar as informações de um produto já cadastrado.
- **Delete:** excluir um produto após uma confirmação.

A tela inicial apresenta os produtos cadastrados e um botão para adicionar um novo produto. Ao selecionar um item, o usuário acessa a tela de detalhes, onde pode editar ou excluir o cadastro.

## 2. Aplicativo para MEIs

O aplicativo permite cadastrar e gerenciar informações de microempreendedores individuais.

Cada cadastro contém:

- Nome do empreendedor.
- Nome fantasia.
- Área de atuação.
- CNPJ.
- Telefone.
- Endereço.

As operações CRUD permitem adicionar novos empreendedores, consultar os registros existentes, editar informações e excluir cadastros mediante confirmação.

## 3. Aplicativo de gestão de doações

O aplicativo permite registrar e acompanhar doações.

Cada registro contém o nome da doação, categoria, quantidade, unidade, doador e destinatário.

As operações CRUD permitem cadastrar uma doação, visualizar os registros e seus detalhes, atualizar informações e excluir uma doação após confirmação.

## Navegação em abas (Tabs)

A navegação em abas permite alternar entre os três aplicativos por meio de um menu fixo na parte inferior da tela.

O arquivo `app/(tabs)/_layout.tsx` configura as abas utilizando o componente `Tabs` do Expo Router.

Foram criadas três abas:

- `index.tsx`: Agricultura.
- `mei.tsx`: MEIs.
- `doacoes.tsx`: Doações.

Cada aba utiliza o componente `CatalogScreen`, recebendo a categoria correspondente para apresentar os registros daquele aplicativo.

## Navegação em pilha (Stack)

A navegação em pilha é utilizada para abrir as telas de formulário e de detalhes sem remover a navegação principal por abas.

O arquivo `app/(screens)/_layout.tsx` configura a pilha utilizando o componente `Stack` do Expo Router.

As telas utilizadas são:

- `form.tsx`: formulário utilizado para cadastrar um novo registro ou editar um registro existente.
- `detail.tsx`: apresenta os detalhes de um registro e disponibiliza as opções de edição e exclusão.

Os parâmetros de navegação identificam a categoria e, quando necessário, o ID do registro selecionado.

## Organização dos arquivos

### `app/_layout.tsx`

Define a estrutura principal de navegação do aplicativo e envolve as telas com o `DataProvider`, responsável por disponibilizar os dados.

### `app/(tabs)/_layout.tsx`

Configura as três abas do aplicativo e seus respectivos ícones.

### `app/(tabs)/index.tsx`, `mei.tsx` e `doacoes.tsx`

Representam as telas principais de cada aplicativo. Cada arquivo chama o componente de listagem com sua categoria.

### `app/(screens)/_layout.tsx`

Configura a navegação em pilha utilizada pelas telas secundárias.

### `app/(screens)/form.tsx`

Contém os campos de cadastro e edição. O formulário verifica se os campos obrigatórios foram preenchidos antes de salvar.

### `app/(screens)/detail.tsx`

Apresenta os dados do registro selecionado e disponibiliza as ações de editar e excluir.

### `src/DataContext.tsx`

Define os tipos dos registros, os dados iniciais e as funções responsáveis pelas operações de adicionar, atualizar e remover registros. Também disponibiliza os dados para as telas por meio do Context API do React.

### `src/CatalogScreen.tsx`

Contém a estrutura reutilizável da tela de listagem. Recebe a categoria e apresenta os registros correspondentes, além do botão para cadastrar um novo item.

### `src/config.ts`

Centraliza os nomes, descrições, ícones, cores e campos de formulário de cada aplicativo.

## Operações CRUD

CRUD é a sigla utilizada para representar quatro operações básicas de manipulação de dados:

- **Create (Criar):** adiciona um novo registro à lista.
- **Read (Ler):** apresenta os registros cadastrados e seus detalhes.
- **Update (Atualizar):** modifica as informações de um registro existente.
- **Delete (Excluir):** remove um registro da lista.

As operações são realizadas pelas funções disponibilizadas no contexto de dados e chamadas pelas telas correspondentes.

## Validação dos formulários

Os formulários verificam se todos os campos definidos para cada cadastro foram preenchidos. Caso algum campo esteja vazio, o aplicativo apresenta um alerta informando que é necessário preenchê-lo.

Na exclusão, também é apresentada uma confirmação antes de remover o registro.

## Pacotes e recursos utilizados

O projeto utiliza React Native com Expo e Expo Router.

Entre os principais recursos utilizados estão:

- `react-native`: componentes de interface, como `View`, `Text`, `TextInput`, `TouchableOpacity`, `ScrollView` e `FlatList`.
- `expo-router`: navegação baseada em arquivos, com `Tabs`, `Stack`, `useRouter` e `useLocalSearchParams`.
- `@expo/vector-icons`: utilização de ícones nas abas e nas telas.
- `react`: utilização de `useState`, `useContext`, `useMemo` e Context API para gerenciamento dos dados.

## Execução do projeto

Para executar o aplicativo, é necessário acessar a pasta `meu-app` e instalar as dependências:

```bash
npm install
```

Em seguida, iniciar o Expo:

```bash
npx expo start
```

Para abrir o aplicativo no navegador, pressione a tecla `w` no terminal. Também é possível utilizar o aplicativo Expo Go em um dispositivo móvel.

## Armazenamento dos dados

Os registros são mantidos em memória por meio do Context API do React. O aplicativo inicia com alguns registros de exemplo para permitir a visualização das listagens e dos detalhes.

Como não foi implementada uma conexão com banco de dados ou armazenamento persistente, os registros adicionados ou modificados durante a execução não são mantidos após reiniciar o aplicativo.

## Conclusão

A atividade desenvolve três aplicativos com operações CRUD, aplicando os conceitos de navegação em abas e em pilha do React Native com Expo Router.

A implementação utiliza componentes reutilizáveis para as listagens, formulários e detalhes, além de um contexto para compartilhar e manipular os registros de cada aplicativo.
