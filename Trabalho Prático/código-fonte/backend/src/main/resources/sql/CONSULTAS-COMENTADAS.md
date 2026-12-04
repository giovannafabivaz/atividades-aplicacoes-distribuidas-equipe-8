# Consultas SQL comentadas para estudo

Esta é uma cópia de leitura do catálogo carregado por `EcologRepository`.
A fonte executada permanece em [catalogo.json](catalogo.json). JSON não admite
comentários; por isso as explicações por linha ficam aqui, sem alterar as consultas
ou os parâmetros que a aplicação executa. Este Markdown não é lido pelo Repository.

O nome de cada seção é a chave usada por `db.query(...)` ou `db.updateCount(...)`.
`$1`, `$2` etc. recebem valores separados do SQL; `public` é o esquema existente.
`public.denuncia` continua sendo a tabela utilizada para feedback.

As variantes do catálogo incluem consultas alternativas para perfis, pesquisa e
ativação do RF06; estar listado aqui não significa que toda variante será usada
por uma única requisição. Para o fluxo Java, veja [Estudos.md](../../../../Estudos.md).

## adminCategorias.listarTiposEntidadeResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.tipo_entidade
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY nome
```

## adminCategorias.criarTipoEntidadeResultado

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.tipo_entidade (nome)
       -- Fornece os valores posicionais para as colunas da inserção.
       VALUES ($1)
       -- Trata conflito de unicidade para não duplicar um registro já existente.
       ON CONFLICT DO NOTHING
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING id, nome
```

## adminCategorias.editarTipoEntidadeAtual

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.tipo_entidade
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## adminCategorias.editarTipoEntidadeDuplicado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.tipo_entidade
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE LOWER(TRIM(nome)) = LOWER($1)
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND id <> $2
       -- Limita a quantidade de linhas retornadas nesta página da consulta.
       LIMIT 1
```

## adminCategorias.editarTipoEntidadeResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.tipo_entidade
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET nome = $1
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $2
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING id, nome
```

## adminCategorias.editarTipoEntidadePontosAtualizados

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.ponto_coleta
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET tipo_entidade = $1
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE tipo_entidade = $2
```

## adminCategorias.excluirTipoEntidadeExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.tipo_entidade
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## adminCategorias.excluirTipoEntidadeVinculados

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE tipo_entidade = $1
       -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
       ORDER BY nome
```

## adminCategorias.excluirTipoEntidadeConsulta3

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.tipo_entidade
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
```

## adminCategorias.listarMateriaisResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, descricao
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.categoria_material
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY nome
```

## adminCategorias.criarMaterialExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE LOWER(TRIM(nome)) = LOWER($1)
       -- Limita a quantidade de linhas retornadas nesta página da consulta.
       LIMIT 1
```

## adminCategorias.criarMaterialResultado

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.categoria_material (
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         descricao
       -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
       )
       -- Fornece os valores posicionais para as colunas da inserção.
       VALUES ($1, $2)
       -- Trata conflito de unicidade para não duplicar um registro já existente.
       ON CONFLICT (nome) DO NOTHING
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING id, nome, descricao
```

## adminCategorias.editarMaterialMaterialExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, descricao
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## adminCategorias.editarMaterialDuplicado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE LOWER(TRIM(nome)) = LOWER($1)
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND id <> $2
       -- Limita a quantidade de linhas retornadas nesta página da consulta.
       LIMIT 1
```

## adminCategorias.editarMaterialResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.categoria_material
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET nome = $1
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $2
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING id, nome, descricao
```

## adminCategorias.excluirMaterialExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, descricao
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## adminCategorias.excluirMaterialVinculados

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT DISTINCT pc.id, pc.nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta pc
       -- Associa registros de outra tabela conforme a condição de vínculo.
       INNER JOIN public.ponto_categoria pct
         -- Define a condição de correspondência entre as tabelas do JOIN.
         ON pct.ponto_id = pc.id
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE pct.categoria_id = $1
       -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
       ORDER BY pc.nome
```

## adminCategorias.excluirMaterialConsulta3

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
```

## admin.listarPendentesUsuarios

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, email, tipo_perfil, status_homologacao
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.usuario
      -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
      WHERE status_homologacao::text = 'PENDENTE'
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY id
```

## admin.listarPendentesPontos

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, endereco, gestor_id, status_homologacao
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.ponto_coleta
      -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
      WHERE status_homologacao::text = 'PENDENTE'
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY id
```

## admin.homologarUsuarioResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.usuario
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET status_homologacao = $1
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $2
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND tipo_perfil::text <> 'ADMINISTRADOR'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND status_homologacao::text = 'PENDENTE'
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING id, nome, tipo_perfil, status_homologacao
```

## admin.homologarPontoResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.ponto_coleta p
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET status_homologacao = $1
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.usuario u
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE p.id = $2
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND p.gestor_id = u.id
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND u.tipo_perfil::text = 'GESTOR'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND u.status_homologacao::text = 'HOMOLOGADO'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND p.status_homologacao::text = 'PENDENTE'
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         p.id,
         -- Nome legível do registro consultado ou persistido.
         p.nome,
         -- Vínculo do ponto com seu gestor responsável.
         p.gestor_id,
         -- Situação de homologação do usuário ou ponto.
         p.status_homologacao
```

## admin.listarTodosPontosResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
        -- Identificador do registro na projeção ou na condição da consulta.
        p.id,
        -- Vínculo do ponto com seu gestor responsável.
        p.gestor_id,
        -- Nome legível do registro consultado ou persistido.
        p.nome,
        -- Tipo de entidade armazenado no cadastro do ponto.
        p.tipo_entidade,
        -- Endereço textual do ponto de coleta.
        p.endereco,
        -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
        ST_Y(p.geolocalizacao::geometry) AS latitude,
        -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
        ST_X(p.geolocalizacao::geometry) AS longitude,
        -- Capacidade de recebimento cadastrada para o ponto.
        p.capacidade_recebimento,
        -- Situação de homologação do usuário ou ponto.
        p.status_homologacao,
        -- Escolhe o primeiro valor não nulo, mantendo o padrão definido nesta expressão.
        COALESCE(
          -- Agrupa valores relacionados em um array; filtros e DISTINCT controlam ausências ou repetições.
          ARRAY_AGG(DISTINCT c.nome)
            -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
            FILTER (WHERE c.nome IS NOT NULL),
          -- Converte o valor para o tipo PostgreSQL indicado por ::, preservando compatibilidade do resultado ou filtro.
          ARRAY[]::text[]
        -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
        ) AS materiais
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.ponto_coleta p
      -- Associa dados opcionais, preservando a linha principal mesmo sem correspondência.
      LEFT JOIN public.ponto_categoria pc
        -- Define a condição de correspondência entre as tabelas do JOIN.
        ON pc.ponto_id = p.id
      -- Associa dados opcionais, preservando a linha principal mesmo sem correspondência.
      LEFT JOIN public.categoria_material c
        -- Define a condição de correspondência entre as tabelas do JOIN.
        ON c.id = pc.categoria_id
      -- Agrupa linhas para produzir contagens ou agregações por esse campo.
      GROUP BY p.id
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY p.id DESC
```

## admin.cadastrarPontoAdminGestor

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.usuario
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND tipo_perfil::text = 'GESTOR'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND status_homologacao::text = 'HOMOLOGADO'
```

## admin.cadastrarPontoAdminCategorias

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE nome = ANY($1::varchar[])
```

## admin.cadastrarPontoAdminInsercao

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.ponto_coleta (
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         geolocalizacao,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
       -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
       )
       -- Fornece os valores posicionais para as colunas da inserção.
       VALUES (
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         $1, $2, $3, $4,
         -- Associa o sistema de referência geográfica ao ponto; 4326 corresponde às coordenadas GPS usadas aqui.
         ST_SetSRID(ST_MakePoint($5, $6), 4326)::extensions.geography,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         $7, 'PENDENTE'
       -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
       )
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
```

## admin.cadastrarPontoAdminConsulta4

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.ponto_categoria (
           -- Vínculo do registro com o ponto de coleta.
           ponto_id,
           -- Categoria de material aceita pelo ponto ou associada ao agendamento.
           categoria_id
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
         -- Fornece os valores posicionais para as colunas da inserção.
         VALUES ($1, $2)
```

## admin.editarPontoAdminPontoExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## admin.editarPontoAdminMateriaisAnteriores

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT c.nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_categoria pc
       -- Associa registros de outra tabela conforme a condição de vínculo.
       JOIN public.categoria_material c
         -- Define a condição de correspondência entre as tabelas do JOIN.
         ON c.id = pc.categoria_id
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE pc.ponto_id = $1
       -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
       ORDER BY c.nome
```

## admin.editarPontoAdminGestor

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.usuario
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND tipo_perfil::text = 'GESTOR'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND status_homologacao::text = 'HOMOLOGADO'
```

## admin.editarPontoAdminTipoCadastrado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.tipo_entidade
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE nome = $1
```

## admin.editarPontoAdminCategorias

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE nome = ANY($1::varchar[])
```

## admin.editarPontoAdminAtualizacao

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.ponto_coleta
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       SET
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         gestor_id = $1,
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         nome = $2,
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         tipo_entidade = $3,
         -- Finaliza a expressão condicional CASE.
         endereco = $4,
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         geolocalizacao =
           -- Associa o sistema de referência geográfica ao ponto; 4326 corresponde às coordenadas GPS usadas aqui.
           ST_SetSRID(
             -- Cria ponto PostGIS na ordem longitude, latitude, antes de definir o SRID e geography.
             ST_MakePoint($5, $6),
             -- Usa o SRID 4326, referência das coordenadas geográficas de latitude e longitude.
             4326
           -- Converte o ponto para o tipo geography do PostGIS no esquema de extensões existente.
           )::extensions.geography,
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         capacidade_recebimento = $7
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $8
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
```

## admin.editarPontoAdminConsulta7

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.ponto_categoria
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE ponto_id = $1
```

## admin.editarPontoAdminConsulta8

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.ponto_categoria (
           -- Vínculo do registro com o ponto de coleta.
           ponto_id,
           -- Categoria de material aceita pelo ponto ou associada ao agendamento.
           categoria_id
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
         -- Fornece os valores posicionais para as colunas da inserção.
         VALUES ($1, $2)
```

## admin.excluirPontoAdminResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## admin.excluirPontoAdminMateriaisExistentes

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT c.nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_categoria pc
       -- Associa registros de outra tabela conforme a condição de vínculo.
       JOIN public.categoria_material c
         -- Define a condição de correspondência entre as tabelas do JOIN.
         ON c.id = pc.categoria_id
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE pc.ponto_id = $1
       -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
       ORDER BY c.nome
```

## admin.excluirPontoAdminConsulta3

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.ponto_categoria
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE ponto_id = $1
```

## admin.excluirPontoAdminConsulta4

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.ponto_coleta
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
```

## admin.listarGestoresHomologadosResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.usuario
      -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
      WHERE tipo_perfil::text = 'GESTOR'
        -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
        AND status_homologacao::text = 'HOMOLOGADO'
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY nome
```

## admin.listarTodosUsuariosResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
        -- Identificador do registro na projeção ou na condição da consulta.
        id,
        -- Nome legível do registro consultado ou persistido.
        nome,
        -- E-mail usado para cadastro, autenticação ou administração de usuários.
        email,
        -- Perfil persistido, usado na autorização e na auditoria.
        tipo_perfil,
        -- Situação de homologação do usuário ou ponto.
        status_homologacao
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.usuario
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY id DESC
```

## admin.reverterRejeicaoUsuarioResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.usuario
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET status_homologacao = 'PENDENTE'
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND tipo_perfil::text <> 'ADMINISTRADOR'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND status_homologacao::text = 'REJEITADO'
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- E-mail usado para cadastro, autenticação ou administração de usuários.
         email,
         -- Perfil persistido, usado na autorização e na auditoria.
         tipo_perfil,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
```

## adminUsuarios.editarUsuarioAdminUsuarioExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- E-mail usado para cadastro, autenticação ou administração de usuários.
         email,
         -- Perfil persistido, usado na autorização e na auditoria.
         tipo_perfil,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.usuario
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## adminUsuarios.editarUsuarioAdminResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.usuario
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET nome = $1,
           -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
           email = $2
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $3
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- E-mail usado para cadastro, autenticação ou administração de usuários.
         email,
         -- Perfil persistido, usado na autorização e na auditoria.
         tipo_perfil,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
```

## adminUsuarios.excluirUsuarioAdminResultadoUsuario

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- E-mail usado para cadastro, autenticação ou administração de usuários.
         email,
         -- Perfil persistido, usado na autorização e na auditoria.
         tipo_perfil,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.usuario
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## adminUsuarios.excluirUsuarioAdminResultadoPontos

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE gestor_id = $1
       -- Limita a quantidade de linhas retornadas nesta página da consulta.
       LIMIT 1
```

## adminUsuarios.excluirUsuarioAdminConsulta3

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.usuario
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
```

## agendamentos.criarAgendamentoPonto

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id FROM public.ponto_coleta
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND status_homologacao::text = 'HOMOLOGADO'
```

## agendamentos.criarAgendamentoCategoria

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT 1 FROM public.ponto_categoria
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE ponto_id = $1 AND categoria_id = $2
```

## agendamentos.criarAgendamentoResultado

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.agendamento
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         (cidadao_id, ponto_id, categoria_id, data_hora, tipo, status)
       -- Fornece os valores posicionais para as colunas da inserção.
       VALUES ($1, $2, $3, $4, $5, 'PENDENTE')
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING *
```

## agendamentos.editarAgendamentoAgendamentoExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT *
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.agendamento
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1 AND cidadao_id = $2
```

## agendamentos.editarAgendamentoResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.agendamento
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET data_hora = $1,
           -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
           tipo = $2,
           -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
           categoria_id = $3
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $4 AND cidadao_id = $5
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING *
```

## agendamentos.cancelarAgendamentoResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.agendamento
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET status = 'CANCELADO'
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND cidadao_id = $2
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND status::text IN ('PENDENTE', 'APROVADO')
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING id, status
```

## agendamentos.excluirAgendamentoResultado

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.agendamento
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1 AND cidadao_id = $2
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING id
```

## agendamentos.atualizarStatusAgendamentoUsuarioResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, tipo_perfil
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.usuario
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
```

## agendamentos.atualizarStatusAgendamentoResultado.semPeso

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.agendamento a
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET status = $1
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta p
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE a.id = $2
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND a.ponto_id = p.id
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND a.status::text = $3
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND (
           -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
           $4 = 'ADMINISTRADOR'
           -- Permite esta condição como alternativa ao ramo anterior do filtro.
           OR p.gestor_id = $5
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING a.id, a.status, a.ponto_id
```

## agendamentos.atualizarStatusAgendamentoResultado.comPeso

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.agendamento a
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET status = $1, peso_kg = COALESCE($6, a.peso_kg)
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta p
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE a.id = $2
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND a.ponto_id = p.id
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND a.status::text = $3
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND (
           -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
           $4 = 'ADMINISTRADOR'
           -- Permite esta condição como alternativa ao ramo anterior do filtro.
           OR p.gestor_id = $5
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING a.id, a.status, a.ponto_id
```

## agendamentos.atualizarStatusAgendamentoConsulta3

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.historico_atividades (
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         usuario_id,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         usuario_nome,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         usuario_perfil,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         acao,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         entidade,
         -- Identificador textual do registro afetado na auditoria.
         registro_id,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         descricao,
         -- Estado anterior do registro para o histórico administrativo.
         dados_anteriores,
         -- Estado posterior à operação para o histórico administrativo.
         dados_novos
       -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
       )
       -- Fornece os valores posicionais para as colunas da inserção.
       VALUES (
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         $1, $2, $3, $4, $5, $6, $7,
         -- Converte o valor para o tipo PostgreSQL indicado por ::, preservando compatibilidade do resultado ou filtro.
         $8::jsonb, $9::jsonb
       -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
       )
```

## agendamentos.listar.ADMINISTRADOR

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
          -- Identificador do registro na projeção ou na condição da consulta.
          a.id,
          -- Vínculo do registro com o ponto de coleta.
          a.ponto_id,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          p.nome AS ponto_nome,
          -- Categoria de material aceita pelo ponto ou associada ao agendamento.
          a.categoria_id,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          c.nome AS categoria_nome,
          -- Data/hora da atividade ou do agendamento.
          a.data_hora,
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          a.tipo,
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          a.status,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          u.nome AS cidadao_nome
        -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
        FROM public.agendamento a
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.ponto_coleta p ON p.id = a.ponto_id
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.categoria_material c ON c.id = a.categoria_id
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.usuario u ON u.id = a.cidadao_id
        -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
        ORDER BY a.data_hora DESC
```

## agendamentos.listar.GESTOR

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
          -- Identificador do registro na projeção ou na condição da consulta.
          a.id,
          -- Vínculo do registro com o ponto de coleta.
          a.ponto_id,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          p.nome AS ponto_nome,
          -- Categoria de material aceita pelo ponto ou associada ao agendamento.
          a.categoria_id,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          c.nome AS categoria_nome,
          -- Data/hora da atividade ou do agendamento.
          a.data_hora,
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          a.tipo,
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          a.status,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          u.nome AS cidadao_nome
        -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
        FROM public.agendamento a
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.ponto_coleta p ON p.id = a.ponto_id
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.categoria_material c ON c.id = a.categoria_id
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.usuario u ON u.id = a.cidadao_id
        -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
        WHERE p.gestor_id = $1
        -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
        ORDER BY a.data_hora DESC
```

## agendamentos.listar.CIDADAO

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
          -- Identificador do registro na projeção ou na condição da consulta.
          a.id,
          -- Vínculo do registro com o ponto de coleta.
          a.ponto_id,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          p.nome AS ponto_nome,
          -- Categoria de material aceita pelo ponto ou associada ao agendamento.
          a.categoria_id,
          -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
          c.nome AS categoria_nome,
          -- Data/hora da atividade ou do agendamento.
          a.data_hora,
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          a.tipo,
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          a.status
        -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
        FROM public.agendamento a
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.ponto_coleta p ON p.id = a.ponto_id
        -- Associa registros de outra tabela conforme a condição de vínculo.
        JOIN public.categoria_material c ON c.id = a.categoria_id
        -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
        WHERE a.cidadao_id = $1
        -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
        ORDER BY a.data_hora DESC
```

## auditoria.buscarResponsavel

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, tipo_perfil
     -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
     FROM public.usuario
     -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
     WHERE id = $1
```

## auditoria.buscarGestor

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, tipo_perfil
     -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
     FROM public.usuario
     -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
     WHERE id = $1
       -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
       AND tipo_perfil::text = 'GESTOR'
```

## auditoria.inserir

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.historico_atividades (
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       usuario_id,
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       usuario_nome,
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       usuario_perfil,
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       acao,
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       entidade,
       -- Identificador textual do registro afetado na auditoria.
       registro_id,
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       descricao,
       -- Estado anterior do registro para o histórico administrativo.
       dados_anteriores,
       -- Estado posterior à operação para o histórico administrativo.
       dados_novos
     -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
     )
     -- Fornece os valores posicionais para as colunas da inserção.
     VALUES (
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       $1, $2, $3, $4, $5, $6, $7,
       -- Converte o valor para o tipo PostgreSQL indicado por ::, preservando compatibilidade do resultado ou filtro.
       $8::jsonb, $9::jsonb
     -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
     )
```

## dashboard.dashboardGeralResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        (SELECT COUNT(*) FROM public.usuario)::integer
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS total_usuarios,

        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        (SELECT COUNT(*) FROM public.ponto_coleta)::integer
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS total_pontos,

        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        (SELECT COUNT(*) FROM public.ponto_coleta
         -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
         WHERE status_homologacao::text = 'HOMOLOGADO')::integer
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS pontos_homologados,

        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        (SELECT COUNT(*) FROM public.agendamento)::integer
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS total_agendamentos,

        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        (SELECT COUNT(*) FROM public.agendamento
         -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
         WHERE status::text = 'PENDENTE')::integer
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS agendamentos_pendentes,

        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        (SELECT COUNT(*) FROM public.agendamento
         -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
         WHERE status::text = 'CONCLUIDO')::integer
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS agendamentos_concluidos,

        -- Soma os indicadores do conjunto; COALESCE mantém o padrão quando não há valores.
        (SELECT COALESCE(SUM(agua_preservada_l), 0)
         -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
         FROM public.impacto_ecologico)
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS agua_preservada_l,

        -- Soma os indicadores do conjunto; COALESCE mantém o padrão quando não há valores.
        (SELECT COALESCE(SUM(co2_evitado_kg), 0)
         -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
         FROM public.impacto_ecologico)
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          AS co2_evitado_kg
```

## dashboard.dashboardAgendamentosResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
        -- Converte o valor para o tipo PostgreSQL indicado por ::, preservando compatibilidade do resultado ou filtro.
        status::text AS status,
        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        COUNT(*)::integer AS quantidade
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.agendamento
      -- Agrupa linhas para produzir contagens ou agregações por esse campo.
      GROUP BY status
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY status
```

## feedback.criar

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.denuncia
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       (usuario_id, ponto_id, motivo, status)
     -- Seleciona os campos ou expressões que serão retornados ao Repository.
     SELECT $1, p.id, $3, 'ABERTA'
     -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
     FROM public.ponto_coleta p
     -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
     WHERE p.id = $2
     -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
     RETURNING id, ponto_id, motivo, status, data_criacao
```

## feedback.listarPorUsuario

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT d.id, d.ponto_id, p.nome AS ponto_nome,
            -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
            d.motivo, d.status, d.data_criacao
     -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
     FROM public.denuncia d
     -- Associa registros de outra tabela conforme a condição de vínculo.
     JOIN public.ponto_coleta p ON p.id = d.ponto_id
     -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
     WHERE d.usuario_id = $1
     -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
     ORDER BY d.data_criacao DESC
```

## gestor.listarMeusPontosResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         p.id,
         -- Vínculo do ponto com seu gestor responsável.
         p.gestor_id,
         -- Nome legível do registro consultado ou persistido.
         p.nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         p.tipo_entidade,
         -- Endereço textual do ponto de coleta.
         p.endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(p.geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(p.geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         p.capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         p.status_homologacao,
         -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
         p.ativo,
         -- Escolhe o primeiro valor não nulo, mantendo o padrão definido nesta expressão.
         COALESCE(
           -- Agrupa valores relacionados em um array; filtros e DISTINCT controlam ausências ou repetições.
           ARRAY_AGG(DISTINCT c.nome)
             -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
             FILTER (WHERE c.nome IS NOT NULL),
           -- Converte o valor para o tipo PostgreSQL indicado por ::, preservando compatibilidade do resultado ou filtro.
           ARRAY[]::text[]
         -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
         ) AS materiais
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta p
       -- Associa dados opcionais, preservando a linha principal mesmo sem correspondência.
       LEFT JOIN public.ponto_categoria pc
         -- Define a condição de correspondência entre as tabelas do JOIN.
         ON pc.ponto_id = p.id
       -- Associa dados opcionais, preservando a linha principal mesmo sem correspondência.
       LEFT JOIN public.categoria_material c
         -- Define a condição de correspondência entre as tabelas do JOIN.
         ON c.id = pc.categoria_id
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE p.gestor_id = $1
       -- Agrupa linhas para produzir contagens ou agregações por esse campo.
       GROUP BY p.id
       -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
       ORDER BY p.id DESC
```

## gestor.cadastrarMeuPontoGestor

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.usuario
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND tipo_perfil::text = 'GESTOR'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND status_homologacao::text = 'HOMOLOGADO'
```

## gestor.cadastrarMeuPontoTipo

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.tipo_entidade
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE nome = $1
```

## gestor.cadastrarMeuPontoCategorias

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE nome = ANY($1::varchar[])
```

## gestor.cadastrarMeuPontoInsercao

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.ponto_coleta (
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         geolocalizacao,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao,
         -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
         ativo
       -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
       )
       -- Fornece os valores posicionais para as colunas da inserção.
       VALUES (
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         $1, $2, $3, $4,
         -- Associa o sistema de referência geográfica ao ponto; 4326 corresponde às coordenadas GPS usadas aqui.
         ST_SetSRID(
           -- Cria ponto PostGIS na ordem longitude, latitude, antes de definir o SRID e geography.
           ST_MakePoint($5, $6),
           -- Usa o SRID 4326, referência das coordenadas geográficas de latitude e longitude.
           4326
         -- Converte o ponto para o tipo geography do PostGIS no esquema de extensões existente.
         )::extensions.geography,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         $7, 'PENDENTE', TRUE
       -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
       )
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao,
         -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
         ativo
```

## gestor.cadastrarMeuPontoConsulta5

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.ponto_categoria (
           -- Vínculo do registro com o ponto de coleta.
           ponto_id,
           -- Categoria de material aceita pelo ponto ou associada ao agendamento.
           categoria_id
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
         -- Fornece os valores posicionais para as colunas da inserção.
         VALUES ($1, $2)
```

## gestor.editarMeuPontoExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao,
         -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
         ativo
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND gestor_id = $2
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE
```

## gestor.editarMeuPontoMateriaisAnteriores

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT c.nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_categoria pc
       -- Associa registros de outra tabela conforme a condição de vínculo.
       JOIN public.categoria_material c
         -- Define a condição de correspondência entre as tabelas do JOIN.
         ON c.id = pc.categoria_id
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE pc.ponto_id = $1
       -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
       ORDER BY c.nome
```

## gestor.editarMeuPontoTipo

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.tipo_entidade
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE nome = $1
```

## gestor.editarMeuPontoCategorias

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.categoria_material
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE nome = ANY($1::varchar[])
```

## gestor.editarMeuPontoAtualizado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.ponto_coleta
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       SET
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         nome = $1,
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         tipo_entidade = $2,
         -- Finaliza a expressão condicional CASE.
         endereco = $3,
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         geolocalizacao =
           -- Associa o sistema de referência geográfica ao ponto; 4326 corresponde às coordenadas GPS usadas aqui.
           ST_SetSRID(
             -- Cria ponto PostGIS na ordem longitude, latitude, antes de definir o SRID e geography.
             ST_MakePoint($4, $5),
             -- Usa o SRID 4326, referência das coordenadas geográficas de latitude e longitude.
             4326
           -- Converte o ponto para o tipo geography do PostGIS no esquema de extensões existente.
           )::extensions.geography,
         -- Compara ou atribui o campo ao valor indicado, conforme esteja no filtro ou na cláusula SET.
         capacidade_recebimento = $6
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE id = $7
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND gestor_id = $8
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Vínculo do ponto com seu gestor responsável.
         gestor_id,
         -- Nome legível do registro consultado ou persistido.
         nome,
         -- Tipo de entidade armazenado no cadastro do ponto.
         tipo_entidade,
         -- Finaliza a expressão condicional CASE.
         endereco,
         -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
         ST_Y(geolocalizacao::geometry) AS latitude,
         -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
         ST_X(geolocalizacao::geometry) AS longitude,
         -- Capacidade de recebimento cadastrada para o ponto.
         capacidade_recebimento,
         -- Situação de homologação do usuário ou ponto.
         status_homologacao,
         -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
         ativo
```

## gestor.editarMeuPontoConsulta6

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.ponto_categoria
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE ponto_id = $1
```

## gestor.editarMeuPontoConsulta7

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.ponto_categoria (
           -- Vínculo do registro com o ponto de coleta.
           ponto_id,
           -- Categoria de material aceita pelo ponto ou associada ao agendamento.
           categoria_id
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
         -- Fornece os valores posicionais para as colunas da inserção.
         VALUES ($1, $2)
```

## gestor.alterarStatusAtivoMeuPontoExistente

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         p.id,
         -- Nome legível do registro consultado ou persistido.
         p.nome,
         -- Vínculo do ponto com seu gestor responsável.
         p.gestor_id,
         -- Situação de homologação do usuário ou ponto.
         p.status_homologacao,
         -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
         p.ativo
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.ponto_coleta AS p
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE p.id = $1
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND p.gestor_id = $2
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND p.status_homologacao::text = 'HOMOLOGADO'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND EXISTS (
           -- Seleciona os campos ou expressões que serão retornados ao Repository.
           SELECT 1
           -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
           FROM public.usuario AS u
           -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
           WHERE u.id = $2
             -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
             AND u.tipo_perfil::text = 'GESTOR'
             -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
             AND u.status_homologacao::text = 'HOMOLOGADO'
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
       -- Bloqueia as linhas selecionadas até commit/rollback para coordenar alterações concorrentes.
       FOR UPDATE OF p
```

## gestor.alterarStatusAtivoMeuPontoResultado

```sql
-- Atualiza a tabela indicada; os campos e o filtro são definidos nas cláusulas seguintes.
UPDATE public.ponto_coleta AS p
       -- Define o valor atribuído a uma coluna nesta atualização.
       SET ativo = $1
       -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
       WHERE p.id = $2
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND p.gestor_id = $3
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND p.status_homologacao::text = 'HOMOLOGADO'
         -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
         AND EXISTS (
           -- Seleciona os campos ou expressões que serão retornados ao Repository.
           SELECT 1
           -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
           FROM public.usuario AS u
           -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
           WHERE u.id = $3
             -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
             AND u.tipo_perfil::text = 'GESTOR'
             -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
             AND u.status_homologacao::text = 'HOMOLOGADO'
         -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
         )
       -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
       RETURNING
         -- Identificador do registro na projeção ou na condição da consulta.
         p.id,
         -- Nome legível do registro consultado ou persistido.
         p.nome,
         -- Vínculo do ponto com seu gestor responsável.
         p.gestor_id,
         -- Situação de homologação do usuário ou ponto.
         p.status_homologacao,
         -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
         p.ativo
```

## gestor.listarTiposEntidadeGestorResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome FROM public.tipo_entidade ORDER BY nome
```

## gestor.listarMateriaisGestorResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome FROM public.categoria_material ORDER BY nome
```

## historico.listarHistoricoResultadoTotal

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT COUNT(*)::integer AS total
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.historico_atividades
        -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
        WHERE usuario_perfil = $1
```

## historico.listarHistoricoResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
         -- Identificador do registro na projeção ou na condição da consulta.
         id,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         usuario_id,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         usuario_nome,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         usuario_perfil,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         acao,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         entidade,
         -- Identificador textual do registro afetado na auditoria.
         registro_id,
         -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
         descricao,
         -- Estado anterior do registro para o histórico administrativo.
         dados_anteriores,
         -- Estado posterior à operação para o histórico administrativo.
         dados_novos,
         -- Data/hora da atividade ou do agendamento.
         data_hora
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.historico_atividades
        -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
        WHERE usuario_perfil = $1
       -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
       ORDER BY data_hora DESC, id DESC
       -- Limita a quantidade de linhas retornadas nesta página da consulta.
       LIMIT $2
       -- Pula a quantidade de linhas anterior ao início da página solicitada.
       OFFSET $3
```

## impactoCalculo.buscarAgendamento

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT a.id, a.cidadao_id, a.peso_kg, a.status::text AS status,
            -- Fator de CO₂ da categoria; a aplicação não inventa esse valor.
            c.agua_l_por_kg, c.co2_kg_por_kg
       -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
       FROM public.agendamento a
       -- Associa registros de outra tabela conforme a condição de vínculo.
       JOIN public.categoria_material c ON c.id = a.categoria_id
      -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
      WHERE a.id = $1
```

## impactoCalculo.inserir

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.impacto_ecologico
       -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
       (cidadao_id, agendamento_id, agua_preservada_l, co2_evitado_kg, data_calculo)
     -- Fornece os valores posicionais para as colunas da inserção.
     VALUES ($1, $2, $3, $4, NOW())
     -- Trata conflito de unicidade para não duplicar um registro já existente.
     ON CONFLICT (agendamento_id) DO NOTHING
     -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
     RETURNING id, agendamento_id, agua_preservada_l, co2_evitado_kg, data_calculo
```

## impactoCalculo.remover

```sql
-- Remove os registros da tabela que satisfizerem o filtro desta consulta.
DELETE FROM public.impacto_ecologico WHERE agendamento_id = $1
```

## impacto.consultarMeuImpactoResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
        -- Conta registros do conjunto filtrado; o cast, quando presente, mantém o tipo do contrato.
        COUNT(*)::integer AS total_registros,
        -- Soma os indicadores do conjunto; COALESCE mantém o padrão quando não há valores.
        COALESCE(SUM(i.agua_preservada_l), 0) AS agua_preservada_l,
        -- Soma os indicadores do conjunto; COALESCE mantém o padrão quando não há valores.
        COALESCE(SUM(i.co2_evitado_kg), 0) AS co2_evitado_kg
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.impacto_ecologico i
      -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
      WHERE i.cidadao_id = $1
```

## impacto.listarHistoricoImpactoResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT
        -- Identificador do registro na projeção ou na condição da consulta.
        i.id,
        -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
        i.agendamento_id,
        -- Indicador de água preservada, medido em litros.
        i.agua_preservada_l,
        -- Indicador de CO₂ evitado, medido em kg.
        i.co2_evitado_kg,
        -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
        i.data_calculo
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.impacto_ecologico i
      -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
      WHERE i.cidadao_id = $1
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY i.data_calculo DESC
```

## mapas.buscarPontoPublico

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT p.id, p.nome, p.endereco,
            -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
            ST_Y(p.geolocalizacao::geometry) AS latitude,
            -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
            ST_X(p.geolocalizacao::geometry) AS longitude
     -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
     FROM public.ponto_coleta p
     -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
     WHERE p.id = $1
       -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
       AND p.status_homologacao::text = 'HOMOLOGADO'
       -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
       AND p.ativo = TRUE
```

## pontos.listarPontosResultado

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT DISTINCT
        -- Identificador do registro na projeção ou na condição da consulta.
        p.id,
        -- Nome legível do registro consultado ou persistido.
        p.nome,
        -- Tipo de entidade armazenado no cadastro do ponto.
        p.tipo_entidade,
        -- Endereço textual do ponto de coleta.
        p.endereco,
        -- Extrai a coordenada Y, latitude, da geometria de localização do ponto.
        ST_Y(p.geolocalizacao::geometry) AS latitude,
        -- Extrai a coordenada X, longitude, da geometria de localização do ponto.
        ST_X(p.geolocalizacao::geometry) AS longitude,
        -- Capacidade de recebimento cadastrada para o ponto.
        p.capacidade_recebimento,
        -- Situação de homologação do usuário ou ponto.
        p.status_homologacao,
        -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
        p.ativo
      -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
      FROM public.ponto_coleta p
      -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
      WHERE p.status_homologacao::text = 'HOMOLOGADO'
        -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
        AND p.ativo = TRUE
        -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
        AND (
          -- Converte o valor para o tipo PostgreSQL indicado por ::, preservando compatibilidade do resultado ou filtro.
          $1::text IS NULL
          -- Permite esta condição como alternativa ao ramo anterior do filtro.
          OR p.nome ILIKE '%' || $1 || '%'
          -- Permite esta condição como alternativa ao ramo anterior do filtro.
          OR p.endereco ILIKE '%' || $1 || '%'
        -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
        )
        -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
        AND (
          -- Converte o valor para o tipo PostgreSQL indicado por ::, preservando compatibilidade do resultado ou filtro.
          $2::text IS NULL
          -- Permite esta condição como alternativa ao ramo anterior do filtro.
          OR EXISTS (
            -- Seleciona os campos ou expressões que serão retornados ao Repository.
            SELECT 1
            -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
            FROM public.ponto_categoria pc
            -- Associa registros de outra tabela conforme a condição de vínculo.
            JOIN public.categoria_material c
              -- Define a condição de correspondência entre as tabelas do JOIN.
              ON c.id = pc.categoria_id
            -- Inicia o filtro dos registros permitidos para a consulta ou alteração.
            WHERE pc.ponto_id = p.id
              -- Acrescenta uma condição que também precisa ser verdadeira para o registro ser aceito.
              AND c.nome ILIKE '%' || $2 || '%'
          -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
          )
        -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
        )
      -- Define a ordenação; ASC cresce e DESC apresenta os maiores ou mais recentes primeiro.
      ORDER BY p.id
```

## pontos.cadastrarPontoResultado

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.ponto_coleta
        -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
        (
          -- Vínculo do ponto com seu gestor responsável.
          gestor_id,
          -- Nome legível do registro consultado ou persistido.
          nome,
          -- Tipo de entidade armazenado no cadastro do ponto.
          tipo_entidade,
          -- Finaliza a expressão condicional CASE.
          endereco,
          -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
          geolocalizacao,
          -- Capacidade de recebimento cadastrada para o ponto.
          capacidade_recebimento,
          -- Situação de homologação do usuário ou ponto.
          status_homologacao,
          -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
          ativo
        -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
        )
      -- Fornece os valores posicionais para as colunas da inserção.
      VALUES (
        -- Usa um valor posicional vinculado pelo JDBC; o número indica a posição do argumento do Service.
        $1,
        -- Usa um valor posicional vinculado pelo JDBC; o número indica a posição do argumento do Service.
        $2,
        -- Usa um valor posicional vinculado pelo JDBC; o número indica a posição do argumento do Service.
        $3,
        -- Usa um valor posicional vinculado pelo JDBC; o número indica a posição do argumento do Service.
        $4,
        -- Associa o sistema de referência geográfica ao ponto; 4326 corresponde às coordenadas GPS usadas aqui.
        ST_SetSRID(
          -- Cria ponto PostGIS na ordem longitude, latitude, antes de definir o SRID e geography.
          ST_MakePoint($5, $6),
          -- Usa o SRID 4326, referência das coordenadas geográficas de latitude e longitude.
          4326
        -- Converte o ponto para o tipo geography do PostGIS no esquema de extensões existente.
        )::extensions.geography,
        -- Usa um valor posicional vinculado pelo JDBC; o número indica a posição do argumento do Service.
        $7,
        -- Fornece um valor literal de situação, tipo ou padrão definido pela consulta da aplicação.
        'PENDENTE',
        -- Inclui este campo ou expressão na projeção, nos valores ou no grupo SQL aberto acima.
        TRUE
      -- Fecha ou delimita o grupo de campos, valores ou subconsulta iniciado acima.
      )
      -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
      RETURNING
        -- Identificador do registro na projeção ou na condição da consulta.
        id,
        -- Vínculo do ponto com seu gestor responsável.
        gestor_id,
        -- Nome legível do registro consultado ou persistido.
        nome,
        -- Finaliza a expressão condicional CASE.
        endereco,
        -- Capacidade de recebimento cadastrada para o ponto.
        capacidade_recebimento,
        -- Situação de homologação do usuário ou ponto.
        status_homologacao,
        -- Disponibilidade do ponto, considerada no filtro das consultas públicas.
        ativo
```

## usuarios.emailExiste

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id FROM public.usuario WHERE LOWER(email) = $1
```

## usuarios.criar

```sql
-- Inicia a inserção na tabela indicada; valores são vinculados separadamente pelo JDBC.
INSERT INTO public.usuario (nome, email, senha_hash, tipo_perfil)
     -- Fornece os valores posicionais para as colunas da inserção.
     VALUES ($1, $2, $3, $4)
     -- Devolve campos dos registros efetivamente inseridos, atualizados ou removidos.
     RETURNING id, nome, email, tipo_perfil, status_homologacao, data_cadastro
```

## usuarios.buscarParaLogin

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, email, senha_hash, tipo_perfil, status_homologacao
     -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
     FROM public.usuario WHERE LOWER(email) = $1
```

## usuarios.buscarPorId

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id, nome, email, tipo_perfil, status_homologacao
     -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
     FROM public.usuario WHERE id = $1
```

## conteudos.listar

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT ce.id, ce.titulo, ce.tipo, ce.corpo_texto,
                       -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
                       ce.categoria_id, cm.nome AS categoria_nome
                -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
                FROM public.conteudo_educativo ce
                -- Associa dados opcionais, preservando a linha principal mesmo sem correspondência.
                LEFT JOIN public.categoria_material cm ON cm.id = ce.categoria_id WHERE ($1::text IS NULL OR cm.nome ILIKE '%' || $1 || '%') ORDER BY ce.id
```

## conteudos.buscarPorId

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT ce.id, ce.titulo, ce.tipo, ce.corpo_texto,
                       -- Define o alias (nome de saída) da expressão, que se torna chave do JSON retornado.
                       ce.categoria_id, cm.nome AS categoria_nome
                -- Indica a tabela ou subconsulta que fornece os dados para este trecho SQL.
                FROM public.conteudo_educativo ce
                -- Associa dados opcionais, preservando a linha principal mesmo sem correspondência.
                LEFT JOIN public.categoria_material cm ON cm.id = ce.categoria_id WHERE ce.id = $1
```

## historico.total.semBusca

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT COUNT(*)::integer AS total FROM public.historico_atividades  WHERE usuario_perfil = $1
```

## historico.listar.semBusca

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id,usuario_id,usuario_nome,usuario_perfil,acao,entidade,registro_id,descricao,dados_anteriores,dados_novos,data_hora FROM public.historico_atividades  WHERE usuario_perfil = $1  ORDER BY data_hora DESC,id DESC LIMIT $2 OFFSET $3
```

## historico.total.comBusca

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT COUNT(*)::integer AS total FROM public.historico_atividades  WHERE usuario_perfil = $1  AND (usuario_nome ILIKE $2 OR acao ILIKE $2 OR entidade ILIKE $2 OR registro_id ILIKE $2 OR descricao ILIKE $2 OR dados_anteriores::text ILIKE $2 OR dados_novos::text ILIKE $2)
```

## historico.listar.comBusca

```sql
-- Seleciona os campos ou expressões que serão retornados ao Repository.
SELECT id,usuario_id,usuario_nome,usuario_perfil,acao,entidade,registro_id,descricao,dados_anteriores,dados_novos,data_hora FROM public.historico_atividades  WHERE usuario_perfil = $1  AND (usuario_nome ILIKE $2 OR acao ILIKE $2 OR entidade ILIKE $2 OR registro_id ILIKE $2 OR descricao ILIKE $2 OR dados_anteriores::text ILIKE $2 OR dados_novos::text ILIKE $2) ORDER BY data_hora DESC,id DESC LIMIT $3 OFFSET $4
```
