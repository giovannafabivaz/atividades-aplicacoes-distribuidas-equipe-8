# Guia da Giovana — como o back-end Java do EcoLog funciona

Este guia explica as classes que existem em `src/main/java/br/com/ecolog/`,
o caminho de uma requisição, as escolhas de arquitetura e onde alterar cada
funcionalidade. Para começar a executar, veja também o [README](README.md).

## 1. O que o servidor faz?

O back-end recebe requisições HTTP do aplicativo, verifica permissões, aplica
regras e consulta ou grava dados no PostgreSQL/PostGIS do Supabase. Atende
usuários, login, pontos de coleta, agendamentos, homologação, conteúdos,
feedbacks, histórico, impacto ecológico e dashboards.

A entrega usa **Java 21, Spring Boot, Spring MVC, JDBC, PostgreSQL, JWT e bcrypt**.
Os testes usam **JUnit 5, Mockito e MockMvc**. O `pom.xml` define dependências e
compilação; o Maven Wrapper permite executar sem instalar o Maven separadamente.
Os 48 endpoints de negócio mantêm os contratos JSON existentes. A rota `/`
verifica se o servidor HTTP responde.

## 2. Onde ficam os arquivos?

```text
backend/
  pom.xml
  mvnw / mvnw.cmd
  .mvn/wrapper/
  src/main/java/br/com/ecolog/
    EcologApplication.java
    config/
    controller/
    dto/
    exception/
    integration/google/
    mapping/
    model/
    repository/
    security/
    service/
  src/main/resources/
    application.properties
    sql/catalogo.json
    contratos/erros.json
  src/test/java/br/com/ecolog/
  src/test/resources/
```

`src/main` contém a aplicação; `src/test`, os testes e dados fictícios. `target/`
é gerado pelo Maven: não edite código ali. `EcologApplication.main()` carrega a
configuração local e inicia o Spring Boot.

## 3. O que cada camada faz?

| Camada | Arquivos reais | Responsabilidade |
|---|---|---|
| Model | `model/Usuario.java`, `model/Registro.java` | Representa o usuário autenticado e as projeções dos resultados do banco. |
| Repository | `repository/EcologRepository.java` | Carrega SQL, vincula parâmetros, executa JDBC e controla transações. |
| Service | Classes em `service/` | Valida dados, verifica regras e coordena operações e auditoria. |
| Request DTO | `dto/RequestDto.java` | Transporta corpo, parâmetros do caminho e filtros até o Service. |
| Response DTO | `dto/ResponseDto.java` | Transporta o resultado sem acrescentar campos ao JSON. |
| Mapping | `mapping/RegistroMapping.java` | Converte tipos JDBC do `ResultSet` para os dados da aplicação. |
| Controller | Classes em `controller/` | Recebe HTTP, cria DTOs, chama o Service e define status e resposta. |
| Routes | `@RequestMapping` nos Controllers | Declara método e caminho dos endpoints. |

Essa lista organiza responsabilidades; não é a ordem de execução. O fluxo é:

```text
HTTP → rota do Controller → autenticação/permissão → RequestDto
     → OperacaoService → Service responsável → EcologRepository → PostgreSQL
```

Na volta, o Repository usa `RegistroMapping` para construir `Registro`, extrai
seus dados e os entrega ao Service. O Controller envolve o resultado em
`ResponseDto`; o Jackson serializa o corpo como JSON.

## 4. Exemplo completo: enviar um feedback

Considere `POST /api/feedback` com um corpo fictício:

```json
{ "ponto_id": 7, "motivo": "O ponto precisa atualizar os horários de atendimento." }
```

O aplicativo também envia `Authorization: Bearer <token>`.

1. `FeedbackController.criarFeedback()` declara a rota e exige
   `@Perfis({"CIDADAO"})`.
2. O interceptor de `WebConfiguration` chama `AuthService.authenticate()`,
   verifica o JWT e consulta o usuário atual no banco.
3. O Controller cria `new RequestDto(body, params, query)` e recupera o usuário
   do atributo `usuario` da requisição.
4. `OperacaoService.execute("criarFeedback", input, usuario)` encaminha para
   `ConsultaService.feedback()`. Nesta implementação esse método atende feedback;
   não existe uma classe separada chamada `FeedbackService`.
5. O Service exige um ID positivo e motivo entre **10 e 2000 caracteres**.
6. Chama `db.query("feedback.criar", usuario.id(), pontoId, motivo)`.
7. O Repository encontra o SQL no `sql/catalogo.json`, vincula os parâmetros e
   grava em **`public.denuncia`**. Esse nome da tabela foi preservado.
8. O Mapping converte a linha retornada. O Controller responde `201` com
   `mensagem` e `feedback`; ponto inexistente resulta em `404`.

Trecho real da resposta do Controller:

```java
return ResponseEntity.status(201)
    .body(new ResponseDto(
        service.execute("criarFeedback", input,
            (Usuario) request.getAttribute("usuario"))));
```

O autor vem da autenticação. Enviar `usuario_id` no corpo não permite escolher
outra pessoa como autora.

## 5. Model, DTO e Mapping não são a mesma coisa?

**Model representa dados internos.** `Usuario` guarda ID, nome, perfil,
homologação e os dados consultados. `Registro` representa uma projeção SQL:
por exemplo, um ponto com materiais ou um indicador agregado.

**DTO representa comunicação.** A entrada atual é um `record` com três mapas:

```java
public record RequestDto(
    Map<String, Object> body,
    Map<String, String> params,
    Map<String, ?> query) { /* normalização de mapas nulos e acesso aos campos */ }
```

`body` guarda o JSON; `params` guarda valores como `{id}` do caminho; `query`
guarda filtros como `?busca=centro`. `field("motivo")` lê um campo do corpo.
**Criar o DTO não valida os valores**: essa responsabilidade é do Service.

O DTO de saída é:

```java
public record ResponseDto(@JsonValue Object body) {}
```

`@JsonValue` faz o Jackson serializar o conteúdo. Assim, `{"mensagem":"ok"}`
permanece nesse formato, sem virar `{"body":{"mensagem":"ok"}}`.

**Mapping realiza a conversão.** `RegistroMapping.from(ResultSet)` lê as colunas
JDBC e cria `Registro`. Arrays SQL viram listas; JSON/JSONB vira objeto; datas
viram ISO com milissegundos. Decimais e inteiros `int8` mantêm a representação
em string prevista pelo contrato existente.

### Por que usar `record`, `Map` e `Object`?

Um `record` gera construtor, métodos de acesso, igualdade e representação textual
dos componentes. O acesso ao perfil é `usuario.perfil()`, por exemplo.
`Map<String, Object>` associa nomes de campos a valores de tipos diferentes.
`Map` aqui significa **dicionário de dados**, não mapa geográfico.

As consultas existentes retornam projeções diferentes e JOINs. Os DTOs e Models
genéricos preservam esses campos sem exigir uma entidade completa para cada
consulta. A contrapartida é menor verificação de campos pelo compilador:
Services e testes precisam conferir os contratos.

**Hoje não há uma entidade Java por tabela nem DTOs tipados para cada operação.**
Essa é uma evolução possível, mas não deve ser confundida com a implementação
atual. `Usuario` e `Registro` são estruturas de dados; não são entidades JPA.

### O DTO remove automaticamente dados sensíveis?

Não. `ResponseDto` preserva o resultado entregue pelo Service. O SQL e a seleção
de campos definem o que pode sair. `AuthService` seleciona campos públicos e
exclui `senha_hash` das respostas; a consulta do próprio usuário também restringe
os campos. Ao acrescentar colunas, revise resposta e testes.

## 6. Por que separar Service de Controller?

O Controller cuida de HTTP; o Service decide o que é permitido: campos
obrigatórios, datas futuras, vínculos e transições de status. Isso permite
testar regras sem uma requisição HTTP real.

| Service | Responsabilidade atual |
|---|---|
| `OperacaoService` | Encaminha operações e converte conflitos conhecidos do banco em erros públicos. |
| `AuthService` | Cadastro, normalização de e-mail, senha, login e usuário autenticado. |
| `ConsultaService` | Listagens, conteúdos, feedback, histórico, dashboards, consultas de impacto e mapas. |
| `PontoService` | Cadastro/edição de pontos, materiais e ativação pelo gestor. |
| `AgendamentoService` | Criação, listagem, edição, cancelamento, exclusão e transições de status. |
| `AdminService` | Homologação, administração de usuários/pontos e catálogos. |
| `AuditoriaService` | Responsável, ação e estados anterior/novo do histórico. |
| `ImpactoCalculoService` | Cálculo RF06 existente e persistência quando habilitado. |

Os nomes internos como `criarFeedback` são definidos pelos Controllers, não
escolhidos livremente pelo cliente. O encaminhamento concentra os fluxos sem
criar uma classe por endpoint.

### Como o Spring cria essas classes?

`@SpringBootApplication` inicia a aplicação e a descoberta dos componentes.
`@RestController`, `@Service`, `@Repository` e `@Configuration` identificam os
componentes gerenciados pelo Spring. Os construtores declaram dependências e
o Spring fornece as instâncias: isso é **injeção de dependências**.

Por exemplo, `PontoService` recebe o Repository e a auditoria no construtor.
Nos testes, essas dependências podem ser simuladas, sem acesso ao banco.

## 7. Onde está o SQL e por que JDBC?

`src/main/resources/sql/catalogo.json` associa nomes às consultas: por exemplo,
`usuarios.buscarPorId`, `feedback.criar` e `mapas.buscarPontoPublico`. O Service
informa nome e valores; `EcologRepository` executa.

O catálogo usa `$1`, `$2` etc. O Repository converte-os para `?` do JDBC e
vincula os valores com `PreparedStatement`, inclusive parâmetros repetidos.
Os valores não são concatenados ao texto SQL. Materiais viram arrays SQL e
datas viram `Timestamp`.

**Por que JDBC em vez de JPA/Hibernate?** O banco compartilhado já tem consultas
PostGIS, JOINs e bloqueios. JDBC permite preservá-los sem gerar tabelas ou
remapear o esquema. Não há `@Entity` nem geração de banco pelo ORM.

**Por que um Repository central?** Ele concentra conexão, parâmetros, Mapping e
transações. O catálogo organiza SQL por nomes. A contrapartida é que nomes de
consulta e parâmetros são conferidos em execução e nos testes, não por métodos
tipados por entidade. Uma divisão por assunto pode ser feita posteriormente
se a equipe decidir evoluir a organização.

## 8. Como funcionam transações e auditoria?

Editar um ponto e seus materiais ou concluir uma doação com histórico exige
que várias alterações tenham sucesso juntas. O Service coordena com
`db.transaction(...)`, nesta estrutura ilustrativa:

```java
return db.transaction(() -> {
    // Consultas da operação e registro de auditoria.
    // Uma exceção interrompe o fluxo e provoca rollback.
    return resultado;
});
```

`TransactionTemplate` controla a transação. `DataSourceUtils` recupera a conexão
vinculada a ela; consultas e auditoria compartilham essa conexão. Sucesso gera
**commit**; falha gera **rollback**. O Repository libera o uso da conexão ao
terminar. Consultas com `FOR UPDATE` preservam os bloqueios necessários.
`updateCount()` fornece a quantidade de linhas quando a operação precisa dela.

`AuditoriaService` confirma o responsável no banco e registra ação, entidade,
ID, descrição, dados anteriores e novos. Na atualização de status, reutiliza
o responsável já consultado. O histórico não abre transação independente,
para não deixar uma alteração confirmada sem sua auditoria.

## 9. Como JWT, perfis e senhas protegem a API?

O login verifica bcrypt e emite JWT **HS256**, válido por **duas horas**.
`JwtService` verifica assinatura e validade; `JWT_SECRET` vem da configuração
local ou do ambiente, nunca do código-fonte.

O interceptor em `WebConfiguration` interpreta `@Perfis`:

| Declaração | Efeito |
|---|---|
| Sem `@Perfis` | Endpoint público. |
| `@Perfis({})` | Exige autenticação, sem restringir perfil. |
| `@Perfis({"CIDADAO"})` | Exige cidadão autenticado. |
| `@Perfis({"GESTOR"})` | Exige gestor autenticado e homologado. |
| `@Perfis({"ADMINISTRADOR"})` | Exige administrador autenticado e homologado. |

Algumas rotas aceitam vários perfis. Nas rotas com restrição de perfil, usuários
que não são cidadãos precisam estar homologados. O perfil atual é consultado
no banco: o token não mantém uma permissão que foi retirada do usuário.

`SenhaBcrypt` usa o bcrypt do Spring Security com custo **12**, salt e
compatibilidade com hashes existentes, inclusive Unicode. O limite interno de
72 bytes do bcrypt é preservado. Senhas não são gravadas em texto puro nem
devolvidas. O cadastro público permite `CIDADAO` e `GESTOR`, sem criar administradores.
CORS permite o consumo da API, mas não substitui autorização.

## 10. Como erros viram respostas HTTP?

Os Services usam `ApiException` para falhas esperadas. `ApiErrors`, com
`@RestControllerAdvice`, transforma exceções em status e JSON:

| Status | Exemplos |
|---|---|
| `400` | Campos inválidos ou JSON malformado. |
| `401` | Token ausente/inválido/expirado ou login incorreto. |
| `403` | Perfil sem permissão ou homologação necessária. |
| `404` | Registro ou endpoint não encontrado. |
| `409` | Duplicidade ou vínculo que impede exclusão. |
| `422` | Ponto sem coordenadas válidas para mapa. |
| `500` | Falha interna com mensagem pública da operação. |

O formato comum é `{"erro":"mensagem"}`. Alguns conflitos incluem dados
adicionais, como pontos vinculados. Os Controllers definem `mensagemErro`
para falhas inesperadas, sem enviar detalhes de conexão ou SQL ao cliente.

## 11. Como mapas, rotas e Street View funcionam?

`GET /api/pontos` fornece pontos ativos e homologados com coordenadas.
`GET /api/pontos/{id}/mapa` consulta o ponto, valida latitude/longitude e chama
`integration/google/MapsUrlsClient.criarLinks()` para construir links.

O cliente **constrói URLs públicas**, sem chamada HTTP externa nem chave de API
no servidor. `street_view.disponibilidade = "NAO_VERIFICADA"` informa que o
EcoLog não verificou imagens. O provedor apresenta o trajeto e determina a
cobertura; o back-end não calcula distância, duração ou emissões de transporte.

A exibição de marcadores e panoramas dentro da tela pertence ao aplicativo.
Veja [API de mapas e rotas](API-ROTAS-MAPAS.md). Futuras chamadas externas devem
ficar em `integration/`, com timeout, tratamento de erros, controle de limites
e testes simulados. Esses mecanismos futuros ainda não estão implementados.

## 12. O que acontece com o cálculo?

`ImpactoCalculoService` mantém o RF06: peso multiplicado pelos fatores de água
e CO₂ da categoria; água com duas casas decimais e CO₂ com três. Não inventa
fatores nem usa uma API externa de cálculo.

O cálculo automático fica **desligado por padrão**. Quando habilitado por
`IMPACTO_AUTOMATICO_ENABLED=true`, a conclusão exige peso válido e o impacto
é gravado na mesma transação do status e histórico. A reversão da conclusão
remove o impacto associado. Sem fatores válidos, não se gera impacto.

A ativação depende da validação do esquema e dos fatores pela equipe.
Este guia não autoriza executar migração nem alterar o banco. Veja
[INTEGRACAO-RF06.md](INTEGRACAO-RF06.md).

## 13. Como executar e configurar?

No PowerShell, a partir da raiz do repositório:

```powershell
cd '.\código-fonte\backend'
java -version
.\mvnw.cmd spring-boot:run
```

É necessário JDK 21 ou superior. A primeira execução baixa Maven e dependências.
A IDE deve reconhecer `pom.xml` como projeto Maven e usar o JDK. No Linux/macOS,
use `sh mvnw spring-boot:run`. Para parar, pressione `Ctrl+C`.

| Configuração | Uso |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Servidor, porta e banco PostgreSQL. |
| `DB_USER`, `DB_PASSWORD` | Credenciais da conexão PostgreSQL. |
| `JWT_SECRET` | Assinatura e verificação de tokens. |
| `PORT` | Porta HTTP; padrão `3000`. |
| `IMPACTO_AUTOMATICO_ENABLED` | Ativação controlada do RF06; padrão `false`. |

`LocalEnvironment` lê `.env` da pasta de execução na inicialização pelo `main`.
Variáveis do ambiente têm prioridade. Execute o JAR a partir da pasta backend
se quiser usar seu `.env` local. `application.properties` guarda referências
às configurações, sem credenciais. A conexão usa SSL e mantém inferência de
tipos de texto pelo PostgreSQL para compatibilidade com os tipos existentes.
`spring.sql.init.mode=never` desativa a inicialização automática por scripts.

`GET /` retorna `{"mensagem":"API EcoLog funcionando!"}`. Isso confirma HTTP,
mas não acesso ao banco; uma consulta como `/api/pontos` valida a conexão.
O DBeaver é ferramenta de administração: o Java conecta diretamente ao PostgreSQL,
sem passar pelo DBeaver. `.env` é local, ignorado pelo Git e não deve ser compartilhado.

## 14. Como testar e gerar a entrega?

Na pasta backend:

```powershell
.\mvnw.cmd test
.\mvnw.cmd package
java -jar target/ecolog-backend-1.0.0.jar
```

`test` executa a suíte. `package` executa os testes e gera o JAR, que contém a
aplicação e suas dependências para execução com Java.

| Teste | O que verifica |
|---|---|
| `ApiTest` | Inicialização HTTP, 48 rotas e permissões, JWT, bcrypt, cadastro/login, mapa e erros HTTP. |
| `ContratoTest` | 420 cenários de resposta, status, parâmetros SQL e dados de auditoria. |
| `ImpactoTest` | 78 cenários de referência do cálculo RF06. |
| `AgendamentoImpactoTest` | Peso, conclusão, reversão, ausência de fatores e formatos de datas. |
| `RepositoryTest` | Parâmetros JDBC, conversões, arrays, datas, contagem de linhas, commit e rollback. |

Os JSON de `src/test/resources/` são dados fictícios de referência para preservar
contratos, não código executável. Não altere resultados esperados só para fazer
um teste passar: investigue e aprove a diferença primeiro.

Os testes não executam `main`, não carregam `.env` e simulam o banco. Mockito
simula dependências; MockMvc exercita Controllers e configuração HTTP. Também
há inicialização do servidor em porta local aleatória. **Isso não comprova a
execução do SQL no Supabase nem a integração visual do aplicativo.** Esses pontos
ainda precisam de validação no ambiente da equipe.

## 15. Onde alterar cada coisa?

| Necessidade | Onde começar |
|---|---|
| Endpoint novo ou mudança de caminho | Controller, anotação de rota, permissão e contrato. |
| Validação ou regra de negócio | Service responsável. |
| SQL ou JOIN | `sql/catalogo.json` e parâmetros fornecidos pelo Service. |
| Conversão JDBC | `RegistroMapping` e tipos esperados pelo cliente. |
| Campos públicos | Seleção no SQL/Service e DTO; revisar contrato e testes. |
| JWT, senha ou permissão | `security/`, `AuthService` e `WebConfiguration`. |
| Ação administrativa com histórico | `AuditoriaService` na transação da operação. |
| Chamada externa | Cliente em `integration/` e coordenação pelo Service. |
| Impacto ecológico | Alinhar com equipe antes de mudar fórmula, fator ou ativação. |

Para estudar, siga `FeedbackController` → `RequestDto` → `OperacaoService` →
`ConsultaService.feedback()` → `EcologRepository` → `RegistroMapping`.
Depois leia `AuthService` e `WebConfiguration`. Por fim, acompanhe uma transação
em `PontoService` ou `AgendamentoService` e seus testes.

Complementos: [arquitetura](ARQUITETURA.md),
[configuração e mapas](INTEGRACOES-EXTERNAS.md) e [RF06](INTEGRACAO-RF06.md).

## 16. Como ler os comentários do código?

Os arquivos Java de aplicação e de teste possuem explicações antes das linhas,
incluindo imports, anotações, construtores, condições, conversões e chamadas.
Comentários `//` explicam a instrução seguinte; blocos `/** ... */` também
fornecem documentação para consulta pela IDE. Eles não são executados pelo Java.

O `pom.xml`, `application.properties`, `.gitignore` e as propriedades do Maven
Wrapper explicam as configurações junto aos valores. `mvnw` e `mvnw.cmd` são
scripts oficiais gerados do Wrapper: localizam ou baixam o Maven e encaminham
os argumentos. As regras do EcoLog começam em `EcologApplication`, não nesses scripts.

JSON é um formato de dados e não aceita comentários. O catálogo executado foi
mantido intacto; sua cópia explicada está em
[CONSULTAS-COMENTADAS.md](src/main/resources/sql/CONSULTAS-COMENTADAS.md).
As referências JSON dos testes guardam apenas dados fictícios e resultados esperados.

| Termo | Significado na leitura do código |
|---|---|
| `package` / `import` | Organiza a classe em um pacote e permite usar tipos de outros pacotes. |
| `public` / `private` | Define se um membro pode ser acessado de fora da classe ou somente dentro dela. |
| `static` / `final` | Membro da classe sem exigir instância / referência que não pode ser reatribuída. `final` não torna todo objeto imutável. |
| Construtor / injeção | Construção de uma instância / fornecimento de dependências pelo Spring. |
| `var` / cast | Tipo inferido pelo compilador / conversão explícita para outro tipo. |
| Genéricos `<...>` | Expressam os tipos contidos em coleções, como `Map<String, Object>`. |
| `null` / `NaN` | Ausência de referência / resultado numérico inválido, rejeitado pelas validações correspondentes. |
| `instanceof` | Confere o tipo; pode também dar um nome ao valor que passou na verificação. |
| `&&` / `\|\|` / `!` | E lógico / OU lógico / negação. As verificações podem parar quando o resultado já está definido. |
| `condicao ? a : b` | Operador ternário: escolhe `a` se a condição for verdadeira e `b` caso contrário. |
| Lambda `->` / stream | Função passada como valor / sequência de operações para filtrar, transformar ou coletar elementos. |
| `throw` / `catch` / `finally` | Lança uma falha / trata a falha / executa limpeza mesmo quando ocorre falha. |
| Try-with-resources | Fecha automaticamente recursos como comandos e resultados JDBC. |
| Pool / transação | Conjunto reutilizável de conexões / grupo de operações confirmadas ou desfeitas juntas. |
| `PreparedStatement` / `ResultSet` | Comando SQL com valores vinculados / linhas e colunas retornadas pelo banco. |
| SQLSTATE | Código do erro PostgreSQL, como `23503` para vínculo e `23505` para duplicidade. |
| Base64 / assinatura / hash | Representação de bytes / verificação de integridade / transformação usada para proteger senhas. Não são sinônimos. |
| Mock / asserção | Dependência simulada / verificação que faz um teste falhar quando o resultado é diferente do esperado. |

Leia a explicação junto da expressão: os detalhes do filtro, os campos SQL e os
argumentos continuam sendo parte do contrato. Comentários de estudo não substituem
a revisão dos testes ao modificar uma regra.
