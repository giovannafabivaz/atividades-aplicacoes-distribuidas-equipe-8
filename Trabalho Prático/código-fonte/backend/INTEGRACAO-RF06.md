# RF06 — impacto ecológico no back-end Java

O RF06 mantém o cálculo existente do Enzo. A regra está em
`src/main/java/br/com/ecolog/service/ImpactoCalculoService.java`; a coordenação
da conclusão e reversão fica em `AgendamentoService`. Não há integração externa
de cálculo nem fatores criados pela aplicação.

O histórico da integração corresponde ao trabalho incorporado de
`ecolog-completo/rf06-impacto`, até `b5baccb`. A implementação atual e seus testes
executam em Java, com os mesmos contratos de resposta da API.

## Cálculo e persistência

- Água preservada: peso em kg multiplicado por `agua_l_por_kg`, com duas casas decimais.
- CO₂ evitado: peso em kg multiplicado por `co2_kg_por_kg`, com três casas decimais.
- Peso e fatores devem ser válidos e finitos; fatores negativos não são aceitos.
- Sem fatores válidos, mantém-se a conclusão sem gerar impacto; não se inventam valores.

`EcologRepository` executa as consultas `impactoCalculo.buscarAgendamento`,
`impactoCalculo.inserir` e `impactoCalculo.remover` do `sql/catalogo.json`.
Status, auditoria e impacto usam a mesma transação. A restrição de unicidade
por agendamento evita duplicação quando o esquema RF06 está corretamente aplicado.

## Ativação controlada

O cálculo automático permanece **desativado por padrão**. A configuração
`IMPACTO_AUTOMATICO_ENABLED=true` só deve ser fornecida ao servidor após a equipe
validar o esquema e os fatores com o Enzo.

O script [rf06_migracao.sql](../db/rf06_migracao.sql) exige validação e autorização
antes de qualquer execução no banco compartilhado. O Maven e o Spring Boot não
aplicam esse script automaticamente. Esta documentação não autoriza alterar dados.

Antes da ativação, confirmar colunas de peso e fatores, índice único por
agendamento e ausência de duplicatas. Os fatores precisam de fontes aprovadas
pela equipe/Enzo. A migração não preenche esses valores.

Com o recurso habilitado, concluir exige `peso_kg` positivo, até 100000, cujo
valor arredondado a três casas continue positivo. Reverter `CONCLUIDO` para
`APROVADO` remove o impacto; concluir novamente permite recalculá-lo.
Não alternar a configuração durante operações: a reversão de uma conclusão
calculada precisa ocorrer com o cálculo habilitado para remover seu impacto.

Com o recurso desabilitado, a atualização de status não utiliza as colunas novas
do RF06. Os resultados seguem disponíveis em `GET /api/impacto/meu` e
`GET /api/impacto/historico`; a resposta de atualização não ganhou campos extras.

## Testes e limites

Execute `.\mvnw.cmd test` na pasta backend. `ImpactoTest` verifica 78 cenários
de referência; `AgendamentoImpactoTest` verifica conclusão, reversão, peso e
fatores ausentes. Os dados e conexões são simulados, sem carregar `.env` ou
acessar o Supabase.

A execução real do SQL, a precisão dos fatores e a tela que informa peso ainda
precisam de validação no ambiente da equipe. Fórmulas, fatores e ativação continuam
sob responsabilidade do Enzo. Consulte [ARQUITETURA.md](ARQUITETURA.md) para
transações e [Estudos.md](Estudos.md) para o fluxo das classes Java.
