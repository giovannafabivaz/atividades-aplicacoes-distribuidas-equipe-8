
const pool = require("../config/database");

/**
 * HISTÓRICO DE ATIVIDADES ADMINISTRATIVAS
 *
 * Registra somente ações realizadas por:
 * - ADMINISTRADOR
 * - GESTOR
 *
 * Esta função utiliza a conexão da transação principal.
 * Assim, a ação e seu histórico são salvos juntos.
 */
async function registrarHistorico(
  cliente,
  req,
  {
    acao,
    entidade,
    registroId,
    descricao,
    dadosAnteriores = null,
    dadosNovos = null
  }
) {
  const usuarioId = Number(req.usuario?.id);
  const perfil = req.usuario?.tipo_perfil;

  if (
    !Number.isInteger(usuarioId) ||
    usuarioId <= 0 ||
    !["ADMINISTRADOR", "GESTOR"].includes(perfil)
  ) {
    throw new Error(
      "Responsável inválido para o histórico administrativo."
    );
  }

  const consultaResponsavel = await cliente.query(
    `SELECT id, nome, tipo_perfil
     FROM public.usuario
     WHERE id = $1`,
    [usuarioId]
  );

  if (!consultaResponsavel.rows.length) {
    throw new Error(
      "Responsável pela ação administrativa não encontrado."
    );
  }

  const responsavel = consultaResponsavel.rows[0];

  if (responsavel.tipo_perfil !== perfil) {
    throw new Error(
      "Perfil do responsável incompatível com a autenticação."
    );
  }

  await cliente.query(
    `INSERT INTO public.historico_atividades (
       usuario_id,
       usuario_nome,
       usuario_perfil,
       acao,
       entidade,
       registro_id,
       descricao,
       dados_anteriores,
       dados_novos
     )
     VALUES (
       $1, $2, $3, $4, $5, $6, $7,
       $8::jsonb, $9::jsonb
     )`,
    [
      responsavel.id,
      responsavel.nome,
      perfil,
      acao,
      entidade,
      String(registroId),
      descricao,
      dadosAnteriores === null
        ? null
        : JSON.stringify(dadosAnteriores),
      dadosNovos === null
        ? null
        : JSON.stringify(dadosNovos)
    ]
  );
}

/**
 * 1. LISTAR PENDENTES
 *
 * Apenas consulta usuários e pontos pendentes.
 * Não gera histórico.
 */
async function listarPendentes(req, res) {
  try {
    const usuarios = await pool.query(`
      SELECT id, nome, email, tipo_perfil, status_homologacao
      FROM public.usuario
      WHERE status_homologacao::text = 'PENDENTE'
      ORDER BY id
    `);

    const pontos = await pool.query(`
      SELECT id, nome, endereco, gestor_id, status_homologacao
      FROM public.ponto_coleta
      WHERE status_homologacao::text = 'PENDENTE'
      ORDER BY id
    `);

    return res.json({
      usuarios: usuarios.rows,
      pontos: pontos.rows
    });

  } catch (erro) {
    console.error("Erro ao listar pendentes:", erro.message);

    return res.status(500).json({
      erro: "Erro ao listar pendentes"
    });
  }
}

/**
 * 2. HOMOLOGAR OU REJEITAR USUÁRIO
 *
 * Mantém as regras originais:
 * - Apenas usuários pendentes.
 * - Não altera administradores.
 * - Não permite rejeitar a própria conta.
 *
 * Registra:
 * - HOMOLOGAR_USUARIO
 * - REJEITAR_USUARIO
 */
async function homologarUsuario(req, res) {
  const id = Number(req.params.id);
  const { status } = req.body || {};

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    !["HOMOLOGADO", "REJEITADO"].includes(status)
  ) {
    return res.status(400).json({
      erro: "Dados inválidos"
    });
  }

  if (id === Number(req.usuario.id) && status === "REJEITADO") {
    return res.status(400).json({
      erro: "Não é permitido rejeitar o próprio usuário"
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `UPDATE public.usuario
       SET status_homologacao = $1
       WHERE id = $2
         AND tipo_perfil::text <> 'ADMINISTRADOR'
         AND status_homologacao::text = 'PENDENTE'
       RETURNING id, nome, tipo_perfil, status_homologacao`,
      [status, id]
    );

    if (!resultado.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Usuário pendente não encontrado"
      });
    }

    const usuario = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao:
        status === "HOMOLOGADO"
          ? "HOMOLOGAR_USUARIO"
          : "REJEITAR_USUARIO",
      entidade: "USUARIO",
      registroId: usuario.id,
      descricao:
        status === "HOMOLOGADO"
          ? `Usuário ${usuario.nome} (#${usuario.id}) homologado.`
          : `Usuário ${usuario.nome} (#${usuario.id}) rejeitado.`,
      dadosAnteriores: {
        nome: usuario.nome,
        tipo_perfil: usuario.tipo_perfil,
        status_homologacao: "PENDENTE"
      },
      dadosNovos: {
        nome: usuario.nome,
        tipo_perfil: usuario.tipo_perfil,
        status_homologacao: status
      }
    });

    await cliente.query("COMMIT");

    return res.json({
      mensagem: "Homologação do usuário atualizada",
      usuario
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer homologação de usuário:",
          erroRollback.message
        );
      }
    }

    console.error("Erro ao homologar usuário:", erro.message);

    return res.status(500).json({
      erro: "Erro ao homologar usuário"
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 3. HOMOLOGAR OU REJEITAR PONTO
 *
 * Mantém as regras originais:
 * - Apenas pontos pendentes.
 * - O gestor precisa estar homologado.
 *
 * Registra:
 * - HOMOLOGAR_PONTO
 * - REJEITAR_PONTO
 */
async function homologarPonto(req, res) {
  const id = Number(req.params.id);
  const { status } = req.body || {};

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    !["HOMOLOGADO", "REJEITADO"].includes(status)
  ) {
    return res.status(400).json({
      erro: "Dados inválidos"
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `UPDATE public.ponto_coleta p
       SET status_homologacao = $1
       FROM public.usuario u
       WHERE p.id = $2
         AND p.gestor_id = u.id
         AND u.tipo_perfil::text = 'GESTOR'
         AND u.status_homologacao::text = 'HOMOLOGADO'
         AND p.status_homologacao::text = 'PENDENTE'
       RETURNING
         p.id,
         p.nome,
         p.gestor_id,
         p.status_homologacao`,
      [status, id]
    );

    if (!resultado.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Ponto pendente não encontrado ou gestor não homologado"
      });
    }

    const ponto = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao:
        status === "HOMOLOGADO"
          ? "HOMOLOGAR_PONTO"
          : "REJEITAR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: ponto.id,
      descricao:
        status === "HOMOLOGADO"
          ? `Ponto de coleta ${ponto.nome} (#${ponto.id}) homologado.`
          : `Ponto de coleta ${ponto.nome} (#${ponto.id}) rejeitado.`,
      dadosAnteriores: {
        nome: ponto.nome,
        gestor_id: ponto.gestor_id,
        status_homologacao: "PENDENTE"
      },
      dadosNovos: {
        nome: ponto.nome,
        gestor_id: ponto.gestor_id,
        status_homologacao: status
      }
    });

    await cliente.query("COMMIT");

    return res.json({
      mensagem: "Homologação do ponto atualizada",
      ponto: {
        id: ponto.id,
        nome: ponto.nome,
        status_homologacao: ponto.status_homologacao
      }
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer homologação de ponto:",
          erroRollback.message
        );
      }
    }

    console.error("Erro ao homologar ponto:", erro.message);

    return res.status(500).json({
      erro: "Erro ao homologar ponto"
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 4. LISTAR TODOS OS PONTOS
 *
 * Apenas consulta.
 * Não gera histórico.
 */
async function listarTodosPontos(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT
        p.id,
        p.gestor_id,
        p.nome,
        p.tipo_entidade,
        p.endereco,
        ST_Y(p.geolocalizacao::geometry) AS latitude,
        ST_X(p.geolocalizacao::geometry) AS longitude,
        p.capacidade_recebimento,
        p.status_homologacao,
        COALESCE(
          ARRAY_AGG(DISTINCT c.nome)
            FILTER (WHERE c.nome IS NOT NULL),
          ARRAY[]::text[]
        ) AS materiais
      FROM public.ponto_coleta p
      LEFT JOIN public.ponto_categoria pc
        ON pc.ponto_id = p.id
      LEFT JOIN public.categoria_material c
        ON c.id = pc.categoria_id
      GROUP BY p.id
      ORDER BY p.id DESC
    `);

    return res.json(resultado.rows);

  } catch (erro) {
    console.error(
      "Erro ao listar todos os pontos:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao consultar pontos administrativos"
    });
  }
}

/**
 * 5. CADASTRAR PONTO ADMINISTRATIVO
 *
 * Mantém:
 * - Validação dos dados.
 * - Verificação do gestor homologado.
 * - Verificação das categorias.
 * - Cadastro das associações de materiais.
 * - Status inicial PENDENTE.
 *
 * Registra:
 * - CADASTRAR_PONTO
 */
async function cadastrarPontoAdmin(req, res) {
  const {
    gestor_id,
    nome,
    tipo_entidade,
    endereco,
    latitude,
    longitude,
    capacidade_recebimento,
    materiais
  } = req.body || {};

  const gestorId = Number(gestor_id);
  const lat = Number(latitude);
  const lon = Number(longitude);
  const capacidade = Number(capacidade_recebimento);

  if (
    !Number.isInteger(gestorId) ||
    gestorId <= 0 ||
    typeof nome !== "string" ||
    !nome.trim() ||
    typeof tipo_entidade !== "string" ||
    !tipo_entidade.trim() ||
    tipo_entidade.trim().length > 50 ||
    typeof endereco !== "string" ||
    !endereco.trim() ||
    latitude === null ||
    latitude === undefined ||
    latitude === "" ||
    longitude === null ||
    longitude === undefined ||
    longitude === "" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180 ||
    capacidade_recebimento === null ||
    capacidade_recebimento === undefined ||
    capacidade_recebimento === "" ||
    !Number.isInteger(capacidade) ||
    capacidade < 0 ||
    !Array.isArray(materiais) ||
    materiais.length === 0 ||
    !materiais.every(
      m => typeof m === "string" && m.trim().length > 0
    )
  ) {
    return res.status(400).json({
      erro: "Preencha todos os campos e selecione os materiais aceitos."
    });
  }

  const materiaisUnicos = [...new Set(materiais)];

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const gestor = await cliente.query(
      `SELECT id
       FROM public.usuario
       WHERE id = $1
         AND tipo_perfil::text = 'GESTOR'
         AND status_homologacao::text = 'HOMOLOGADO'`,
      [gestorId]
    );

    if (!gestor.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(400).json({
        erro: "Selecione um gestor homologado válido."
      });
    }

    const categorias = await cliente.query(
      `SELECT id, nome
       FROM public.categoria_material
       WHERE nome = ANY($1::varchar[])`,
      [materiaisUnicos]
    );

    if (categorias.rows.length !== materiaisUnicos.length) {
      await cliente.query("ROLLBACK");

      return res.status(400).json({
        erro: "Uma ou mais categorias de material não existem no banco."
      });
    }

    const insercao = await cliente.query(
      `INSERT INTO public.ponto_coleta (
         gestor_id,
         nome,
         tipo_entidade,
         endereco,
         geolocalizacao,
         capacidade_recebimento,
         status_homologacao
       )
       VALUES (
         $1, $2, $3, $4,
         ST_SetSRID(ST_MakePoint($5, $6), 4326)::extensions.geography,
         $7, 'PENDENTE'
       )
       RETURNING
         id,
         gestor_id,
         nome,
         tipo_entidade,
         endereco,
         ST_Y(geolocalizacao::geometry) AS latitude,
         ST_X(geolocalizacao::geometry) AS longitude,
         capacidade_recebimento,
         status_homologacao`,
      [
        gestorId,
        nome.trim(),
        tipo_entidade.trim(),
        endereco.trim(),
        lon,
        lat,
        capacidade
      ]
    );

    const ponto = insercao.rows[0];

    for (const categoria of categorias.rows) {
      await cliente.query(
        `INSERT INTO public.ponto_categoria (
           ponto_id,
           categoria_id
         )
         VALUES ($1, $2)`,
        [ponto.id, categoria.id]
      );
    }

    const nomesMateriais = categorias.rows.map(
      categoria => categoria.nome
    );

    await registrarHistorico(cliente, req, {
      acao: "CADASTRAR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: ponto.id,
      descricao:
        `Ponto de coleta ${ponto.nome} (#${ponto.id}) cadastrado.`,
      dadosAnteriores: null,
      dadosNovos: {
        ...ponto,
        materiais: nomesMateriais
      }
    });

    await cliente.query("COMMIT");

    return res.status(201).json({
      mensagem: "Ponto cadastrado e enviado para homologação.",
      ponto: {
        ...ponto,
        materiais: nomesMateriais
      }
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer cadastro de ponto:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao cadastrar ponto administrativo:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao cadastrar ponto de coleta."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 6. EDITAR PONTO DE COLETA
 *
 * Mantém:
 * - Validação de todos os campos.
 * - Verificação do gestor.
 * - Verificação do tipo de entidade.
 * - Verificação dos materiais.
 * - Atualização das associações de materiais.
 *
 * Registra:
 * - EDITAR_PONTO
 *
 * Salva os dados anteriores e novos.
 */
async function editarPontoAdmin(req, res) {
  const id = Number(req.params.id);

  const {
    gestor_id,
    nome,
    tipo_entidade,
    endereco,
    latitude,
    longitude,
    capacidade_recebimento,
    materiais
  } = req.body || {};

  const gestorId = Number(gestor_id);
  const lat = Number(latitude);
  const lon = Number(longitude);
  const capacidade = Number(capacidade_recebimento);

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    !Number.isInteger(gestorId) ||
    gestorId <= 0 ||
    typeof nome !== "string" ||
    !nome.trim() ||
    typeof tipo_entidade !== "string" ||
    !tipo_entidade.trim() ||
    tipo_entidade.trim().length > 50 ||
    typeof endereco !== "string" ||
    !endereco.trim() ||
    latitude === null ||
    latitude === undefined ||
    latitude === "" ||
    longitude === null ||
    longitude === undefined ||
    longitude === "" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180 ||
    capacidade_recebimento === null ||
    capacidade_recebimento === undefined ||
    capacidade_recebimento === "" ||
    !Number.isInteger(capacidade) ||
    capacidade < 0 ||
    !Array.isArray(materiais) ||
    materiais.length === 0 ||
    !materiais.every(
      m => typeof m === "string" && m.trim().length > 0
    )
  ) {
    return res.status(400).json({
      erro: "Preencha corretamente os dados do ponto de coleta."
    });
  }

  const materiaisUnicos = [...new Set(materiais)];

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    // Busca e bloqueia o ponto durante a edição.
    const pontoExistente = await cliente.query(
      `SELECT
         id,
         gestor_id,
         nome,
         tipo_entidade,
         endereco,
         ST_Y(geolocalizacao::geometry) AS latitude,
         ST_X(geolocalizacao::geometry) AS longitude,
         capacidade_recebimento,
         status_homologacao
       FROM public.ponto_coleta
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (!pontoExistente.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Ponto de coleta não encontrado."
      });
    }

    const dadosAnteriores = pontoExistente.rows[0];

    // Recupera os materiais antigos para a auditoria.
    const materiaisAnteriores = await cliente.query(
      `SELECT c.nome
       FROM public.ponto_categoria pc
       JOIN public.categoria_material c
         ON c.id = pc.categoria_id
       WHERE pc.ponto_id = $1
       ORDER BY c.nome`,
      [id]
    );

    const gestor = await cliente.query(
      `SELECT id
       FROM public.usuario
       WHERE id = $1
         AND tipo_perfil::text = 'GESTOR'
         AND status_homologacao::text = 'HOMOLOGADO'`,
      [gestorId]
    );

    if (!gestor.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(400).json({
        erro: "Selecione um gestor homologado válido."
      });
    }

    const tipoCadastrado = await cliente.query(
      `SELECT id
       FROM public.tipo_entidade
       WHERE nome = $1`,
      [tipo_entidade.trim()]
    );

    if (!tipoCadastrado.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(400).json({
        erro: "O tipo de entidade selecionado não existe."
      });
    }

    const categorias = await cliente.query(
      `SELECT id, nome
       FROM public.categoria_material
       WHERE nome = ANY($1::varchar[])`,
      [materiaisUnicos]
    );

    if (categorias.rows.length !== materiaisUnicos.length) {
      await cliente.query("ROLLBACK");

      return res.status(400).json({
        erro: "Um ou mais materiais selecionados não existem."
      });
    }

    const atualizacao = await cliente.query(
      `UPDATE public.ponto_coleta
       SET
         gestor_id = $1,
         nome = $2,
         tipo_entidade = $3,
         endereco = $4,
         geolocalizacao =
           ST_SetSRID(
             ST_MakePoint($5, $6),
             4326
           )::extensions.geography,
         capacidade_recebimento = $7
       WHERE id = $8
       RETURNING
         id,
         gestor_id,
         nome,
         tipo_entidade,
         endereco,
         ST_Y(geolocalizacao::geometry) AS latitude,
         ST_X(geolocalizacao::geometry) AS longitude,
         capacidade_recebimento,
         status_homologacao`,
      [
        gestorId,
        nome.trim(),
        tipo_entidade.trim(),
        endereco.trim(),
        lon,
        lat,
        capacidade,
        id
      ]
    );

    // Retira as associações antigas de materiais.
    await cliente.query(
      `DELETE FROM public.ponto_categoria
       WHERE ponto_id = $1`,
      [id]
    );

    // Salva a lista atualizada de materiais.
    for (const categoria of categorias.rows) {
      await cliente.query(
        `INSERT INTO public.ponto_categoria (
           ponto_id,
           categoria_id
         )
         VALUES ($1, $2)`,
        [id, categoria.id]
      );
    }

    const pontoAtualizado = atualizacao.rows[0];

    const nomesMateriaisNovos = categorias.rows.map(
      categoria => categoria.nome
    );

    const nomesMateriaisAnteriores =
      materiaisAnteriores.rows.map(
        categoria => categoria.nome
      );

    await registrarHistorico(cliente, req, {
      acao: "EDITAR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: id,
      descricao:
        `Ponto de coleta ${pontoAtualizado.nome} (#${id}) editado.`,
      dadosAnteriores: {
        ...dadosAnteriores,
        materiais: nomesMateriaisAnteriores
      },
      dadosNovos: {
        ...pontoAtualizado,
        materiais: nomesMateriaisNovos
      }
    });

    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem: "Ponto de coleta atualizado com sucesso.",
      ponto: {
        ...pontoAtualizado,
        materiais: nomesMateriaisNovos
      }
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer edição de ponto:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao editar ponto administrativo:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao atualizar ponto de coleta."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 7. EXCLUIR PONTO DE COLETA
 *
 * Mantém:
 * - Validação do ID.
 * - Exclusão das associações com materiais.
 * - Proteção contra registros vinculados.
 *
 * Registra:
 * - EXCLUIR_PONTO
 *
 * O histórico permanece mesmo após a exclusão.
 */
async function excluirPontoAdmin(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      erro: "ID do ponto de coleta inválido."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `SELECT
         id,
         gestor_id,
         nome,
         tipo_entidade,
         endereco,
         ST_Y(geolocalizacao::geometry) AS latitude,
         ST_X(geolocalizacao::geometry) AS longitude,
         capacidade_recebimento,
         status_homologacao
       FROM public.ponto_coleta
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (!resultado.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Ponto de coleta não encontrado."
      });
    }

    const ponto = resultado.rows[0];

    const materiaisExistentes = await cliente.query(
      `SELECT c.nome
       FROM public.ponto_categoria pc
       JOIN public.categoria_material c
         ON c.id = pc.categoria_id
       WHERE pc.ponto_id = $1
       ORDER BY c.nome`,
      [id]
    );

    // Remove as associações do ponto com os materiais.
    // Os materiais continuam cadastrados no catálogo.
    await cliente.query(
      `DELETE FROM public.ponto_categoria
       WHERE ponto_id = $1`,
      [id]
    );

    // Remove o ponto de coleta.
    // Se houver registros vinculados, o banco impedirá.
    await cliente.query(
      `DELETE FROM public.ponto_coleta
       WHERE id = $1`,
      [id]
    );

    await registrarHistorico(cliente, req, {
      acao: "EXCLUIR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: id,
      descricao:
        `Ponto de coleta ${ponto.nome} (#${id}) excluído.`,
      dadosAnteriores: {
        ...ponto,
        materiais: materiaisExistentes.rows.map(
          categoria => categoria.nome
        )
      },
      dadosNovos: null
    });

    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem: "Ponto de coleta excluído com sucesso.",
      ponto: {
        id: ponto.id,
        nome: ponto.nome
      }
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer exclusão de ponto:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao excluir ponto administrativo:",
      erro.message
    );

    if (erro.code === "23503") {
      return res.status(409).json({
        erro:
          "Este ponto possui registros vinculados e não pode ser excluído."
      });
    }

    return res.status(500).json({
      erro: "Erro ao excluir ponto de coleta."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 8. LISTAR GESTORES HOMOLOGADOS
 *
 * Apenas consulta.
 * Não gera histórico.
 */
async function listarGestoresHomologados(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT id, nome
      FROM public.usuario
      WHERE tipo_perfil::text = 'GESTOR'
        AND status_homologacao::text = 'HOMOLOGADO'
      ORDER BY nome
    `);

    return res.json(resultado.rows);

  } catch (erro) {
    console.error("Erro ao listar gestores:", erro.message);

    return res.status(500).json({
      erro: "Erro ao consultar gestores homologados."
    });
  }
}

/**
 * 9. LISTAR TODOS OS USUÁRIOS
 *
 * Apenas consulta.
 * Não gera histórico.
 */
async function listarTodosUsuarios(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT
        id,
        nome,
        email,
        tipo_perfil,
        status_homologacao
      FROM public.usuario
      ORDER BY id DESC
    `);

    return res.status(200).json(resultado.rows);

  } catch (erro) {
    console.error("Erro ao listar usuários:", erro);

    return res.status(500).json({
      erro: "Erro ao buscar usuários."
    });
  }
}

/**
 * 10. REVERTER REJEIÇÃO DE USUÁRIO
 *
 * Mantém a regra original:
 * - REJEITADO -> PENDENTE
 * - Não altera administradores.
 *
 * Registra:
 * - REVERTER_REJEICAO_USUARIO
 */
async function reverterRejeicaoUsuario(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      erro: "ID do usuário inválido."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `UPDATE public.usuario
       SET status_homologacao = 'PENDENTE'
       WHERE id = $1
         AND tipo_perfil::text <> 'ADMINISTRADOR'
         AND status_homologacao::text = 'REJEITADO'
       RETURNING
         id,
         nome,
         email,
         tipo_perfil,
         status_homologacao`,
      [id]
    );

    if (!resultado.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Usuário rejeitado não encontrado."
      });
    }

    const usuario = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao: "REVERTER_REJEICAO_USUARIO",
      entidade: "USUARIO",
      registroId: usuario.id,
      descricao:
        `Rejeição do usuário ${usuario.nome} (#${usuario.id}) desfeita. Usuário voltou para Pendente.`,
      dadosAnteriores: {
        nome: usuario.nome,
        tipo_perfil: usuario.tipo_perfil,
        status_homologacao: "REJEITADO"
      },
      dadosNovos: {
        nome: usuario.nome,
        tipo_perfil: usuario.tipo_perfil,
        status_homologacao: "PENDENTE"
      }
    });

    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem: "Rejeição revertida com sucesso.",
      usuario
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer reversão de rejeição:",
          erroRollback.message
        );
      }
    }

    console.error("Erro ao reverter rejeição:", erro.message);

    return res.status(500).json({
      erro: "Erro ao reverter rejeição do usuário."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * EXPORTAÇÕES
 *
 * Mantidas todas as funções utilizadas pelas rotas.
 */
module.exports = {
  listarPendentes,
  homologarUsuario,
  homologarPonto,
  listarTodosPontos,
  cadastrarPontoAdmin,
  editarPontoAdmin,
  excluirPontoAdmin,
  listarGestoresHomologados,
  listarTodosUsuarios,
  reverterRejeicaoUsuario
};