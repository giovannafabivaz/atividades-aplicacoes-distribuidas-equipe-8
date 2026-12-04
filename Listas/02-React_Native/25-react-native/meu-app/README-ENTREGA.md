# Atividade React Native — CRUD

Projeto desenvolvido a partir do starter `14-react-native-main` e da atividade do PDF.

## Aplicativos implementados
- Agricultura familiar: cadastro, listagem, detalhes, edição e exclusão de produtos.
- MEIs: cadastro, listagem, detalhes, edição e exclusão de microempreendedores.
- Gestão de doações: cadastro, listagem, detalhes, edição e exclusão de doações.

## Como executar
1. Abra a pasta `meu-app` no VS Code.
2. Execute `npm install` (caso necessário).
3. Execute `npx expo start`.
4. Abra com Expo Go ou pressione `w` para executar no navegador.

## Navegação
- Tabs: Agricultura, MEIs e Doações.
- Stack: formulários de criação/edição e tela de detalhes.
- A tela de detalhes permite editar ou excluir um registro.
- Os formulários validam os campos obrigatórios.

## Observação
Os registros são mantidos em memória durante a execução do aplicativo. Ao reiniciar o app, os dados voltam aos exemplos iniciais; não foi solicitado backend ou persistência em banco de dados no enunciado.
