# 4 Avaliação Crítica dos Resultados

O EcoLog — front-end publicado na Vercel (Expo Router, versão web) e API REST hospedada no Render — sustenta os fluxos principais do produto: cadastro e login, consulta ao mapa, agendamento de descarte, aprovação pelo gestor, cadastro e homologação de pontos e administração de usuários. Esta seção reúne os testes executados em 24 e 25/11/2026 em seis frentes e destaca, sobretudo, as limitações que só apareceram ao usar o sistema publicado com dados e perfis reais: rotas de API ausentes, ações do gestor sem efeito, telas que não refletem a resposta do servidor, indicadores de impacto inconsistentes e código de desenvolvimento ainda presente em produção.

Todas as tabelas de testes seguem o mesmo formato: **ID | Teste | Resultado | Status**. Os status possíveis são **Positivo** (comportamento esperado), **Parcial** (funciona, com ressalvas), **Falhou**, **Bloqueado** (impedido por outra falha), **Não testado** (funcionalidade inexistente ou teste não executado) e **Ponto de atenção** (comportamento a confirmar com o grupo).

## Quadro de resumo

| Ponto avaliado | Descrição |
|---|---|
| Autenticação e sessão | **Parcial.** Campos vazios, senha incorreta, e-mail inválido e cadastro duplicado são rejeitados, e o logout leva de volta ao login sem dados da sessão anterior. A mensagem de login inválido não revela qual credencial está errada, o e-mail não diferencia maiúsculas e a senha diferencia. Em contrapartida, os testes divergem sobre a sessão do cidadão: em 25/11 ela foi encerrada ao atualizar a página, enquanto o painel do gestor permaneceu autenticado |
| Navegação entre telas | **Positivo.** A navegação entre Início, Explorar, Agenda e Perfil e entre as telas do painel administrativo funciona, e rotas internas recarregam sem erro 404 ou tela branca |
| Responsividade | **Negativo.** As telas Início, Explorar, Agenda, Perfil e Cadastro do aplicativo do cidadão geram rolagem horizontal: o conteúdo excede a tela em 38 px a 320 px de largura e em 3 px a 390 px. O login do painel administrativo coube em todas as larguras testadas (320 a 1440 px) |
| Mapas, geolocalização e busca | **Positivo.** O mapa carrega os marcadores de ecopontos, ONGs e pontos de doação, os filtros por categoria e a busca em Belo Horizonte e Nova Lima funcionam, e o site continua utilizável quando a permissão de localização é negada |
| Agendamento pelo cidadão | **Positivo.** Entrega voluntária e recolhimento domiciliar são criados com sucesso, o endereço é exigido no recolhimento, e o cidadão cancela e apaga agendamentos com persistência após recarregar. Em contrapartida, o sistema aceita vários agendamentos no mesmo local e horário, e a data só pode ser escolhida entre atalhos fixos |
| Edição de perfil | **Negativo.** Nenhuma alteração de nome ou telefone é salva: a API responde 405 (Method Not Allowed) a PUT e PATCH em `/api/usuarios/me`. Sem essa rota, a validação de campos do perfil também não pôde ser avaliada |
| Operação do gestor | **Negativo.** A aprovação de agendamentos nos pontos do próprio gestor funciona e chega ao doador. Porém "Sugerir Nova Data" não executa nenhuma ação, a recusa não é gravada, o painel lista agendamentos de outros pontos com nomes de doadores, e o registro de triagem mostra erro mesmo quando a conclusão é gravada |
| Indicadores de impacto | **Negativo.** A soma de quilos funciona, mas água e CO₂ divergem entre telas e testes: 12 kg de óleo geraram 2.400 L na prévia do gestor e 12.000 L para o doador, e outra triagem que deveria somar 400 L somou 2.000 L. Energia (kWh) não aparece na triagem e fica zerada para o cidadão; a aba Perfil mostra tudo zerado, sem pontos creditados |
| Gestão de pontos e homologação | **Positivo.** Cadastro, homologação, edição e exclusão de pontos são gravados, atualizam os contadores e se refletem no mapa público e no formulário de agendamento. O campo de capacidade aceita apenas inteiros não negativos, e todo ponto exige um gestor vinculado. Em contrapartida, as coordenadas geográficas são digitadas à mão, com risco de erro |
| Auditoria | **Positivo.** Cadastro, homologação, edição e exclusão de pontos, conclusão de doações e edição e exclusão de usuários geram registros com data e hora, consultáveis por perfil e por busca textual |
| Gestão de usuários e doações pelo administrador | **Positivo.** Listagem, filtros, busca, homologação, edição e exclusão de usuários funcionam, e o painel global de doações é consistente com as visões de doador e gestor. Não é possível alterar o papel de um usuário nem desativá-lo |
| Integridade na exclusão | **Parcial.** Usuários com agendamentos ou pontos vinculados não podem ser excluídos (409), o que preserva o histórico. Ainda assim, a exclusão é física (`DELETE`), sem exclusão lógica, e não há opção de desativar contas ou pontos |
| Controle de acesso | **Parcial.** O back-end barra todas as tentativas indevidas (401/403), inclusive gestores não homologados e um perfil adulterado no `localStorage`. O front, porém, abre `/agendamento/novo` sem login, confia no perfil salvo no navegador para exibir o painel admin e trata bloqueios de forma inconsistente entre `/gestor`, `/admin` e o gestor redirecionado à interface do doador |
| Feedback de erro e sucesso | **Negativo.** A interface nem sempre reflete o servidor: mostra sucesso em operações recusadas, erro em operações concluídas, nenhuma resposta em ações do gestor e textos crus do Axios, como "Request failed with status code 401" e "…409". A API já devolve mensagens claras e seguras, que o front não exibe |
| Integração com a API e rede | **Positivo.** Nenhum erro 500 ocorreu, a API não expõe senhas, hashes ou tokens, e sob Slow 3G a interface mostra carregamento e responde em cerca de 6 s. O tempo de resposta após inatividade (cold start no Render) não foi medido |
| Escalabilidade das listagens | **Negativo.** Usuários, doações e registros de auditoria são carregados por completo, sem paginação no servidor. Com o crescimento da base, isso tende a aumentar o tempo de carregamento e o consumo de memória no front-end |
| Preparação para produção | **Negativo.** O código publicado contém uma função de login "Dev Admin" com `dev-bypass-token`, o cadastro aceita CPF com dígitos verificadores inválidos, faltam cabeçalhos de segurança, a rota inexistente expõe o `/_sitemap` com todas as telas e há contas e agendamentos de teste no ambiente publicado |
| Testes automatizados | **Positivo.** Os 54 testes automatizados do back-end passaram. [Inferido] Eles não cobrem a ausência das rotas de atualização de perfil e de registro de triagem, encontradas apenas nos testes manuais |

## 4.1 Autenticação, Navegação e Responsividade

Testes executados em 24/11/2026 no Microsoft Edge, com a API rodando localmente e o código sem alterações.

| ID | Teste | Resultado | Status |
|---|---|---|---|
| AU1 | Login do cidadão | Validação de campos vazios, bloqueio de senha incorreta, login válido, persistência após recarregar e retorno ao login ao sair | Positivo |
| AU2 | Validações da API no cadastro | E-mail inválido, senha curta e cadastro duplicado rejeitados | Positivo |
| AU3 | Acesso ao painel administrativo sem sessão | `/usuarios` sem sessão exibe o login; conta de cidadão recusada e API administrativa com 403 | Positivo |
| AU4 | Navegação no aplicativo do cidadão | Início, Explorar, Agenda e Perfil funcionam, assim como ida e volta entre login e cadastro | Positivo |
| AU5 | Navegação no painel administrativo | Visão geral, Pontos de coleta, Cadastro de ponto, Homologação e Usuários funcionam; Sair volta ao login | Positivo |
| AU6 | Perfil sem login (ambiente local) | Exibe nome e e-mail genéricos e o botão Sair; consultas privadas retornam 401 | Parcial |
| AU7 | Responsividade do aplicativo do cidadão | Rolagem horizontal em Início, Explorar, Agenda, Perfil e Cadastro: excesso de 38 px em 320 × 568 px e de 3 px em 390 × 844 px | Falhou |
| AU8 | Responsividade do login administrativo | Coube em 320, 390, 768 e 1440 px | Positivo |
| AU9 | Testes automatizados do back-end | 54 de 54 aprovados | Positivo |

## 4.2 Mapas, Geolocalização e Busca

Testes manuais executados em 24/11/2026.

| ID | Teste | Resultado | Status |
|---|---|---|---|
| M1 | Carregamento do mapa e marcadores | Ecopontos, ONGs e pontos de doação exibidos corretamente | Positivo |
| M2 | Filtros e busca por localização | Filtros por categoria/material e busca em Belo Horizonte e Nova Lima funcionam | Positivo |
| M3 | Permissão de localização negada | O site continua funcionando normalmente | Positivo |

## 4.3 Agendamentos e Fluxo do Gestor

Testes executados em 25/11/2026 no ambiente publicado na Vercel.

| ID | Teste | Resultado | Status |
|---|---|---|---|
| AG1 | Cadastro e login do cidadão | Cadastro e login funcionam; e-mail inválido e duplicado são rejeitados | Positivo |
| AG2 | Agendamento de entrega voluntária | Agendamento criado com sucesso | Positivo |
| AG3 | Agendamento de recolhimento domiciliar | Agendamento criado com sucesso | Positivo |
| AG4 | Validação de endereço no recolhimento | Sem rua e bairro, o sistema pede o preenchimento do endereço em Nova Lima | Positivo |
| AG5 | Sessão após atualizar a página | O painel do gestor permanece autenticado; o aplicativo do cidadão encerra a sessão e exige novo login | Falhou |
| AG6 | Persistência dos agendamentos após atualizar | Não verificada nesta frente; confirmada em D5 | Não testado |
| AG7 | Visualização dos agendamentos pelo gestor | Agendamentos exibidos corretamente | Positivo |
| AG8 | Aprovação de agendamento pelo gestor | Aprovação realizada com sucesso | Positivo |
| AG9 | Sugestão de nova data pelo gestor | O botão não executa nenhuma ação nem exibe resposta | Falhou |
| AG10 | Recusa com justificativa pelo gestor | O sistema pede a justificativa, mas nada acontece ao confirmar | Falhou |
| AG11 | Conclusão da triagem | A triagem é concluída | Positivo |
| AG12 | Soma de quilos nos indicadores | Somatória correta | Positivo |
| AG13 | Cálculo de água preservada | De 55.000 L o valor foi para 57.000 L: acréscimo de 2.000 L onde se esperavam 400 L | Falhou |
| AG14 | Indicador de energia (kWh) | Ausente na tela de triagem do gestor; zerado no aplicativo do cidadão | Parcial |
| AG15 | Conflito de horários | Vários agendamentos aceitos para o mesmo local e horário, sem controle de disponibilidade | Ponto de atenção |

## 4.4 Painel Administrativo (Pontos e Homologação)

Validação ponta a ponta do módulo `/admin` e de sua integração com `/gestor` e com a visão pública.

| ID | Teste | Resultado | Status |
|---|---|---|---|
| P1 | Cadastro de novo ponto (`/admin/novo-ponto`), com gestor homologado, coordenadas, materiais e capacidade | Ponto salvo como `PENDENTE`, vinculado ao gestor, entra na fila de análise e gera o registro `CADASTRAR_PONTO`. Capacidade aceita só inteiros maiores ou iguais a zero | Positivo |
| P2 | Homologação de ponto pendente (`/admin/homologacao`) | Status passa a `HOMOLOGADO`, contador de pendentes zera e o registro `HOMOLOGAR_PONTO` é gravado | Positivo |
| P3 | Edição de dados cadastrais de ponto (`/admin/editar-ponto`) | Alterações persistidas e registro `EDITAR_PONTO` exibido na atividade recente e no histórico | Positivo |
| P4 | Exclusão de ponto de teste (`/admin/pontos`) | Ponto removido com confirmação visual, contador atualizado para 9 ativos e registro `EXCLUIR_PONTO` preservado | Positivo |
| P5 | Reflexo do ponto homologado no mapa e em `/agendamento/novo` | Ponto exibido no mapa e oferecido no agendamento conforme a categoria de resíduo aceita | Positivo |
| P6 | Gestão de doações (`/admin/doacoes`): totalizadores, busca, filtros e conclusão | Dados carregados sem falhas, status atualizado e registro `CONCLUIR_DOACAO` gravado | Positivo |
| P7 | Gestão de usuários (`/admin/usuarios`): filtros, edição e exclusão de registros de teste | Operações corretas, com registros `EDITAR_USUARIO` e `EXCLUIR_USUARIO` | Positivo |
| P8 | Auditoria e histórico (`/admin/historico`): abas Administrador e Gestor e busca textual | Todas as operações registradas com descrição, data e hora | Positivo |
| P9 | Acesso do admin à Visão Gestor (`/gestor`) | Acesso liberado, com pontos e agendamentos da operação de campo | Positivo |

## 4.5 Gestão de Doações, Usuários e Histórico

Testes executados em 24/11/2026 no ambiente publicado, com uma sessão isolada por perfil. Na primeira rodada, os três perfis compartilharam a mesma janela anônima, o que sobrescreveu o token entre abas e gerou falsos 403; os testes afetados foram refeitos e só os resultados válidos constam abaixo.

**Perfil doador**

| ID | Teste | Resultado | Status |
|---|---|---|---|
| D1 | Edição de perfil | Nada é salvo; API responde 405 a PUT e PATCH em `/api/usuarios/me`, sem cabeçalho CORS | Falhou |
| D2 | Validação de campos do perfil | Não avaliável, pois nenhuma alteração é gravada (D1) | Bloqueado |
| D3 | Criação de agendamento | Criado, com redirecionamento para Minha Agenda e item PENDENTE em Próximos | Positivo |
| D4 | Validação de datas | Datas passadas impedidas por atalhos fixos; envio com campos vazios não testado | Parcial |
| D5 | Histórico | Cancelado vai para o Histórico e persiste após F5 | Positivo |
| D6 | Cancelar e apagar agendamento | Funciona e persiste; usa a caixa nativa `confirm()`; quando o servidor recusa, a tela remove o item sem avisar | Positivo |
| D7 | Acesso a rotas restritas | `/gestor` bloqueado na tela e na API; `/admin` redireciona sem aviso; tela de bloqueio fora do padrão visual | Parcial |
| D8 | Troca de ID na URL | Não há tela de detalhe com ID; IDs sequenciais nas requisições exigem checagem de posse no back-end | Não testado |
| D9 | Consistência dos indicadores de impacto | Início e Perfil mostram valores diferentes; 0 pontos creditados; pendentes contados como coletas | Falhou |

**Perfil gestor**

| ID | Teste | Resultado | Status |
|---|---|---|---|
| G1 | Painel de doações recebidas | O agendamento do doador aparece | Positivo |
| G2 | Mudança de status refletida ao doador | Aprovação em ponto próprio gravada e visível; em ponto alheio, a recusa mostra sucesso sem gravar nada | Positivo |
| G3 | Isolamento por instituição | Painel lista agendamentos de outros pontos, com nome do doador (15 dos 18 do sistema) | Falhou |
| G4 | Edição do perfil da instituição | Não existe tela de perfil na área do gestor | Bloqueado |
| G5 | Acesso a `/admin` | Admin bloqueado, mas o gestor cai na interface do doador, cujas chamadas retornam 403 | Parcial |
| G6 | Filtros e busca | Há filtros por status, mas nenhum campo de busca | Não testado |
| G7 | Triagem e pesagem | Conclusão gravada, mas a tela mostra "Endpoint não encontrado" (404); valores de impacto divergentes; triagem aceita antes da data agendada | Falhou |
| G8 | Primeiro acesso de gestor recém-cadastrado | Bloqueado até a homologação e liberado depois; tela genérica não informa que o cadastro está em análise | Parcial |

**Perfil administrador**

| ID | Teste | Resultado | Status |
|---|---|---|---|
| A1 | Listagem, busca e filtros de usuários | Funcionam, com contadores por perfil | Positivo |
| A2 | Alteração de papel do usuário | Só nome e e-mail são editáveis | Não testado |
| A3 | Exclusão de usuários | Sem vínculos: excluído; com vínculos: bloqueado com 409, mas a tela mostra o código técnico | Parcial |
| A4 | Histórico geral de doações | Mesmo agendamento idêntico nos três perfis; datas em formatos diferentes | Positivo |
| A5 | Dados sensíveis na API | Apenas `id`, `nome`, `email`, `tipo_perfil` e `status_homologacao` | Positivo |
| A6 | Homologação de usuários | Aprovação gravada e gestor liberado | Positivo |
| A7 | Maiúsculas no login | E-mail aceito em qualquer variação; senha diferencia maiúsculas | Positivo |

**Testes transversais**

| ID | Teste | Resultado | Status |
|---|---|---|---|
| T1 | Logout e botão Voltar | Volta ao login, sem dados da sessão anterior | Positivo |
| T2 | F5 em rota interna | Recarrega normalmente | Positivo |
| T3 | Conexão lenta (Slow 3G) | Carregamento visível, sem travar, cerca de 6 s | Positivo |
| T4 | Mensagens de erro | Nada de stack trace ou SQL, mas o front ignora as mensagens da API | Parcial |
| T5 | Erros na aba Network | Sem 500; 405 e 404 inesperados em rotas ausentes (D1, G7) | Parcial |

## 4.6 Integração API, Latência e Segurança

Testes executados em 24/11/2026 no ambiente publicado.

| ID | Teste | Resultado | Status |
|---|---|---|---|
| S1 | Rotas internas sem login | `/admin`, `/gestor`, `/perfil`, `/agenda` e `/explorar` redirecionam ao login; `/agendamento/novo` abre o formulário completo, com botão de confirmar | Falhou |
| S2 | Código de desenvolvimento no login | Função de login "Dev Admin" com `dev-bypass-token` presente no código publicado, ainda que sem botão ligado | Falhou |
| S3 | Perfil adulterado no navegador | Editando `@ecolog_usuario` no `localStorage`, o front abre o painel admin; o back-end barra com 401 e nenhum dado é exibido | Parcial |
| S4 | Validação de CPF no cadastro | Cadastro aceita CPF com dígitos verificadores inválidos | Falhou |
| S5 | Mensagens de erro no painel admin | Exibe "Request failed with status code 401" | Falhou |
| S6 | Página de rota inexistente | Tela padrão "Unmatched Route" em inglês, com link para `/_sitemap`, que lista todas as telas, inclusive as do admin | Falhou |
| S7 | Cabeçalhos de segurança | Só `Strict-Transport-Security`; faltam `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options` e `Referrer-Policy` | Falhou |
| S8 | Tamanho dos campos de texto | Campos sem limite de tamanho | Falhou |
| S9 | Erros de servidor e dados sensíveis | Nenhum 500; API sem senha, hash ou token nas respostas | Positivo |
| S10 | Tempo de resposta após inatividade (cold start) | Não medido | Não testado |

## 4.7 Correções prioritárias consolidadas

| Prioridade | Correção | Testes relacionados |
|---|---|---|
| Alta | Redirecionar ao login quem acessar `/agendamento/novo` sem sessão (a tela fica fora da pasta `(tabs)` e não herda a proteção) | S1 |
| Alta | Remover a função `dev-bypass-token` do login | S2 |
| Alta | Implementar a atualização de perfil (PUT ou PATCH em `/api/usuarios/me`) e aplicar CORS também às respostas de erro | D1, D2 |
| Alta | Fazer funcionar a recusa com justificativa e a sugestão de nova data pelo gestor | AG9, AG10, G2 |
| Alta | Atualizar status e mensagens só após resposta 2xx; em erro, manter o estado anterior e exibir o campo `erro` devolvido pela API | AG9, AG10, D6, G2, G7, A3, T4, S5 |
| Alta | Filtrar o painel do gestor pelos pontos que ele administra | G3 |
| Alta | Remover ou corrigir a chamada ao endpoint inexistente da triagem (`registrar`) | G7 |
| Alta | Unificar o cálculo dos indicadores (água, CO₂, energia e pontos) em uma única fonte, creditar pontos na triagem e contar como coleta só agendamentos concluídos | AG13, AG14, D9, G7 |
| Média | Investigar o encerramento da sessão do cidadão ao atualizar a página | AG5 |
| Média | Impedir ou controlar agendamentos simultâneos no mesmo local e horário | AG15 |
| Média | Corrigir a rolagem horizontal do aplicativo do cidadão em telas de 320 e 390 px | AU7 |
| Média | Confirmar o perfil com o servidor (`/usuarios/me`) ao abrir áreas restritas, em vez de confiar no `localStorage`; em 401, limpar a sessão | S3 |
| Média | Validar CPF no front e no back-end (erro 400 para dígitos inválidos) | S4 |
| Média | Detectar troca de sessão entre abas e encerrar ou recarregar a sessão antiga | Nota da seção 4.5 |
| Média | Verificar a permissão antes de carregar telas, evitando chamadas a rotas de outro perfil | D7, G5, G8, T5 |
| Média | Garantir no back-end a posse do agendamento em cancelar e apagar, e rejeitar datas passadas | D4, D8 |
| Média | Confirmar que "Desfazer conclusão" estorna impacto e pontos do doador | A4 |
| Média | Paginar no servidor as listagens de usuários, doações e auditoria | P6, P7, P8 |
| Baixa | Criar página 404 própria em português e redirecionar `/_sitemap` para o início | S6 |
| Baixa | Adicionar os cabeçalhos de segurança no `vercel.json` | S7 |
| Baixa | Limitar o tamanho dos campos (`maxLength` de 500 nas observações e 100 no volume) | S8 |
| Baixa | Corrigir textos ("operaçao", "CONCLUIDO", "1 coletas") e padronizar datas sem segundos | D9, A4 |
| Baixa | Remover contas e agendamentos de teste do ambiente publicado | A5 |

## 4.8 Sugestões de melhoria

- **Agendamento com calendário:** o usuário escolhe o dia em um calendário e então vê os horários disponíveis, com dias passados e horários lotados desabilitados.
- **Card de agendamento expansível:** abrir o card para ver detalhes e editar a descrição. Data e material continuam não editáveis; para mudá-los, o usuário cancela e cria outro agendamento.
- **Telas de acesso restrito padronizadas:** `/admin` deve exibir a mesma tela de bloqueio de `/gestor`, no visual do app e com "Voltar ao início"; cada perfil deve ser levado à própria área inicial.
- **Tela de cadastro em análise:** informar ao gestor não homologado que o perfil está sendo validado e que deve aguardar, com botão de Sair.
- **Perfil do gestor:** criar uma tela para editar os dados da instituição dentro de `/gestor`.
- **Busca no painel do gestor:** por número do agendamento, doador, material ou data, como já existe no painel do admin.
- **Papel, desativação e exclusão lógica:** permitir que o admin altere o papel de um usuário, com confirmação, e desative usuários e pontos com histórico em vez de excluí-los (*soft delete*).
- **Geocodificação automática:** preencher as coordenadas de um novo ponto a partir do endereço ou do CEP.
- **Modal próprio de confirmação:** substituir a caixa nativa do navegador por um modal no estilo do app.

## 4.9 Divergências e pendências

- **Sessão do cidadão após F5:** em 24/11 (AU1, T2) a sessão persistiu ao recarregar; em 25/11 (AG5), no ambiente publicado, foi encerrada. É preciso reproduzir para saber se houve mudança no deploy ou diferença de navegador.
- **Recusa pelo gestor:** em AG10 a recusa não teve nenhum efeito; em G2, feita em ponto de outro gestor, a tela mostrou sucesso sem gravar nada. O defeito é o mesmo, mas a recusa em ponto do próprio gestor deve ser retestada após a correção.
- **Cálculo de água:** os dois testes (AG13 e G7) mostram o servidor creditando cerca de cinco vezes o valor esperado (12.000 × 2.400 L; 2.000 × 400 L). [Inferido] O back-end parece usar 1.000 L/kg, enquanto a prévia do gestor usa 200 L/kg.
- **Consistência entre módulos:** a validação do painel administrativo (4.4) não encontrou dessincronização de estado, mas as outras frentes encontraram dados inconsistentes no painel do gestor (G3) e nos indicadores de impacto (D9, G7). A conclusão vale para o módulo administrativo, não para o sistema todo.
- **Admin na Visão Gestor:** o acesso a `/gestor` pelo admin foi liberado em P9, mas durante os testes da seção 4.5 o console do admin registrou 403 em `/api/gestor/pontos`. Vale confirmar se todos os dados da Visão Gestor carregam para o admin.
- **Imutabilidade da auditoria:** os registros foram conferidos (P8), mas nenhum teste tentou alterá-los ou apagá-los.
- **Perfil sem login:** no teste local (AU6), o Perfil abriu com dados genéricos; no ambiente publicado (S1), `/perfil` redirecionou ao login. A diferença provavelmente vem do ambiente.
- **Contagens diferentes** (16 × 18 doações; 32 × 33 usuários) refletem registros criados entre as rodadas de teste, não um defeito.
- **Pendências:** latência após inatividade (S10), aplicativos nativos Android e iOS, autenticação no ambiente publicado, confirmação de que quantidade e observações do agendamento são salvas, e evidências detalhadas dos testes de mapa. Os trechos de código citados no documento de segurança não estavam no arquivo recebido.

## 4.10 Atualizações após os testes (dezembro de 2026)

Os resultados das seções 4.1 a 4.9 registram o que foi observado em 24 e 25/11/2026 e foram mantidos sem alteração. Depois dessas rodadas, o back-end foi reescrito em **Node.js + Express + TypeScript** sobre o mesmo banco, e as correções abaixo foram implementadas no código. Elas são cobertas por testes automatizados ou verificadas no código-fonte, mas **ainda precisam ser retestadas em um ambiente publicado** antes de alterar o status dos testes originais.

| Correção (seção 4.7) | Situação no código | Testes relacionados |
|---|---|---|
| Atualização de perfil e CORS nas respostas de erro | `PATCH /api/usuarios/me` implementado; respostas 401, 404 e 405 com CORS e JSON | D1, D2 |
| Recusa com justificativa e sugestão de nova data | `PATCH /api/agendamentos/{id}/status` (recusa com justificativa gravada na auditoria) e `POST /api/agendamentos/{id}/propostas`, com aceite ou recusa pelo cidadão | AG9, AG10, G2 |
| Painel do gestor filtrado | A lista de agendamentos do gestor considera apenas os pontos que ele administra | G3 |
| Endpoint inexistente da triagem | Removido; a conclusão exige o peso e grava o impacto na mesma transação | G7 |
| Indicadores de impacto em fonte única | Cálculo único no back-end (fatores por material, 15 pontos por kg), estorno ao desfazer a conclusão e telas lendo `GET /api/usuarios/me/impacto` | AG13, AG14, D9, G7, A4 |
| Agendamentos simultâneos | Horário já reservado no mesmo ponto é recusado com 409 | AG15 |
| Datas passadas e posse do agendamento | Datas passadas recusadas com 400; cancelar e excluir só agendamentos do próprio cidadão | D4, D8 |
| Validação de CPF/CNPJ | Dígitos verificadores validados no cadastro, no front-end e no back-end | S4 |
| Paginação no servidor | Usuários, doações e histórico de auditoria paginados na API | P6, P7, P8 |
| `/agendamento/novo` sem sessão | Redireciona ao login | S1 |
| Função `dev-bypass-token` | Removida do código | S2 |
| Perfil confirmado no servidor e sessão expirada | Áreas do gestor e do admin confirmam o perfil em `/usuarios/me`; em 401 a sessão é limpa | S3, D7, G5, G8, T5 |
| Troca de sessão entre abas | O app detecta a mudança de usuário em outra aba e recarrega a sessão | Nota da seção 4.5 |
| Sessão do cidadão após F5 | A tela de boas-vindas não ocupa mais a rota inicial, que escondia a sessão salva | AG5 |
| Rolagem horizontal em 320 e 390 px | Ajustes de quebra de linha e de tamanho nas telas do cidadão | AU7 |
| Página 404 e `/_sitemap` | Página própria em português; `/_sitemap` redireciona ao início | S6 |
| Cabeçalhos de segurança | Definidos no `vercel.json` | S7 |
| Limite dos campos de texto | `maxLength` de 100 no volume e de 500 nas observações | S8 |

**Demais mudanças:**

* A API passou a seguir o padrão REST, com recursos no plural, sem verbos no caminho, códigos 200, 201, 204, 400, 401, 403, 404, 405 e 409 e erros no formato `{ "erro": "..." }`. O contrato está documentado em OpenAPI.
* Foi incluído o CRUD de conteúdos educativos (tela do administrador e leitura pelo cidadão na tela Sobre).
* A suíte automatizada do back-end atual tem **146 testes**, todos aprovados, executados com banco simulado (os 54 testes citados nas seções anteriores referem-se à versão avaliada em novembro). A execução real das consultas no Supabase ainda precisa ser validada.

**Pendentes ou ainda não verificados:** a correção de textos e o formato das datas (D9, A4), a remoção dos dados de teste do ambiente publicado (A5), a medição do *cold start* (S10), a validação nos aplicativos nativos Android e iOS e as sugestões de melhoria da seção 4.8.
