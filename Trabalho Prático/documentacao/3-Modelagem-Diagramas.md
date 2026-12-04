# 3 - Modelagem e diagramas arquiteturais
## 3.1 Nível 0: Visão Geral da Solução
A Figura 1 ilustra a arquitetura lógica da solução através do padrão em camadas, estabelecendo a separação de responsabilidades e o fluxo de comunicação do sistema. O modelo organiza a interação a partir dos pontos de contacto da interface, que encaminham os pedidos para o núcleo central de processamento e regras de negócio. Por sua vez, este nível intermédio coordena tanto o armazenamento estruturado e espacial na base de dados relacional como a troca de dados com serviços e fornecedores externos.

<p align="center">
  <img src="./imagem/VisãoGeralSolução.drawio.png" alt="Diagrama de Contexto"> <br>
  Figura 1: Visão Geral da Solução (elaborado pela equipe)

</p>

## 3.1.1 Nível 1: Diagrama de Contexto
A Figura 2 apresenta o Diagrama de Contexto do EcoLog, destacando os principais atores e sistemas externos que interagem com a plataforma. O sistema é utilizado pelo Cidadão/Doador, pelo Gestor da Entidade e pelo Administrador da Plataforma, cada um desempenhando funções específicas. Além disso, o EcoLog integra-se a serviços externos de mapas e geolocalização e de cálculo de impacto ecológico, necessários para oferecer recursos de localização e estimativas dos benefícios ambientais gerados pelas ações dos usuários.

<p align="center">
  <img width="1356" height="535" alt="image" src="https://github.com/user-attachments/assets/11b7e79a-139b-4909-b7fc-24dc24183d1a" />
  Figura 2: Diagrama de Contexto  (elaborado pela equipe)
</p>

## 3.2 Nível 2: Diagrama de Contêiner
A Figura 3 apresenta um Diagrama de Contêiner com os principais componentes do EcoLog e como suas responsabilidades são distribuídas. O Aplicativo Mobile, desenvolvido em React Native, permite ao cidadão consultar o mapa, visualizar pontos de coleta, realizar agendamentos e acompanhar seu impacto ambiental. A Retaguarda Administrativa é utilizada para o gerenciamento da plataforma, incluindo a moderação, a homologação de pontos e a gestão administrativa.

A API/Backend, desenvolvida com Node.js e Express, é responsável pelas regras de negócio, pelo processamento das requisições e pelo gerenciamento dos dados. Ela também realiza a integração com o banco de dados e com os serviços necessários para o cálculo do impacto ambiental. O Banco de Dados, utilizando PostgreSQL com a extensão PostGIS, armazena dados de usuários, pontos de coleta, categorias de resíduos, agendamentos, triagem, impacto e reportes.

O Aplicativo Mobile e a Retaguarda Administrativa se comunicam com a API/Backend por meio de REST, utilizando JSON via HTTPS. O Backend também se comunica com a Google Maps API ou Mapbox para disponibilizar mapas, geolocalização e rotas. O acesso ao banco PostgreSQL com PostGIS é realizado pela API/Backend utilizando TCP na porta 5432 e SQL.

A API de Impacto Ecológico é responsável pelo cálculo do impacto ambiental, incluindo as estimativas de CO₂ evitado e água preservada, além do processamento dos dados ambientais e da classificação do impacto. A comunicação entre o Backend e essa API ocorre por meio de REST, utilizando JSON via HTTPS.

<p align="center">
  <img width="1152" height="1292" alt="image" src="https://github.com/user-attachments/assets/2e6e1b4b-8235-462f-a01d-3b9caeda9d1f" />
</p>

<p align="center">
  Figura 3: Diagrama de Contêiner (elaborado pela equipe)
</p>

## 3.3 Nível 3: Diagrama de Componentes
A Figura 4 detalha o interior do contêiner API/Backend, desenvolvido com Node.js e Express. Os componentes seguem uma arquitetura em camadas, organizada no estilo Controller–Service–Repository e exposta por meio de uma API REST. Os *Controllers* recebem as requisições do Aplicativo Mobile e da Retaguarda Administrativa, os *Services* concentram as regras de negócio, e os *Repositories* e *Adapters* isolam o acesso ao banco de dados e aos serviços externos. Essa separação facilita a manutenção e permite trocar o fornecedor de mapas (Google Maps ou Mapbox) sem alterar as regras de negócio.

**Estilos e padrões arquiteturais utilizados:** arquitetura em camadas; API REST com comunicação HTTPS; autenticação stateless com JWT; padrão *Repository* para o acesso a dados; padrão *Adapter* para a integração com APIs externas.

### Componentes e responsabilidades

| Componente | Responsabilidade | Tecnologia | Origem |
|---|---|---|---|
| Auth Middleware | Valida o JWT e o perfil de acesso (cidadão, gestor ou administrador) nas rotas protegidas. | Express (middleware) | Desenvolvido |
| Auth Controller | Recebe as requisições de login e cadastro de usuários. | Express | Desenvolvido |
| Auth Service | Regras de autenticação e geração/validação dos tokens JWT. | Módulo Node.js | Desenvolvido |
| Ponto de Coleta Controller | Listagem, busca, filtros e credenciamento de pontos de coleta. | Express | Desenvolvido |
| Geospatial Service | Busca por raio de distância e filtros espaciais por categoria de material. | Módulo Node.js | Desenvolvido |
| Maps Adapter | Encapsula a comunicação com a API de Mapas e Geolocalização (geocodificação e rotas). | Axios | Desenvolvido (sobre biblioteca reutilizada) |
| Agendamento Controller | Solicitação, reagendamento e cancelamento de agendamentos. | Express | Desenvolvido |
| Agendamento Service | Ciclo de vida do agendamento e vínculo com o ponto de coleta. | Módulo Node.js | Desenvolvido |
| Triagem Controller | Registro de triagem e pesagem pelo gestor e consulta das métricas de impacto. | Express | Desenvolvido |
| Impacto Service | Calcula a água preservada e o CO₂ evitado e credita o resultado ao histórico do doador. | Módulo Node.js | Desenvolvido |
| Impacto Adapter | Consulta os coeficientes ambientais na API de Impacto Ecológico. | Axios | Desenvolvido (sobre biblioteca reutilizada) |
| Demandas/Denúncias/Admin Controller | Demandas de arrecadação, denúncias de pontos, homologação e moderação. | Express | Desenvolvido |
| Moderação Service | Regras de demandas, denúncias e homologação de pontos. | Módulo Node.js | Desenvolvido |
| EcoLog Repositories | Acesso a dados via ORM, com consultas espaciais nativas (PostGIS) quando necessário. | ORM | Desenvolvido (sobre ORM reutilizado) |
| Banco de Dados | Armazena usuários, pontos de coleta, categorias, agendamentos, impacto e denúncias. | PostgreSQL + PostGIS | Reutilizado (código aberto) |
| API de Mapas e Geolocalização | Fornece mapas, geolocalização e rotas. | Google Maps ou Mapbox | Externo (serviço de terceiros) |
| API de Impacto Ecológico | Fornece os coeficientes para estimar água preservada e CO₂ evitado. | API externa | Externo (serviço de terceiros) |

Os componentes reutilizados são o Express, o Axios, o ORM, o PostgreSQL com a extensão PostGIS e as bibliotecas de JWT. Os serviços externos de mapas e de impacto ecológico são consumidos por API e não são desenvolvidos pela equipe. Todos os *Controllers*, *Services*, *Adapters* e *Repositories* são desenvolvidos pela equipe.

<p align="center">
  <img src="./imagem/diagrama_componentes_C4.png" alt="Diagrama de Componentes"> <br>
  Figura 4: Diagrama de Componentes (elaborado pela equipe)
</p>

## 3.4 Nível 4: Código
A Figura 5 apresenta o Diagrama de Entidade-Relacionamento do EcoLog. A entidade USUARIO centraliza os três perfis do sistema (cidadão, gestor e administrador), diferenciados pelo campo tipo_perfil. PONTO_COLETA representa as instituições cadastradas, com o atributo geolocalizacao fazendo com que o mapa e as buscas por proximidade possam ser possiveis, sua relação N:M com CATEGORIA_MATERIAL é resolvida pela entidade associativa PONTO_CATEGORIA. AGENDAMENTO registra as solicitações de entrega/recolhimento feitas pelo cidadão e pode gerar um registro em IMPACTO_ECOLOGICO, com o histórico de água preservada e CO₂ evitado, calculados pelo back-end a partir do peso registrado e dos fatores da categoria de material. DENUNCIA conecta o usuário denunciante, o ponto denunciado e o administrador responsável pela análise, garantindo a moderação da base. CONTEUDO_EDUCATIVO armazena os guias educativos vinculados a cada categoria de material.

<p align="center">
<img width="900" height="593" alt="image" src="./imagem/diagrama_ER.png" /><br>
Figura 5 - Entidade/Relacionamentos (elaborado pela equipe)
</p>

## 3.5 Arquitetura implementada

Os diagramas das seções 3.1 a 3.3 registram a arquitetura planejada. A implementação final manteve a organização em camadas, a API REST com JSON e a autenticação sem estado com JWT, com as diferenças descritas a seguir.

**Back-end.** A API foi implementada em Node.js com Express e TypeScript em modo `strict`, organizada nas seguintes camadas:

| Camada | Pasta | Responsabilidade |
|---|---|---|
| Rotas | `src/routes/` | Tabela declarativa por recurso: método HTTP, caminho, perfis autorizados e status de sucesso. Substitui os *Controllers* previstos. |
| Adaptador HTTP | `src/http/` | Converte cada rota em um *handler* Express: valida o JWT, o perfil e a homologação, lê o corpo JSON e traduz erros do banco (duplicidade e vínculo) em 409. Cumpre o papel do *Auth Middleware*. |
| Serviços | `src/services/` | Regras de negócio de agendamentos, pontos de coleta, administração, conteúdos educativos, auditoria e impacto ecológico. |
| Repositório | `src/db/` | Acesso ao PostgreSQL com o driver `pg` e um catálogo de consultas SQL (`catalogo.json`), com transações. Não foi usado ORM. |
| Segurança e integrações | `src/security/`, `src/integration/` | Emissão e validação do JWT, hash de senhas com bcrypt e geração dos links do Google Maps. |

**Diferenças em relação aos diagramas:**

* **Impacto ecológico:** não há API externa. O cálculo é feito pelo próprio back-end (`src/services/impacto.ts`), multiplicando o peso registrado na conclusão da doação pelos fatores de água, CO₂ e energia de cada categoria de material, armazenados no banco.
* **Mapas:** o back-end não consome a API do Google Maps nem a do Mapbox. Ele gera links públicos do Google Maps (mapa, rota e Street View), que não exigem chave de API. A rota é calculada pelo Google ao abrir o link.
* **Acesso a dados:** em vez de ORM, as consultas SQL ficam centralizadas no catálogo e são executadas com parâmetros posicionais, o que evita injeção de SQL.
* **Recursos REST:** usuários, pontos de coleta, agendamentos (com o sub-recurso de propostas de nova data), conteúdos educativos, denúncias, tipos de entidade e categorias de material. O contrato completo está em `código-fonte/backend/openapi.yaml`.

<!--Aqui vocês devem apresentar cada componente para mostrar como ele é implementado como código; serve também para explicar a arquitetura. Pode-se utilizar um diagrama de classe UML, um diagrama de Entidade/Relacionamentos (figura 5), tabelas do banco de dados, estrutura de um JSON, estrutura de classes de código, etc. 

Este modelo pode ser essencial caso a arquitetura utilize uma solução de banco de dados – SQL, distribuído ou NoSQL.

<p align="center">
  <img src="./images/diagrama_ER.png" alt="Diagrama de Entidade Relacionamento" width="600"> <br>
  Figura 5 – Diagrama de Entidade Relacionamento (ER) - exemplo. (Fonte Prof. Pedro Alves)
</p>

Acrescentem uma breve descrição sobre o diagrama apresentado na Figura 5, descrevendo as entidades que compõem o sistema.
-->
