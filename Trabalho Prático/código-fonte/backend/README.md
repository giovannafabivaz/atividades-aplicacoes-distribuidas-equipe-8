# EcoLog — back-end

API REST em **Node.js + Express + TypeScript** (`strict`), com PostgreSQL/PostGIS
(banco local), autenticação JWT sem estado e senhas com bcrypt. Todas as respostas são JSON e
os erros seguem o formato único `{ "erro": "mensagem" }`.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `src/server.ts`, `src/app.ts` | Inicialização, CORS, parser JSON, 404/405 e tratamento único de erros |
| `src/routes/` | Tabela declarativa de rotas por recurso (método, caminho, perfis, status de sucesso) |
| `src/http/` | Adaptador rota → Express (autenticação, perfil, homologação, 400/409) e tipos |
| `src/services/` | Regras de negócio (agendamentos, pontos, administração, conteúdos, impacto...) |
| `src/db/` | Repositório `pg`, transações e o catálogo SQL (`catalogo.json`) |
| `src/security/` | JWT (HS256) e hash de senha |
| `Testes/` | Testes Jest + Supertest com banco simulado (não acessam o banco real) |
| [`openapi.yaml`](openapi.yaml) | Contrato completo da API (OpenAPI 3), validado por `Testes/openapi.test.ts` |

## Executar

```bash
npm install
cp .env.example .env   # preencha banco e JWT_SECRET; o .env não é versionado
npm run dev            # http://localhost:3000/api
```

Para instalar o PostgreSQL com PostGIS, criar o banco `ecolog` (DBeaver) e preencher o `.env`, veja
[`../db/CRIAR-BANCO.md`](../db/CRIAR-BANCO.md).

Variáveis: `DATABASE_URL` **ou** `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`;
`JWT_SECRET` (obrigatória); `PORT` (padrão `3000`); `DB_SSL=true` só para um banco remoto que exija SSL (padrão: sem SSL);
`IMPACTO_AUTOMATICO_ENABLED` (padrão `true` na API Node: concluir uma doação exige o peso e
grava o impacto).

## Testar e compilar

```bash
npm test           # Jest: rotas, perfis, códigos de status, regras e sincronia com o openapi.yaml
npm run typecheck  # tsc --noEmit
npm run build      # gera dist/
npm start          # executa dist/src/server.js
```

Os testes usam um banco simulado e um JWT falso; a execução real do SQL deve ser conferida
contra o banco local. Nenhum script de banco é aplicado automaticamente.

## Impacto ecológico (RF06)

Implementado em `src/services/impacto.ts`. Ao concluir uma doação (`PATCH /api/agendamentos/{id}/status`
com `status: "CONCLUIDO"`), o gestor informa `peso_kg` (maior que zero, até 100000) e a API grava, na
mesma transação da mudança de status e da auditoria:

- **Água preservada (L)** = peso × `agua_l_por_kg` da categoria, com 2 casas decimais;
- **CO₂ evitado (kg)** = peso × `co2_kg_por_kg`, com 3 casas;
- **Energia economizada (kWh)** = peso × `energia_kwh_por_kg`, quando o fator existir.

Sem fatores válidos para a categoria, a doação é concluída sem gerar impacto (nenhum valor é
inventado). Se o administrador reverter a conclusão, o impacto é removido. O índice único por
agendamento (script [`../db/rf06_migracao.sql`](../db/rf06_migracao.sql), aplicado manualmente) evita
registros duplicados. Com `IMPACTO_AUTOMATICO_ENABLED=false`, o peso não é exigido e nada é calculado;
não altere essa opção com doações concluídas que talvez precisem ser revertidas.

O cidadão consulta os totais em `GET /api/usuarios/me/impacto` e o histórico em
`GET /api/usuarios/me/impacto/historico`.

## Mapa, rota e Street View

`GET /api/pontos/{id}/mapa` devolve o ponto e três links públicos do Google Maps (Maps URLs, sem
chave de API), gerados em `src/integration/mapasUrls.ts`:

```json
{
  "links": {
    "mapa": "https://www.google.com/maps/search/?api=1&query=-19.9%2C-43.9",
    "rota": "https://www.google.com/maps/dir/?api=1&destination=-19.9%2C-43.9",
    "street_view": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-19.9%2C-43.9"
  },
  "street_view": { "disponibilidade": "NAO_VERIFICADA" }
}
```

A API não calcula distância nem trajeto: o Google faz isso ao abrir o link. `NAO_VERIFICADA` indica
que a existência de imagens de Street View no local não foi consultada.
