# EcoLog — back-end Java

API em **Java 21, Spring Boot e JDBC**, com PostgreSQL/PostGIS no Supabase,
autenticação JWT e senhas protegidas por bcrypt. A entrega do back-end contém
código de aplicação e testes em Java, além de configurações, SQL e dados JSON.

## Executar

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

## Testar e empacotar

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
`public.denuncia`. O cálculo automático do Enzo permanece desligado por padrão,
até validação da equipe. Os links públicos de mapa, rota e Street View continuam
disponíveis sem chave; a exibição dentro da tela pertence ao aplicativo.

## Guias

| Documento | Conteúdo |
|---|---|
| [openapi.yaml](openapi.yaml) | Contrato REST da API Node.js + TypeScript (todas as rotas, corpos e códigos de status). Validado por `Testes/openapi.test.ts`. |
| [Estudos.md](Estudos.md) | Explicação completa das camadas, classes reais, decisões e fluxo de uma requisição. |
| [ARQUITETURA.md](ARQUITETURA.md) | Estrutura técnica, responsabilidades, testes e os 48 endpoints. |
| [API-ROTAS-MAPAS.md](API-ROTAS-MAPAS.md) | Contratos de coordenadas e links de mapa, rota e Street View. |
| [INTEGRACOES-EXTERNAS.md](INTEGRACOES-EXTERNAS.md) | Configuração de conexão, execução e integração dos mapas com o aplicativo. |
| [INTEGRACAO-RF06.md](INTEGRACAO-RF06.md) | Cálculo existente, condições de ativação e responsabilidades do Enzo. |
