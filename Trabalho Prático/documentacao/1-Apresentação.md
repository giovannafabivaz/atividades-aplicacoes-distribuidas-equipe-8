# 1 Apresentação

A gestão e organização de fluxos de destinação de resíduos sólidos e o acolhimento de donativos são fundamentais para garantir a sustentabilidade ambiental e o suporte assistencial em centros urbanos. Ademais, a relevância de projetos que estimulem a sustentabilidade ambiental ultrapassa a simples coleta de materiais, sendo uma frente estrutural de saneamento preventivo, proteção de recursos hídricos e assistência a populações em situação de carência e vulnerabilidade. 

Assim, este trabalho se insere no âmbito da disciplina Trabalho Interdisciplinar: Aplicações para Sustentabilidade (TIS) do curso de Sistemas de Informação da Pontifícia Universidade Católica de Minas Gerais (PUC Minas), aplicando conceitos de modelagem de processos de negócio (BPMN), engenharia de software e análise de requisitos para construir uma solução extensionista prática, orientada a gerar impacto socioambiental real em Nova Lima e alinhada aos Objetivos de Desenvolvimento Sustentável (ODS) da Agenda 2030 da ONU. A partir dessa premissa, foi idealizado o EcoLog, um ecossistema Mobile projetado para aproximar os cidadãos das redes locais de descarte consciente, doação e reciclagem, promovendo a reutilização de materiais e estruturando a gestão operacional de pontos de coleta públicos e polos assistenciais parceiros.

## 1.1 Contexto e Justificativa

A grande produção de resíduos sólidos urbanos (RSU) e o descarte precoce de bens de consumo em centros urbanos exigem modelos integrados de gestão ambiental. Em municípios como Nova Lima, de topografia acidentada e relevância ecológica, cercada por Mata Atlântica e bacias estratégicas para o abastecimento metropolitano, como os rios das Velhas e Cristais, a ausência de canais dinâmicos de informação agrava a contaminação de áreas verdes pela poluição por lixo eletrônico (e-waste), ao mesmo tempo em que inviabiliza o reaproveitamento de itens em condições de uso (roupas, calçados, móveis e utensílios). 

Diante deste cenário, a fundamentação do projeto se concentra diretamente a múltiplos Objetivos de Desenvolvimento Sustentável (ODS) da Agenda 2030 da ONU, destacando-se o ODS 3 (Saúde e Bem-Estar), pela contenção da dispersão de substâncias tóxicas e mitigação de vetores em áreas urbanas; ODS 6 (Água Potável e Saneamento), voltado à proteção direta de aquíferos e rios locais contra a contaminação por óleo vegetal e baterias; o ODS 9 (Indústria, Inovação e Infraestrutura), a partir da aplicação de infraestrutura em nuvem, banco de dados georreferenciado e sistemas web/mobile para modernizar a logística local. ODS 11 (Cidades e Comunidades Sustentáveis), por meio do à destinação correta de resíduos e redução do impacto per capita em Nova Lima; o ODS 12 (Consumo e Produção Responsáveis), através do fortalecimento da triagem na origem, reutilização de donativos e reciclagem qualificada; o ODS 13 (Ação Contra a Mudança Global do Clima), a partir da redução do volume encaminhado a aterros, diminuindo a pegada de carbono e emissões de metano; e, finalmente, o ODS 17 (Parcerias e Meios de Implementação), por meio da integração colaborativa entre universidade (PUC Minas), cidadãos, cooperativas de triagem, poder público, asilos, igrejas e brechós sociais.

## 1.2 Cliente
O projeto EcoLog consolida seu caráter extensionista por ter como parceiros as entidades socioambientais e assistenciais do município de Nova Lima, englobando cooperativas de triagem de recicláveis, asilos, paróquias, ONGs, ecopontos e brechós sociais. Estas instituições, que sofrem diariamente com o recebimento de materiais inadequados e a falta de visibilidade para suas campanhas de arrecadação, são as principais beneficiárias da solução tecnológica, o que evidencia o impacto social real na comunidade local. Para atender a toda essa cadeia operacional, o sistema tipifica seus usuários em três perfis distintos (personas). O primeiro é o Cidadão/Doador, o morador de Nova Lima que atua no aplicativo móvel em busca de praticidade e informações georreferenciadas para realizar doações e descartes conscientes. O segundo perfil é o Gestor da Entidade (Parceiro), representado por coordenadores ou voluntários locais que utilizam o módulo de retaguarda para gerenciar agendamentos, atualizar regras de recebimento, registrar a triagem e acionar alertas de alta demanda. Por fim, há o Administrador da Plataforma, papel desempenhado pelos alunos extensionistas e curadores da PUC Minas, que operam nos bastidores validando o credenciamento das entidades, moderando denúncias de dados incorretos e garantindo a integridade informacional do ecossistema.

## 1.3 Problema
O gargalo principal identificado no município de Nova Lima reside na ausência de um canal centralizado que conecte moradores interessados em descartar resíduos especiais ou doar itens aos pontos receptores, como cooperativas, ecopontos e instituições assistenciais. Essa falta de comunicação dificulta o acesso do cidadão a endereços, horários e regras de embalagem/higienização dos itens, acarretando o recebimento de materiais danificados ou inadequados pelas entidades e intensificando o descarte irregular em áreas verdes e leitos fluviais. Como consequência, há desperdício de itens úteis e aumento do descarte irregular, causando impactos ambientais e sociais.

Assim, buscando mitigar essas falhas, propõe-se o EcoLog, um aplicativo mobile integrado com retaguarda administrativa, concebido para mapear de forma georreferenciada os pontos de acolhimento e fornecer um canal contínuo de conscientização comunitária por meio de um feed com diretrizes de triagem, cálculo de impacto ecológico e divulgação de demandas emergenciais. 

## 1.4 Objetivo do trabalho
O **Objetivo Geral** do projeto consiste em desenvolver um ecossistema de software integrado no ambiente mobile, a fim de mapear pontos de acolhimento, coleta e descarte sustentável, orquestrar fluxos de triagem e demandas de doação entre cidadãos e instituições, fornecendo rastreabilidade prática de impacto socioambiental para a comunidade de Nova Lima. 

No que tange aos desdobramentos dessa meta, os **objetivos específicos** contemplam:
* Catalogar e georreferenciar ecopontos, cooperativas de triagem, asilos, igrejas, brechós sociais e ONGs atuantes em Nova Lima, discriminando localização, horários de atendimento, regras de entrega e tipologias de materiais aceitos; 
* Desenvolver módulos de consulta e filtragem espacial por categoria de descarte e donativo, viabilizando a identificação de pontos de entrega por proximidade e a integração de rotas urbanas; 
* Implementar uma seção informativa e comunitária com guias passo a passo de triagem, higienização e embalagem de resíduos, combinada a uma estimativa parametrizada de impacto ecológico individual; 
* Criar um módulo para atualização de demandas pelas entidades gestoras e instituições, permitindo o envio de alertas de alta demanda e a administração de agendamentos; e 
* Projetar interfaces gráficas acessíveis e responsivas (UI/UX) para dispositivos móveis, assegurando usabilidade fluida e navegação intuitiva para os diferentes perfis de cidadãos de Nova Lima. 

## 1.4 Definições e Abreviaturas
* **BPMN:** Notação padrão para modelagem gráfica de processos de negócio.

* **Ecoponto:** Local para descarte voluntário de pequenos volumes de resíduos e recicláveis.

* **e-waste:** Lixo eletrônico que exige descarte especializado devido aos componentes tóxicos.

* **Georreferenciamento:** Mapeamento por coordenadas geográficas para visualização e rotas em mapas interativos.

* **ODS (Objetivos de Desenvolvimento Sustentável):** 17 metas globais da ONU (Agenda 2030) voltadas à sustentabilidade.

* **ONG (Organização Não Governamental):** Entidade civil sem fins lucrativos de atuação socioambiental.

* **ONU (Organização das Nações Unidas):** Entidade internacional responsável pela formulação dos ODS.

* **PUC Minas:** Instituição de ensino superior promotora do projeto de extensão.

* **RSU (Resíduos Sólidos Urbanos):** Lixo doméstico e comercial gerado nas cidades.

* **UI/UX:** Design focado na interface visual (UI) e na experiência de navegação intuitiva do usuário (UX).
