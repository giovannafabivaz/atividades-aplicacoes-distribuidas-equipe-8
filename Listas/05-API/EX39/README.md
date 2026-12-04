# EX39 — APIs CRUD com Express, TypeScript e SQLite

Os cinco exercícios usam um único servidor. Cada exercício tem uma pasta em `src/` com suas rotas. A conexão SQLite, as operações básicas do DAO e as validações são compartilhadas. [Enunciados originais](https://github.com/wdiasmaciel/node-typescript-api-crud-com-express-sqlite-e-padrao-dao#exercícios)

## Executar

Na pasta `EX39`, com Node.js 24 ou superior:

```sh
npm ci
npm run check
npm start
```

O servidor usa a porta 3000 e cria o arquivo `ex3.db` na pasta atual. Para configurar outro caminho ou porta, defina `SQLITE_DB_PATH` ou `PORT` no ambiente ou em um arquivo `.env`.

## Recursos

Cada coleção aceita `GET` e `POST`. Acrescente `/:id` para buscar, atualizar com `PUT` ou excluir com `DELETE`.

| Exercício | Coleções |
| --- | --- |
| [Questão 1 — Biblioteca](src/questao1-biblioteca/rotas.ts) | `/biblioteca/autores`, `/biblioteca/livros` |
| [Questão 2 — Hotel](src/questao2-hotel/rotas.ts) | `/hotel/quartos`, `/hotel/hospedes`, `/hotel/reservas` |
| [Questão 3 — Streaming](src/questao3-streaming/rotas.ts) | `/streaming/categorias`, `/streaming/filmes`, `/streaming/assinaturas` |
| [Questão 4 — Oficina mecânica](src/questao4-oficina/rotas.ts) | `/oficina/clientes`, `/oficina/veiculos`, `/oficina/ordens-servico` |
| [Questão 5 — Festival de música](src/questao5-festival/rotas.ts) | `/festival/palcos`, `/festival/artistas`, `/festival/apresentacoes` |

| Método e rota | Resultado |
| --- | --- |
| `GET /biblioteca/autores/:id/livros` | Livros do autor informado |
| `PUT /hotel/reservas/:id` | Atualiza os campos enviados e preserva os vínculos omitidos |
| `GET /streaming/categorias/:id/filmes` | Filmes da categoria informada |
| `PATCH /oficina/ordens-servico/:id/status` | Recebe somente `status` e atualiza esse campo |
| `GET /festival/programacao/:data` | Apresentações do dia em ordem de horário, com nomes do palco e do artista |

Envie os dados com `Content-Type: application/json`. Use datas no formato `AAAA-MM-DD`, horários como `HH:mm` e duração em minutos. Informe o número do quarto como texto. O total da reserva é informado no cadastro e pode ser ajustado na atualização.

## Exemplos

Cadastre os registros sem dependências primeiro e use os IDs retornados nos campos `id_*`.

| Coleção | Corpo de exemplo para `POST` |
| --- | --- |
| `/biblioteca/autores` | `{"nome":"Machado de Assis","nacionalidade":"Brasileira"}` |
| `/biblioteca/livros` | `{"titulo":"Dom Casmurro","ano_publicacao":1899,"id_autor":1}` |
| `/hotel/quartos` | `{"numero":"101","tipo":"Casal","diaria":200}` |
| `/hotel/hospedes` | `{"nome":"Ana","documento":"1234"}` |
| `/hotel/reservas` | `{"id_quarto":1,"id_hospede":1,"entrada":"2026-12-10","saida":"2026-12-12","total":400}` |
| `/streaming/categorias` | `{"nome":"Drama"}` |
| `/streaming/filmes` | `{"titulo":"Central do Brasil","ano_lancamento":1998,"id_categoria":1}` |
| `/streaming/assinaturas` | `{"assinante":"Ana","plano":"Mensal","inicio":"2026-12-10"}` |
| `/oficina/clientes` | `{"nome":"Ana","telefone":"11900000000"}` |
| `/oficina/veiculos` | `{"placa":"ABC1D23","modelo":"Hatch","id_cliente":1}` |
| `/oficina/ordens-servico` | `{"id_veiculo":1,"descricao":"Revisão","valor":250,"status":"Aberta"}` |
| `/festival/palcos` | `{"nome":"Principal","capacidade":500}` |
| `/festival/artistas` | `{"nome":"Banda do Vale","genero_musical":"Rock"}` |
| `/festival/apresentacoes` | `{"id_palco":1,"id_artista":1,"data_apresentacao":"2026-12-10","horario":"19:30","duracao":45}` |
