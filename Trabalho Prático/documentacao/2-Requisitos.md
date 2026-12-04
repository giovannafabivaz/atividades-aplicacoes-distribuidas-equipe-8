# 2 Requisitos

Este capítulo descreve os requisitos mapeados para a construção da solução arquitetural do EcoLog, divididos em funcionais e não funcionais, além de definir os atores, histórias de usuário e restrições tecnológicas que guiarão o desenvolvimento do sistema.

## 2.1 Lista de Atores

Os perfis de usuários mapeados para operarem e interagirem com o ecossistema EcoLog são:

* **Cidadão / Doador:** Morador de Nova Lima, usuário de dispositivos móveis, cuja principal meta é realizar entregas e descartes de forma ágil e segura, solucionando a falta de clareza sobre onde e como destinar os materiais.
* **Gestor da Entidade (Cooperativa, Asilo, Igreja, Brechó):** Coordenador ou voluntário responsável pelo acolhimento físico dos materiais. Atua no controle da capacidade de recebimento da instituição e na atração de itens adequados para suas demandas.
* **Administrador da Plataforma:** Equipe técnica de alunos e curadores do projeto na PUC Minas, responsável por auditar denúncias, homologar cadastros e assegurar a integridade e confiabilidade da base de dados do sistema.

## 2.2 Lista de Funcionalidades

As principais funcionalidades a serem atendidas no projeto, alinhadas à visão de negócio e necessidades dos parceiros, incluem:

* Cadastrar e homologar novos pontos de coleta (cooperativas, asilos, igrejas e brechós sociais) e usuários individuais.
* Exibir um mapa interativo com georreferenciamento e filtros espaciais por categoria de material (eletrônicos, óleo vegetal, agasalhos, móveis, etc.).
* Buscar por localização, instituições específicas e termos-chave.
* Agendar a entrega ou o recolhimento de itens volumosos diretamente com o gestor da entidade.
* Disponibilizar um feed educativo e informativo contendo guias de triagem, higienização e embalagem de resíduos.
* Calcular e exibir uma estimativa do impacto ecológico individual gerado pelas ações do usuário, como água preservada e CO₂ evitado (calculado pelo back-end a partir de fatores por categoria de material).
* Gerar dashboards de gestão com informações sobre pontos de coletas e entidades com maior demanda.

## 2.3 Requisitos Funcionais

A tabela a seguir enumera os requisitos funcionais previstos para a aplicação, classificados por nível de dificuldade técnica e prioridade para o escopo do projeto.

| ID | Descrição Resumida | Dificuldade <br> (B/M/A)* | Prioridade <br> (B/M/A)* |
| -- | ------------------ | -------------------- | ------------------- |
| RF01 | O sistema deve permitir o cadastro e homologação de novos pontos de coleta e de usuários individuais. | M | A |
| RF02 | O sistema deve permitir que o usuário faça buscas por localização, instituições específicas e termos-chave. | M | A |
| RF03 | O sistema deve exibir um mapa interativo com georreferenciamento e filtros espaciais por categoria de material. | A | A |
| RF04 | O sistema deve permitir que os cidadãos agendem a entrega ou o recolhimento de itens volumosos com o gestor da entidade. | M | M |
| RF05 | O sistema deve disponibilizar um feed informativo com diretrizes de triagem, higienização e embalagem de resíduos. | B | M |
| RF06 | O sistema deve calcular e exibir uma estimativa do impacto ecológico individual (água preservada, CO₂ evitado) a partir de cálculos encontrados via pesquisas. | A | M |
| RF07 | O sistema deve exibir dashboards com informações sobre pontos de coleta e instituições com maior demanda. | M | B |

*\*B=Baixa, M=Média, A=Alta.*

## 2.4 Requisitos Não Funcionais

A tabela a seguir apresenta os requisitos não funcionais que possuem impacto direto na definição da arquitetura do software.

| ID | Descrição Resumida | Prioridade <br> (B/M/A)* |
| -- | ------------------ | ------------------------ |
| RNF01 | A aplicação deve ser um ecossistema mobile, garantindo interfaces responsivas e diretrizes de acessibilidade (UI/UX) para smartphones. | A |
| RNF02 | O sistema deve operar em arquitetura na nuvem (Cloud) para garantir disponibilidade e escalabilidade. | A |
| RNF03 | O banco de dados deve ser otimizado para consultas georreferenciadas (dados espaciais). | A |

*\*B=Baixa, M=Média, A=Alta.*

## 2.5 Descrição Resumida das Histórias de Usuários

A modelagem dos requisitos funcionais sob a perspectiva das necessidades dos atores é apresentada no formato de Histórias de Usuário:

| EU, <br> COMO... <br> PAPEL |  QUERO/PRECISO... <br> FUNCIONALIDADE | PARA... <br> MOTIVO/VALOR |
| ---- | ---- | ---- |
| Cidadão (Doador) | conseguir encontrar e visualizar um mapa interativo com filtros espaciais por categoria de material | encontrar facilmente os pontos de descarte corretos para os resíduos e donativos que possuo. |
| Gestor da Entidade | publicar demandas emergenciais e gerenciar agendamentos | controlar a capacidade do meu estabelecimento e receber os itens selecionados de forma organizada. |
| Administrador da Plataforma | homologar cadastros e analisar denúncias de dados incorretos no mapa | assegurar a integridade, atualização e a confiabilidade da base de dados do ecossistema. |
| Cidadão (Doador) | visualizar minha estimativa de impacto ecológico individual em um histórico | acompanhar a quantidade de água preservada e de emissões de CO₂ evitadas geradas pelas minhas doações. |

## 2.6 Restrições Arquiteturais

As premissas e limitações técnicas obrigatórias que condicionam a construção e implementação do EcoLog incluem:
* O front-end da aplicação voltada aos cidadãos deverá ser construído estritamente para o ambiente mobile (smartphones).
* O armazenamento dos dados e os serviços de back-end devem obrigatoriamente ser hospedados em infraestrutura de nuvem (Cloud Computing).
* O banco de dados selecionado deve possuir suporte nativo ou extensões apropriadas para tratar consultas espaciais/georreferenciadas.

## 2.7 Mecanismos Arquiteturais 

A tabela a seguir apresenta os padrões tecnológicos e as ferramentas propostas para compor a arquitetura do software, passando pelas fases de análise, design e implementação.

| Análise | Design | Implementação | 
|--- | --- | --- |
| Persistência de Dados | Banco de Dados Relacional com Extensão Espacial | PostgreSQL com extensão PostGIS (banco local, administrado pelo DBeaver) |
| Front-end | Framework Mobile Cross-platform | React Native com Expo Router e TypeScript |
| Back-end | Web API baseada em padrão RESTful | Node.js com framework Express e TypeScript |
| Autenticação | Autenticação sem estado | JWT (HS256) e senhas com bcrypt |
| Integração (Geolocalização) | Links de mapa, rota e Street View | Google Maps URLs (sem chave de API) |
| Documentação da API | Contrato da API REST | OpenAPI 3 (`openapi.yaml`) |
| Teste de Software | Automação de testes unitários e de integração | Jest e Supertest |
| Deploy (Hospedagem) | Plataforma de Nuvem (PaaS / IaaS) | Ambiente local de desenvolvimento (API, front-end e banco no mesmo computador); front-end web preparado para a Vercel (`vercel.json`) |
