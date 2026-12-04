# Arquitetura Java do EcoLog

A aplicação usa Java 21, Spring Boot/Spring MVC e JDBC. A arquitetura mantém
Model, Repository, Service, DTO, Mapping e Controller; as rotas são declaradas
pelas anotações dos Controllers. Para uma explicação de estudo com exemplos,
consulte [Estudos.md](Estudos.md).

## Estrutura e responsabilidades

Todos os caminhos Java abaixo são relativos a `src/main/java/br/com/ecolog/`.

| Caminho | Responsabilidade |
|---|---|
| `EcologApplication.java` | Entrada da aplicação e inicialização do Spring Boot. |
| `config/LocalEnvironment.java` | Carrega configuração local ao iniciar pelo `main`, sem registrar valores. |
| `config/WebConfiguration.java` | CORS e interceptor de autenticação, perfis e homologação. |
| `controller/` | Endpoints HTTP, status e chamadas aos Services. `ApiErrors` trata exceções. |
| `dto/RequestDto.java` | Entrada com corpo, parâmetros e filtros. |
| `dto/ResponseDto.java` | Saída com `@JsonValue`, preservando o JSON sem envelope adicional. |
| `model/Usuario.java` | Contexto autenticado: ID, nome, perfil, homologação e dados consultados. |
| `model/Registro.java` | Projeção parcial de um resultado SQL. |
| `mapping/RegistroMapping.java` | Converte `ResultSet`, decimais, arrays, datas e JSON/JSONB. |
| `repository/EcologRepository.java` | Catálogo SQL, JDBC parametrizado e controle transacional. |
| `service/` | Validações, consultas, operações de negócio e auditoria. |
| `security/` | `JwtService`, `SenhaBcrypt` e a anotação `Perfis`. |
| `exception/ApiException.java` | Erro esperado com status e payload público. |
| `integration/google/MapsUrlsClient.java` | Constrói links públicos de localização, sem chamadas externas. |

Os recursos em `src/main/resources/` são:

- `application.properties`: porta, conexão por variáveis e inicialização automática de SQL desativada.
- `sql/catalogo.json`: consultas parametrizadas organizadas por nomes internos.
- `contratos/erros.json`: mensagens públicas de referência utilizadas pelos testes de contrato.

## Fluxo e decisões

```text
HTTP → Controller e @RequestMapping → interceptor de segurança
     → RequestDto → OperacaoService → Service responsável
     → EcologRepository → SQL/PostgreSQL

ResultSet → RegistroMapping → Registro/dados → Service
          → Controller → ResponseDto → JSON
```

O interceptor roda antes do método do Controller. `OperacaoService` encaminha
nomes internos de operações para `AuthService`, `ConsultaService`, `PontoService`,
`AgendamentoService` ou `AdminService`. Auditoria e cálculo possuem seus próprios
Services. Nenhum Service recebe `HttpServletRequest` ou escreve consultas SQL.

**Persistência:** JDBC preserva PostGIS, JOINs e bloqueios do banco compartilhado.
Não há entidades JPA, Hibernate nem geração automática de esquema. O Repository
converte `$n` para parâmetros JDBC, preserva repetições e vincula os valores,
sem interpolar dados do cliente no SQL.

**Representação:** DTOs e projeções usam mapas para manter os campos variáveis
das consultas existentes. Não há uma classe Model para cada tabela nem DTOs
tipados por operação. `RegistroMapping` preserva os tipos JSON acordados, incluindo
strings para decimais e `int8`. `ResponseDto` não faz filtragem automática:
consultas e Services devem selecionar explicitamente os campos públicos.

**Transações:** Services chamam `db.transaction()`. `TransactionTemplate` e
`DataSourceUtils` mantêm a mesma conexão para a alteração e a auditoria. Falhas
provocam rollback; sucesso confirma tudo junto. `updateCount()` preserva a
quantidade de registros nas operações que a expõem.

**Segurança:** JWT HS256 de duas horas, bcrypt custo 12 e consulta do perfil atual
no banco. `@Perfis({})` exige autenticação. Com perfis explícitos, o interceptor
confere o perfil e exige homologação de gestores/administradores. O cadastro
público não cria administradores. Hashes de senha não compõem as respostas.

**Erros:** `ApiException` e `ApiErrors` preservam status e mensagens públicas.
`OperacaoService` converte conflitos conhecidos por SQLSTATE. Erros internos não
devolvem credenciais ou detalhes de banco ao cliente.

## Endpoints

A tabela lista as 48 rotas de negócio. `{id}` é parâmetro de caminho.
`Público` dispensa token; `JWT` exige autenticação sem limitar perfil.
Perfis explícitos também seguem as regras de homologação acima.
A rota adicional `GET /` responde o estado do servidor HTTP, sem consultar o banco.

| Método | Caminho | Acesso |
|---|---|---|
| GET | `/api/admin/historico` | ADMINISTRADOR |
| GET | `/api/admin/pendentes` | ADMINISTRADOR |
| GET | `/api/admin/pontos` | ADMINISTRADOR |
| GET | `/api/admin/gestores` | ADMINISTRADOR |
| GET | `/api/admin/usuarios` | ADMINISTRADOR |
| PATCH | `/api/admin/usuarios/{id}` | ADMINISTRADOR |
| DELETE | `/api/admin/usuarios/{id}` | ADMINISTRADOR |
| POST | `/api/admin/pontos` | ADMINISTRADOR |
| PATCH | `/api/admin/pontos/{id}` | ADMINISTRADOR |
| DELETE | `/api/admin/pontos/{id}` | ADMINISTRADOR |
| PATCH | `/api/admin/usuarios/{id}/homologacao` | ADMINISTRADOR |
| PATCH | `/api/admin/pontos/{id}/homologacao` | ADMINISTRADOR |
| PATCH | `/api/admin/usuarios/{id}/reverter-rejeicao` | ADMINISTRADOR |
| GET | `/api/admin/tipos-entidade` | ADMINISTRADOR |
| POST | `/api/admin/tipos-entidade` | ADMINISTRADOR |
| PATCH | `/api/admin/tipos-entidade/{id}` | ADMINISTRADOR |
| DELETE | `/api/admin/tipos-entidade/{id}` | ADMINISTRADOR |
| GET | `/api/admin/materiais` | ADMINISTRADOR |
| POST | `/api/admin/materiais` | ADMINISTRADOR |
| PATCH | `/api/admin/materiais/{id}` | ADMINISTRADOR |
| DELETE | `/api/admin/materiais/{id}` | ADMINISTRADOR |
| POST | `/api/agendamentos` | CIDADAO |
| GET | `/api/agendamentos/meus` | CIDADAO, GESTOR, ADMINISTRADOR |
| PUT | `/api/agendamentos/{id}` | CIDADAO |
| PATCH | `/api/agendamentos/{id}/cancelar` | CIDADAO |
| DELETE | `/api/agendamentos/{id}` | CIDADAO |
| PATCH | `/api/agendamentos/{id}/status` | GESTOR, ADMINISTRADOR |
| POST | `/api/auth/login` | Público |
| GET | `/api/conteudos` | Público |
| GET | `/api/conteudos/{id}` | Público |
| GET | `/api/dashboard/geral` | ADMINISTRADOR |
| GET | `/api/dashboard/agendamentos` | ADMINISTRADOR |
| POST | `/api/feedback` | CIDADAO |
| GET | `/api/feedback/meus` | CIDADAO |
| GET | `/api/gestor/pontos` | GESTOR |
| POST | `/api/gestor/pontos` | GESTOR |
| PATCH | `/api/gestor/pontos/{id}` | GESTOR |
| PATCH | `/api/gestor/pontos/{id}/ativo` | GESTOR |
| GET | `/api/gestor/tipos-entidade` | GESTOR |
| GET | `/api/gestor/materiais` | GESTOR |
| GET | `/api/impacto/meu` | CIDADAO |
| GET | `/api/impacto/historico` | CIDADAO |
| GET | `/api/pontos` | Público |
| GET | `/api/pontos/{id}/mapa` | Público |
| POST | `/api/pontos` | GESTOR |
| POST | `/api/usuarios` | Público |
| GET | `/api/usuarios/me` | JWT |
| GET | `/api/usuarios/admin/teste` | ADMINISTRADOR |

## Testes

Execute `.\mvnw.cmd test` na pasta backend. `package` também executa os testes
antes de gerar `target/ecolog-backend-1.0.0.jar`.

| Classe | Casos | Escopo |
|---|---:|---|
| `ApiTest` | 58 | Contexto Spring, servidor HTTP, rotas, perfis, JWT, bcrypt, mapa e erros. |
| `ContratoTest` | 420 | Status, corpo JSON, parâmetros SQL e dados de auditoria. |
| `ImpactoTest` | 78 | Referências do cálculo RF06 existente. |
| `AgendamentoImpactoTest` | 5 | Conclusão, reversão, peso, fatores ausentes e datas. |
| `RepositoryTest` | 6 | JDBC, Mapping, contagem de linhas e commit/rollback. |
| **Total** | **567** | **Sem acessar o Supabase ou carregar `.env`.** |

As referências em `src/test/resources/` são dados JSON fictícios capturados para
preservar comportamento, não implementações executáveis. Não regenerar resultados
esperados para esconder diferenças de contrato. Os testes de Service simulam SQL;
`RepositoryTest` verifica o JDBC e as transações com conexões simuladas. Isso não
substitui validação do SQL real em ambiente isolado.

## Impacto e integrações

`ConsultaService` atende consultas de impacto. `ImpactoCalculoService` mantém o
cálculo de impacto existente. Conclusão, histórico e impacto compartilham transação;
a ativação segue [INTEGRACAO-RF06.md](INTEGRACAO-RF06.md) e fica desligada por padrão.
O nome de feedback no banco permanece `public.denuncia`.

Os endpoints de mapas fornecem coordenadas e links. O cliente atual não faz
requisições externas. Futuras APIs devem ser encapsuladas em `integration/`,
com configuração por ambiente, timeout, limites, tratamento de falhas e testes
com respostas simuladas. A exibição dentro do aplicativo é uma etapa do front-end.
