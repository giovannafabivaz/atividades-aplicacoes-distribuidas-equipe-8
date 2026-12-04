# 5 Conclusão

Este capítulo apresenta a conclusão do trabalho desenvolvido no âmbito da disciplina Trabalho Interdisciplinar: Aplicações para Sustentabilidade (TIS) do curso de Sistemas de Informação da Pontifícia Universidade Católica de Minas Gerais (PUC Minas), retomando o objetivo geral e os objetivos específicos do projeto **EcoLog**, sintetizando os resultados obtidos no formato de *Minimum Viable Product* (MVP), avaliando o atendimento aos objetivos propostos e consolidando as restrições, limitações e perspectivas futuras da aplicação.

## 5.1 Retomada do Objetivo Geral

O **Objetivo Geral** do projeto consiste em desenvolver um ecossistema de software integrado no ambiente mobile, a fim de mapear pontos de acolhimento, coleta e descarte sustentável, orquestrar fluxos de triagem e demandas de doação entre cidadãos e instituições, fornecendo rastreabilidade prática de impacto socioambiental para a comunidade de Nova Lima, em alinhamento direto aos Objetivos de Desenvolvimento Sustentável (ODS) da Agenda 2030 da ONU (ODS 11, 12 e 13 e, de forma secundária, o ODS 6).

No que tange aos desdobramentos dessa meta, os **objetivos específicos** contemplam:

* Catalogar e georreferenciar ecopontos, cooperativas de triagem, asilos, igrejas, brechós sociais e ONGs atuantes em Nova Lima, discriminando localização, horários de atendimento, regras de entrega e tipologias de materiais aceitos;
* Desenvolver módulos de consulta e filtragem espacial por categoria de descarte e donativo, viabilizando a identificação de pontos de entrega por proximidade e a integração de rotas urbanas;
* Implementar uma seção informativa e comunitária com guias passo a passo de triagem, higienização e embalagem de resíduos, combinada a uma estimativa parametrizada de impacto ecológico individual;
* Criar um módulo para atualização de demandas pelas entidades gestoras e instituições, permitindo o envio de alertas de alta demanda e a administração de agendamentos; e
* Projetar interfaces gráficas acessíveis e responsivas (UI/UX) para dispositivos móveis, assegurando usabilidade fluida e navegação intuitiva para os diferentes perfis de cidadãos de Nova Lima.

## 5.2 Síntese do que foi Feito

Para atender aos perfis mapeados — **Cidadão / Doador**, **Gestor da Entidade (Cooperativa, Asilo, Igreja, Brechó)** e **Administrador da Plataforma** — e aos requisitos funcionais (RF01 a RF07) e não funcionais (RNF01 a RNF03), foram desenvolvidos e avaliados os seguintes componentes e artefatos:

* **Modelagem e Arquitetura da Solução:** Elaboração dos diagramas arquiteturais em camadas (Visão Geral da Solução, Diagrama de Contexto, Diagrama de Contêiner, Diagrama de Componentes C4 e Diagrama de Entidade-Relacionamento), estruturando o padrão *Controller–Service–Repository* com API REST, comunicação JSON via HTTPS e autenticação *stateless* com JWT.
* **Front-end e Back-end:** Construção do front-end em **React Native com Expo Router e TypeScript**, publicado na **Vercel** (versão web), e da **API REST**, hospedada no **Render** na versão avaliada em novembro. Na versão final, o back-end foi reescrito em **Node.js + Express + TypeScript** (`strict`), mantendo o banco relacional com suporte a consultas georreferenciadas (**PostgreSQL** com PostGIS, no Supabase), autenticação sem estado com JWT e contrato documentado em OpenAPI.
* **CRUDs completos:** usuários, pontos de coleta, agendamentos, tipos de entidade, categorias de material e conteúdos educativos, com as quatro operações na API e nas telas, além de uma tela **Sobre** com os ODS e os conteúdos educativos para o cidadão.
* **Fluxos Principais Implementados:**
  * Cadastro e login de usuários com bloqueio de campos vazios, senha incorreta, e-mail inválido e cadastro duplicado;
  * Mapa interativo com carregamento de marcadores de ecopontos, ONGs e pontos de doação, filtros por categoria/material e busca por localização em Belo Horizonte e Nova Lima;
  * Criação de agendamentos de entrega voluntária e recolhimento domiciliar (com validação de endereço em Nova Lima), além de cancelamento e exclusão com persistência após recarregar;
  * Visualização de agendamentos recebidos pelo gestor, aprovação de agendamentos nos pontos do próprio gestor e fluxo de conclusão de triagem;
  * Painel administrativo (/admin) com cadastro, homologação, edição e exclusão de pontos de coleta, gestão e homologação de usuários, painel global de doações e auditoria com registros de data e hora consultáveis por perfil e por busca textual;
  * Execução de **54 testes automatizados do back-end** (54 de 54 aprovados) e de baterias de testes manuais em 24 e 25/11/2026 em seis frentes de avaliação; na versão final, a suíte do back-end tem **146 testes** aprovados.

## 5.3 Os Objetivos Foram Alcançados?

 **Parcialmente** (solução validada no estágio de *Minimum Viable Product* — MVP — nos fluxos principais, mas ainda não plenamente concluída para operação integral em produção).

**Justificativa:**

* **Aspectos atendidos (Status Positivo):** O EcoLog sustenta os fluxos principais do produto — cadastro e login, consulta ao mapa, agendamento de descarte, aprovação pelo gestor, cadastro e homologação de pontos e administração de usuários —, sem ocorrência de erros 500 de servidor, sem exposição de senhas, hashes ou tokens nas respostas da API, com trilha de auditoria funcional e com os 54 testes automatizados do back-end aprovados.
* **Aspectos parcialmente atendidos ou com falha (Justificativa para o alcance parcial):** Os testes executados em 24 e 25/11/2026 no ambiente publicado evidenciaram limitações relevantes ao utilizar o sistema com dados e perfis reais:
  * **Edição de perfil e indicadores de impacto:** Nenhuma alteração de nome ou telefone é salva (405 Method Not Allowed em PUT e PATCH em /api/usuarios/me), e os indicadores de impacto apresentam inconsistências entre telas e testes (ex.: 12 kg de óleo gerando 2.400 L de água preservada na prévia do gestor e 12.000 L para o doador; outra triagem somando 2.000 L onde se esperavam 400 L; energia em kWh ausente na triagem e zerada para o cidadão; aba Perfil exibindo tudo zerado, sem pontos creditados e contabilizando agendamentos pendentes como coletas);
  * **Operação do gestor:** Embora a aprovação em ponto próprio funcione, *"Sugerir Nova Data"* não executa nenhuma ação, a recusa com justificativa não é gravada, o painel lista agendamentos de outros pontos com nomes de doadores (15 dos 18 do sistema) e o registro de triagem exibe erro (404) mesmo quando a conclusão é gravada;
  * **Responsividade, feedback e segurança:** As telas Início, Explorar, Agenda, Perfil e Cadastro do aplicativo do cidadão geram rolagem horizontal (excesso de 38 px em 320 x 568 px e de 3 px em 390 x 844 px); /agendamento/novo abre sem login; há função de login "Dev Admin" com dev-bypass-token no código publicado; o cadastro aceita CPF com dígitos verificadores inválidos; faltam cabeçalhos de segurança adicionais; a rota inexistente expõe /_sitemap; e a interface nem sempre reflete a resposta do servidor, exibindo textos crus do Axios;
  * **Correções posteriores:** A maior parte das falhas acima (edição de perfil, recusa e sugestão de nova data, filtro do painel do gestor, cálculo único do impacto, rotas protegidas, `dev-bypass-token`, validação de CPF e rolagem horizontal) foi corrigida no código após os testes, conforme a seção 4.10. Como essas correções ainda não foram retestadas em um ambiente publicado, a avaliação de alcance parcial foi mantida;
  * **Feedback do cliente/parceiro:** Conforme apontado na estrutura de conclusão da documentação, o registro formal do feedback recebido do cliente/parceiro ainda constitui etapa essencial de validação final do MVP junto às entidades locais.

## 5.4 Restrições e Limitações

### 5.4.1 Restrições Arquiteturais e de Escopo

Conforme estabelecido na seção **2.6 Restrições Arquiteturais** e no escopo extensionista do projeto:

* O front-end da aplicação voltada aos cidadãos deve ser construído estritamente para o ambiente mobile (smartphones);
* O armazenamento dos dados e os serviços de back-end devem obrigatoriamente ser hospedados em infraestrutura de nuvem (*Cloud Computing*);
* O banco de dados selecionado deve possuir suporte nativo ou extensões apropriadas para tratar consultas espaciais/georreferenciadas;
* O recorte operacional e extensionista restringe-se às entidades socioambientais e assistenciais do município de Nova Lima dentro do cronograma acadêmico da disciplina.

### 5.4.2 Limitações Identificadas nos Testes e na Operação

* **Conflito de horários e seleção de datas:** O sistema aceita vários agendamentos para o mesmo local e horário, sem controle de disponibilidade, e a data só pode ser escolhida entre atalhos fixos, sem calendário dinâmico. *Atualização: o back-end passou a recusar horário já reservado no mesmo ponto (409); o calendário dinâmico continua como melhoria futura;*
* **Escalabilidade das listagens:** Usuários, doações e registros de auditoria são carregados por completo, sem paginação no servidor, o que tende a aumentar o tempo de carregamento e o consumo de memória no front-end com o crescimento da base. *Atualização: a API passou a oferecer paginação no servidor para essas três listagens;*
* **Exclusão física e rigidez cadastral:** A exclusão é física (DELETE), sem exclusão lógica (*soft delete*), não há opção de desativar contas ou pontos com histórico, não é possível alterar o papel de um usuário pelo administrador, não existe tela de edição de perfil institucional na área do gestor e as coordenadas geográficas no cadastro de pontos são digitadas à mão, com risco de erro;
* **Cobertura de testes e pendências de medição:** Os 54 testes automatizados do back-end não cobrem a ausência das rotas de atualização de perfil e de registro de triagem, encontradas apenas nos testes manuais (*atualização: a suíte atual, com 146 testes, cobre a atualização de perfil e a conclusão com registro de impacto, que substituiu a rota de triagem*); além disso, permanecem pendentes a medição do tempo de resposta após inatividade (*cold start* no Render), a validação nos aplicativos nativos Android e iOS e a investigação da divergência no encerramento da sessão do cidadão após atualizar a página (F5).

## 5.5 Futuro da Aplicação

*Atualização (dezembro de 2026): das correções listadas a seguir, as de prioridade alta e grande parte das de prioridade média e baixa já foram implementadas no código; a seção 4.10 detalha cada uma. Elas permanecem aqui porque ainda precisam ser retestadas em ambiente publicado.*

Com base nas **correções prioritárias consolidadas** e nas **sugestões de melhoria** levantadas na avaliação crítica dos resultados, a evolução futura do EcoLog organiza-se nas seguintes frentes:

* **Correções de Prioridade Alta (Estabilização do MVP):**
  * Redirecionar ao login quem acessar /agendamento/novo sem sessão e remover a função dev-bypass-token do login;
  * Implementar a atualização de perfil (PUT ou PATCH em /api/usuarios/me) aplicando CORS também às respostas de erro;
  * Fazer funcionar a recusa com justificativa e a sugestão de nova data pelo gestor, filtrar o painel do gestor pelos pontos que ele administra e remover ou corrigir a chamada ao endpoint inexistente da triagem (registrar);
  * Atualizar status e mensagens na interface apenas após resposta 2xx do servidor, exibindo o campo erro devolvido pela API em caso de falha;
  * Unificar o cálculo dos indicadores (água, CO2, energia e pontos) em uma única fonte, creditar pontos na triagem e contabilizar como coleta apenas agendamentos concluídos.
* **Correções de Prioridade Média e Baixa (Segurança, Desempenho e Acabamento):**
  * Investigar o encerramento da sessão do cidadão ao atualizar a página (F5), confirmar o perfil com o servidor (/usuarios/me) ao abrir áreas restritas e detectar troca de sessão entre abas;
  * Corrigir a rolagem horizontal do aplicativo do cidadão em telas de 320 px e 390 px;
  * Impedir ou controlar agendamentos simultâneos no mesmo local e horário, validar CPF no front e no back-end, garantir a posse do agendamento em cancelar/apagar e rejeitar datas passadas;
  * Paginar no servidor as listagens de usuários, doações e auditoria;
  * Criar página 404 própria em português e redirecionar /_sitemap para o início, adicionar cabeçalhos de segurança no vercel.json, limitar o tamanho dos campos de texto, padronizar textos/datas e remover contas e agendamentos de teste do ambiente publicado.
* **Evolução Funcional e Consolidação Extensionista:**
  * Implantar agendamento com calendário de disponibilidade, card de agendamento expansível, telas padronizadas de acesso restrito e de cadastro em análise, tela de perfil do gestor, campo de busca no painel do gestor, alteração de papel de usuário, desativação/exclusão lógica (*soft delete*), geocodificação automática a partir do endereço ou CEP e modal próprio de confirmação;
  * Concluir a validação em dispositivos nativos Android e iOS, medir a latência de *cold start* e incorporar o feedback formal das instituições parceiras de Nova Lima na consolidação final do projeto.
