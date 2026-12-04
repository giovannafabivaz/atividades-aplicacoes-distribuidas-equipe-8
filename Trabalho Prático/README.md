# EcoLog: Ecossistema Mobile para Gestão de Resíduos e Donativos

`Sistemas de Informação`

`Trabalho Interdisciplinar: Aplicações para Sustentabilidade (TIS)`

`2.2026`

O **EcoLog** é um ecossistema mobile projetado para estruturar e aproximar os cidadãos de Nova Lima das redes locais de descarte consciente, doação e reciclagem. A solução busca solucionar o gargalo histórico da ausência de canais centralizados e georreferenciados no município, mapeando e integrando ecopontos, cooperativas de reciclagem, asilos, igrejas e brechós sociais parceiros, ao mesmo tempo em que fornece diretrizes práticas de triagem, embalagem e higienização de materiais.

O aplicativo oferece catálogo de pontos de coleta com mapa e filtros, agendamento de entrega ou recolhimento de materiais, cálculo de impacto ecológico (água preservada e CO₂ evitado), conteúdos educativos sobre descarte e painéis para gestores de pontos e para a administração da plataforma.

## Integrantes

- Giovanna Fabíola Vaz
- Kaio César dos Santos Vidigal
- Luiza Rodrigues Vertelo
- Mateus de Carvalho Freitas
- Paulo Henrique Xavier

## Orientador

- Cleia Marcia Gomes Amaral

## ODS atendidos

O EcoLog se alinha aos Objetivos de Desenvolvimento Sustentável (ODS) da Agenda 2030 da ONU:

| ODS | Como o EcoLog contribui |
|---|---|
| **11 – Cidades e comunidades sustentáveis** | Mapeia e reúne em um só lugar ecopontos, cooperativas e instituições de Nova Lima, com localização, rota e materiais aceitos, facilitando o acesso da população à infraestrutura de descarte da cidade. |
| **12 – Consumo e produção responsáveis** | Incentiva a reciclagem e a reutilização por meio do agendamento de entregas e doações, dos conteúdos educativos sobre triagem e preparo dos materiais e do registro do peso efetivamente recebido em cada ponto. |
| **13 – Ação contra a mudança global do clima** | Calcula e exibe ao cidadão o CO₂ evitado por cada descarte concluído, tornando visível o efeito climático das suas ações. |
| **6 – Água potável e saneamento** *(secundário)* | Estima a água preservada com a reciclagem e evita que resíduos sejam descartados de forma irregular, o que reduz a contaminação de solo e cursos d'água. |

No aplicativo, a tela **Sobre** (acessível pela tela de boas-vindas e pelo Perfil) resume esses objetivos.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Front-end | React Native com Expo Router, **TypeScript** (`strict`), Axios |
| Back-end | **Node.js + Express + TypeScript** (`strict`), `pg`, `jsonwebtoken`, `bcryptjs` |
| Banco de dados | **PostgreSQL** no Supabase (com PostGIS) |
| Arquitetura | API **REST** com JSON, autenticação sem estado por **JWT** e erros no formato `{ "erro": "..." }` |
| Testes | Jest + Supertest (back-end) |
| Documentação da API | OpenAPI 3 em [`código-fonte/backend/openapi.yaml`](co%CC%81digo-fonte/backend/openapi.yaml) |

> A versão anterior do back-end, em Java com Spring Boot, foi mantida no repositório (`código-fonte/backend/src/main/java`) apenas como referência e não é mais usada pelo aplicativo.

## Como executar localmente

### Pré-requisitos
- **Node.js 18+** e **npm**
- Acesso a um banco **PostgreSQL** (o projeto usa o Supabase da equipe)
- Aplicativo **Expo Go** no celular (opcional, para testar em Android ou iOS)

### 1. Back-end (API Node.js + TypeScript)

```bash
cd código-fonte/backend
npm install
cp .env.example .env      # no Windows: copy .env.example .env
```

Preencha o `.env` com os dados do banco (`DATABASE_URL` ou `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`) e um `JWT_SECRET` longo e aleatório. O `.env` não é versionado.

```bash
npm run dev        # desenvolvimento, recarrega ao salvar (http://localhost:3000/api)
npm test           # testes automatizados (não acessam o banco)
npm run typecheck  # verificação de tipos
npm run build && npm start   # versão compilada
```

### 2. Front-end (Expo / React Native)

Em outro terminal:

```bash
cd código-fonte/frontend
npm install
npx expo start
```

- Pressione **`w`** para abrir a versão **Web** no navegador, ou leia o **QR Code** com o **Expo Go**.
- Na web, em `localhost`, o app usa automaticamente a API em `http://localhost:3000/api`; no emulador Android, `http://10.0.2.2:3000/api`.

### 3. Perfis de acesso
- **Cidadão / Doador:** consulta pontos no mapa, lê conteúdos educativos, agenda entregas e recolhimentos, responde a propostas de nova data e acompanha o impacto ecológico.
- **Gestor de ponto / Instituição:** cadastra e edita seus pontos, aprova, recusa, conclui (com pesagem) ou propõe nova data para os agendamentos.
- **Administrador:** homologa usuários e pontos, gerencia usuários, pontos, tipos de entidade, categorias de material e conteúdos educativos, acompanha doações e o histórico de auditoria.

Gestores e administradores só acessam o painel depois de homologados.

## Endpoints da API

Base: `http://localhost:3000/api`. 🔓 = público; demais rotas exigem `Authorization: Bearer <token>`. O contrato completo, com corpos e códigos de status, está em [`openapi.yaml`](co%CC%81digo-fonte/backend/openapi.yaml).

| Recurso | Método e caminho | Perfil | Sucesso |
|---|---|---|---|
| Autenticação | `POST /auth/login` | 🔓 | 200 |
| Usuários | `POST /usuarios` | 🔓 | 201 |
| | `GET /usuarios/me` · `PATCH /usuarios/me` | autenticado | 200 |
| | `GET /usuarios/me/impacto` · `GET /usuarios/me/impacto/historico` | cidadão | 200 |
| Pontos de coleta | `GET /pontos` · `GET /pontos/{id}/mapa` | 🔓 | 200 |
| Materiais | `GET /materiais` | autenticado | 200 |
| Agendamentos | `GET /agendamentos` | todos (filtrado pelo perfil) | 200 |
| | `POST /agendamentos` | cidadão | 201 |
| | `PUT /agendamentos/{id}` · `DELETE /agendamentos/{id}` | cidadão | 200 · 204 |
| | `PATCH /agendamentos/{id}/status` | cidadão (cancelar), gestor, admin | 200 |
| | `POST /agendamentos/{id}/propostas` | gestor, admin | 201 |
| | `PATCH /agendamentos/{id}/propostas/atual` | cidadão | 200 |
| Conteúdos educativos | `GET /conteudos` · `GET /conteudos/{id}` | 🔓 | 200 |
| | `POST /conteudos` · `PUT /conteudos/{id}` · `DELETE /conteudos/{id}` | admin | 201 · 200 · 204 |
| Denúncias | `GET /denuncias` · `POST /denuncias` | cidadão | 200 · 201 |
| Gestor | `GET /gestor/pontos` · `POST /gestor/pontos` | gestor | 200 · 201 |
| | `PATCH /gestor/pontos/{id}` · `PATCH /gestor/pontos/{id}/ativo` | gestor | 200 |
| | `GET /gestor/tipos-entidade` · `GET /gestor/materiais` | gestor | 200 |
| Administração | `GET /admin/pendentes` · `GET /admin/historico` · `GET /admin/gestores` | admin | 200 |
| | `GET /admin/usuarios` · `PATCH /admin/usuarios/{id}` · `DELETE /admin/usuarios/{id}` | admin | 200 · 200 · 204 |
| | `PATCH /admin/usuarios/{id}/homologacao` · `PATCH /admin/pontos/{id}/homologacao` | admin | 200 |
| | `GET /admin/pontos` · `POST /admin/pontos` · `PATCH /admin/pontos/{id}` · `DELETE /admin/pontos/{id}` | admin | 200 · 201 · 200 · 204 |
| | `GET`, `POST /admin/tipos-entidade` · `PATCH`, `DELETE /admin/tipos-entidade/{id}` | admin | 200 · 201 · 200 · 204 |
| | `GET`, `POST /admin/materiais` · `PATCH`, `DELETE /admin/materiais/{id}` | admin | 200 · 201 · 200 · 204 |
| Dashboard | `GET /dashboard/geral` · `GET /dashboard/agendamentos` | admin | 200 |

Erros: `400` dados inválidos, `401` sem token ou token inválido, `403` perfil sem permissão ou não homologado, `404` não encontrado, `405` método não permitido, `409` conflito (duplicidade, vínculo ou estado incompatível), sempre como `{ "erro": "mensagem" }`.

## CRUDs implementados

Cada recurso abaixo tem as quatro operações na API e nas telas do aplicativo.

| Recurso | Create | Read | Update | Delete | Telas |
|---|---|---|---|---|---|
| Usuários | `POST /usuarios` | `GET /admin/usuarios`, `GET /usuarios/me` | `PATCH /admin/usuarios/{id}`, `PATCH /usuarios/me` | `DELETE /admin/usuarios/{id}` | Cadastro, Perfil, Admin › Usuários |
| Pontos de coleta | `POST /admin/pontos`, `POST /gestor/pontos` | `GET /pontos`, `GET /admin/pontos` | `PATCH /admin/pontos/{id}`, `PATCH /gestor/pontos/{id}` | `DELETE /admin/pontos/{id}` | Explorar, Painel do gestor, Admin › Pontos / Novo ponto / Editar ponto |
| Agendamentos | `POST /agendamentos` | `GET /agendamentos` | `PATCH /agendamentos/{id}/status`, propostas de nova data | `DELETE /agendamentos/{id}` | Novo agendamento, Agenda, Painel do gestor, Admin › Doações |
| Tipos de entidade | `POST /admin/tipos-entidade` | `GET /admin/tipos-entidade` | `PATCH /admin/tipos-entidade/{id}` | `DELETE /admin/tipos-entidade/{id}` | Admin › Novo ponto (catálogos) |
| Categorias de material | `POST /admin/materiais` | `GET /admin/materiais`, `GET /materiais` | `PATCH /admin/materiais/{id}` | `DELETE /admin/materiais/{id}` | Admin › Novo ponto (catálogos) |
| Conteúdos educativos | `POST /conteudos` | `GET /conteudos` | `PUT /conteudos/{id}` | `DELETE /conteudos/{id}` | Admin › Conteúdos, Sobre |

# Documentação

<ol>
<li><a href="documentacao/1-Apresentação.md"> Apresentação </a></li>
<li><a href="documentacao/2-Requisitos.md"> Requisitos </a></li>
<li><a href="documentacao/3-Modelagem-Diagramas.md"> Modelagem e diagramas arquiteturais </a></li>
<li><a href="documentacao/4-Avaliação-Resultados.md"> Avaliação Crítica dos Resultados </a></li>
<li><a href="documentacao/5-Conclusão.md"> Conclusão </a></li>
<li><a href="documentacao/6-Referências.md"> Referências </a></li>
<li><a href="documentacao/7-Apêndices.md"> Apêndices </a></li>
</ol>

# Código

<li><a href="co%CC%81digo-fonte/README.md"> Código Fonte</a></li>
