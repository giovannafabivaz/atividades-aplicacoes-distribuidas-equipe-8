# EcoLog — back-end

API REST em **Node.js + Express + TypeScript** (`strict`), com PostgreSQL/PostGIS no
Supabase, autenticação JWT sem estado e senhas com bcrypt. Todas as respostas são JSON e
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
| `Testes/` | Testes Jest + Supertest com banco simulado (não acessam o Supabase) |
| [`openapi.yaml`](openapi.yaml) | Contrato completo da API (OpenAPI 3), validado por `Testes/openapi.test.ts` |

## Executar

```bash
npm install
cp .env.example .env   # preencha banco e JWT_SECRET; o .env não é versionado
npm run dev            # http://localhost:3000/api
```

Variáveis: `DATABASE_URL` **ou** `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`;
`JWT_SECRET` (obrigatória); `PORT` (padrão `3000`); `DB_SSL=false` só para PostgreSQL local;
`IMPACTO_AUTOMATICO_ENABLED` (padrão `true` na API Node: concluir uma doação exige o peso e
grava o impacto).

## Testar e compilar

```bash
npm test           # Jest: rotas, perfis, códigos de status, regras e sincronia com o openapi.yaml
npm run typecheck  # tsc --noEmit
npm run build      # gera dist/
npm start          # executa dist/src/server.js
```

Os testes usam um banco simulado e um JWT falso; a execução real do SQL deve ser validada
contra o Supabase da equipe. Nenhum script de banco é aplicado automaticamente.

## Back-end Java (legado)

> Mantido no repositório apenas como referência; o aplicativo usa a API Node.js acima.

API em **Java 21, Spring Boot e JDBC**, com PostgreSQL/PostGIS no Supabase,
autenticação JWT e senhas protegidas por bcrypt. A entrega do back-end contém
código de aplicação e testes em Java, além de configurações, SQL e dados JSON.

### Executar

Instale um **JDK 21 ou superior** e configure `JAVA_HOME`. No PowerShell,
a partir da raiz do repositório:

```powershell
cd '.\código-fonte\backend'
.\mvnw.cmd spring-boot:run
```

No Linux/macOS: `sh mvnw spring-boot:run`. A primeira execução baixa Maven e
dependências. O servidor usa `http://loca lhost:3000/`; pare com `Ctrl+C`.

A configuração vem do ambiente ou do `.env` local da pasta backend, lido ao
iniciar o servidor. Variáveis do ambiente têm prioridade sobre o arquivo.
São necessárias `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` e
`JWT_SECRET`. `PORT` é opcional, com padrão `3000`.
Credenciais não fazem parte da entrega e `.env` permanece ignorado pelo Git.

### Testar e empacotar

Na pasta backend:

```powershell
.\mvnw.cmd test
.\mvnw.cmd package
java -jar target/ecolog-backend-1.0.0.jar
```

Os **567 testes Java** cobrem rotas e perfis, JWT e bcrypt, contratos JSON,
parâmetros SQL, auditoria, transações JDBC, mapas e o cálculo RF06 existente.
Os dados JSON de referência são fictícios; os testes não carregam `.env` nem
conectam ao Supabase. A execução real do SQL e o consumo pelo aplicativo ainda
precisam ser validados no ambiente da equipe.

Nenhum script de banco é aplicado automaticamente. A tabela de feedback continua
`public.denuncia`. O cálculo automático de impacto permanece desligado por padrão no Java,
até validação da equipe. Os links públicos de mapa, rota e Street View continuam
disponíveis sem chave; a exibição dentro da tela pertence ao aplicativo.

### Guias do Java

| Documento | Conteúdo |
|---|---|
| [Estudos.md](Estudos.md) | Explicação completa das camadas, classes reais, decisões e fluxo de uma requisição. |
| [ARQUITETURA.md](ARQUITETURA.md) | Estrutura técnica, responsabilidades, testes e os 48 endpoints. |
| [API-ROTAS-MAPAS.md](API-ROTAS-MAPAS.md) | Contratos de coordenadas e links de mapa, rota e Street View. |
| [INTEGRACOES-EXTERNAS.md](INTEGRACOES-EXTERNAS.md) | Configuração de conexão, execução e integração dos mapas com o aplicativo. |
| [INTEGRACAO-RF06.md](INTEGRACAO-RF06.md) | Cálculo de impacto existente e condições de ativação. |
