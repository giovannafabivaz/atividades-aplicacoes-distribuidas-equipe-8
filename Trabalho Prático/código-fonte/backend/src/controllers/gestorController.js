
const pool = require("../config/database");

// =====================================================
// REGISTRAR HISTÓRICO DE ATIVIDADES DO GESTOR
// =====================================================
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
    !Number.isSafeInteger(usuarioId) ||
    usuarioId <= 0 ||
    perfil !== "GESTOR"
  ) {
    throw new Error(
      "Responsável inválido para o histórico do gestor."
    );
  }

  const resultado = await cliente.query(
    `SELECT id, nome, tipo_perfil
     FROM public.usuario
     WHERE id = $1
       AND tipo_perfil::text = 'GESTOR'`,
    [usuarioId]
  );

  if (!resultado.rows.length) {
    throw new Error(
      "Gestor responsável pela atividade não encontrado."
    );
  }

  const gestor = resultado.rows[0];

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
      gestor.id,
      gestor.nome,
      "GESTOR",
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

// =====================================================
// LISTAR PONTOS DO GESTOR
// =====================================================
async function listarMeusPontos(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT
         p.id,
         p.gestor_id,
         p.nome,
         p.tipo_entidade,
         p.endereco,
         ST_Y(p.geolocalizacao::geometry) AS latitude,
         ST_X(p.geolocalizacao::geometry) AS longitude,
         p.capacidade_recebimento,
         p.status_homologacao,
         p.ativo,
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
       WHERE p.gestor_id = $1
       GROUP BY p.id
       ORDER BY p.id DESC`,
      [req.usuario.id]
    );

    return res.json(resultado.rows);

  } catch (erro) {
    console.error(
      "Erro ao listar pontos do gestor:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao consultar seus pontos de coleta."
    });
  }
}

// =====================================================
// CADASTRAR PONTO DO GESTOR
// =====================================================
async function cadastrarMeuPonto(req, res) {
  const {
    nome,
    tipo_entidade,
    endereco,
    latitude,
    longitude,
    capacidade_recebimento,
    materiais
  } = req.body || {};

  const lat = Number(latitude);
  const lon = Number(longitude);
  const capacidade = Number(capacidade_recebimento);

  if (
    typeof nome !== "string" ||
    !nome.trim() ||
    typeof tipo_entidade !== "string" ||
    !tipo_entidade.trim() ||
    tipo_entidade.trim().length > 50 ||
    typeof endereco !== "string" ||
    !endereco.trim() ||
    latitude == null ||
    latitude === "" ||
    longitude == null ||
    longitude === "" ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lon) ||
    lon < -180 ||
    lon > 180 ||
    capacidade_recebimento == null ||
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
      erro:
        "Preencha todos os campos e selecione ao menos um material aceito."
    });
  }

  const materiaisUnicos = [
    ...new Set(materiais.map(m => m.trim()))
  ];

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    // O gestor responsável é sempre o usuário autenticado.
    const gestor = await cliente.query(
      `SELECT id
       FROM public.usuario
       WHERE id = $1
         AND tipo_perfil::text = 'GESTOR'
         AND status_homologacao::text = 'HOMOLOGADO'`,
      [req.usuario.id]
    );

    if (!gestor.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(403).json({
        erro:
          "Somente gestores homologados podem cadastrar pontos."
      });
    }

    const tipo = await cliente.query(
      `SELECT id
       FROM public.tipo_entidade
       WHERE nome = $1`,
      [tipo_entidade.trim()]
    );

    if (!tipo.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(400).json({
        erro:
          "O tipo de entidade selecionado não está cadastrado."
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
        erro:
          "Um ou mais materiais selecionados não existem no catálogo."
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
         status_homologacao,
         ativo
       )
       VALUES (
         $1, $2, $3, $4,
         ST_SetSRID(
           ST_MakePoint($5, $6),
           4326
         )::extensions.geography,
         $7, 'PENDENTE', TRUE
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
         status_homologacao,
         ativo`,
      [
        req.usuario.id,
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
        `Gestor cadastrou o ponto de coleta "${ponto.nome}" (#${ponto.id}).`,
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
          "Erro ao desfazer cadastro do ponto:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao cadastrar ponto do gestor:",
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

// =====================================================
// EDITAR PONTO DO GESTOR
// =====================================================
async function editarMeuPonto(req, res) {
  const id = Number(req.params.id);

  const {
    nome,
    tipo_entidade,
    endereco,
    latitude,
    longitude,
    capacidade_recebimento,
    materiais
  } = req.body || {};

  const lat = Number(latitude);
  const lon = Number(longitude);
  const capacidade = Number(capacidade_recebimento);

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    typeof nome !== "string" ||
    !nome.trim() ||
    typeof tipo_entidade !== "string" ||
    !tipo_entidade.trim() ||
    tipo_entidade.trim().length > 50 ||
    typeof endereco !== "string" ||
    !endereco.trim() ||
    latitude == null ||
    latitude === "" ||
    longitude == null ||
    longitude === "" ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lon) ||
    lon < -180 ||
    lon > 180 ||
    capacidade_recebimento == null ||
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
      erro: "Preencha corretamente os dados e materiais aceitos."
    });
  }

  const materiaisUnicos = [
    ...new Set(materiais.map(m => m.trim()))
  ];

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    // Confirma que o ponto pertence ao gestor autenticado.
    // Recupera também os dados anteriores para o histórico.
    const existente = await cliente.query(
      `SELECT
         id,
         gestor_id,
         nome,
         tipo_entidade,
         endereco,
         ST_Y(geolocalizacao::geometry) AS latitude,
         ST_X(geolocalizacao::geometry) AS longitude,
         capacidade_recebimento,
         status_homologacao,
         ativo
       FROM public.ponto_coleta
       WHERE id = $1
         AND gestor_id = $2
       FOR UPDATE`,
      [id, req.usuario.id]
    );

    if (!existente.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Ponto não encontrado entre seus pontos vinculados."
      });
    }

    const pontoAnterior = existente.rows[0];

    const materiaisAnteriores = await cliente.query(
      `SELECT c.nome
       FROM public.ponto_categoria pc
       JOIN public.categoria_material c
         ON c.id = pc.categoria_id
       WHERE pc.ponto_id = $1
       ORDER BY c.nome`,
      [id]
    );

    const tipo = await cliente.query(
      `SELECT id
       FROM public.tipo_entidade
       WHERE nome = $1`,
      [tipo_entidade.trim()]
    );

    if (!tipo.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(400).json({
        erro: "Tipo de entidade não cadastrado."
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
        erro: "Um ou mais materiais não estão cadastrados."
      });
    }

    const atualizado = await cliente.query(
      `UPDATE public.ponto_coleta
       SET
         nome = $1,
         tipo_entidade = $2,
         endereco = $3,
         geolocalizacao =
           ST_SetSRID(
             ST_MakePoint($4, $5),
             4326
           )::extensions.geography,
         capacidade_recebimento = $6
       WHERE id = $7
         AND gestor_id = $8
       RETURNING
         id,
         gestor_id,
         nome,
         tipo_entidade,
         endereco,
         ST_Y(geolocalizacao::geometry) AS latitude,
         ST_X(geolocalizacao::geometry) AS longitude,
         capacidade_recebimento,
         status_homologacao,
         ativo`,
      [
        nome.trim(),
        tipo_entidade.trim(),
        endereco.trim(),
        lon,
        lat,
        capacidade,
        id,
        req.usuario.id
      ]
    );

    await cliente.query(
      `DELETE FROM public.ponto_categoria
       WHERE ponto_id = $1`,
      [id]
    );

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

    const pontoNovo = atualizado.rows[0];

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
        `Gestor editou o ponto de coleta "${pontoNovo.nome}" (#${id}).`,
      dadosAnteriores: {
        ...pontoAnterior,
        materiais: nomesMateriaisAnteriores
      },
      dadosNovos: {
        ...pontoNovo,
        materiais: nomesMateriaisNovos
      }
    });

    await cliente.query("COMMIT");

    return res.json({
      mensagem: "Ponto atualizado com sucesso.",
      ponto: {
        ...pontoNovo,
        materiais: nomesMateriaisNovos
      }
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer edição do ponto:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao editar ponto do gestor:",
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

// =====================================================
// ATIVAR OU DESATIVAR PONTO DO GESTOR
// =====================================================
async function alterarStatusAtivoMeuPonto(req, res) {
  const id = Number(req.params.id);
  const { ativo } = req.body || {};

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      erro: "Identificador do ponto inválido."
    });
  }

  if (typeof ativo !== "boolean") {
    return res.status(400).json({
      erro: "Informe ativo como true ou false."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    // Busca o estado anterior e bloqueia o ponto.
    // A permissão continua restrita ao próprio gestor.
    const existente = await cliente.query(
      `SELECT
         p.id,
         p.nome,
         p.gestor_id,
         p.status_homologacao,
         p.ativo
       FROM public.ponto_coleta AS p
       WHERE p.id = $1
         AND p.gestor_id = $2
         AND p.status_homologacao::text = 'HOMOLOGADO'
         AND EXISTS (
           SELECT 1
           FROM public.usuario AS u
           WHERE u.id = $2
             AND u.tipo_perfil::text = 'GESTOR'
             AND u.status_homologacao::text = 'HOMOLOGADO'
         )
       FOR UPDATE OF p`,
      [id, req.usuario.id]
    );

    if (!existente.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(403).json({
        erro:
          "Ponto não encontrado, não homologado ou sem permissão para alteração."
      });
    }

    const pontoAnterior = existente.rows[0];

    const resultado = await cliente.query(
      `UPDATE public.ponto_coleta AS p
       SET ativo = $1
       WHERE p.id = $2
         AND p.gestor_id = $3
         AND p.status_homologacao::text = 'HOMOLOGADO'
         AND EXISTS (
           SELECT 1
           FROM public.usuario AS u
           WHERE u.id = $3
             AND u.tipo_perfil::text = 'GESTOR'
             AND u.status_homologacao::text = 'HOMOLOGADO'
         )
       RETURNING
         p.id,
         p.nome,
         p.gestor_id,
         p.status_homologacao,
         p.ativo`,
      [ativo, id, req.usuario.id]
    );

    if (!resultado.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(403).json({
        erro:
          "Ponto não encontrado, não homologado ou sem permissão para alteração."
      });
    }

    const pontoNovo = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao: ativo ? "ATIVAR_PONTO" : "DESATIVAR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: id,
      descricao: ativo
        ? `Gestor ativou o ponto de coleta "${pontoNovo.nome}" (#${id}).`
        : `Gestor desativou o ponto de coleta "${pontoNovo.nome}" (#${id}).`,
      dadosAnteriores: {
        nome: pontoAnterior.nome,
        gestor_id: pontoAnterior.gestor_id,
        status_homologacao:
          pontoAnterior.status_homologacao,
        ativo: pontoAnterior.ativo
      },
      dadosNovos: {
        nome: pontoNovo.nome,
        gestor_id: pontoNovo.gestor_id,
        status_homologacao:
          pontoNovo.status_homologacao,
        ativo: pontoNovo.ativo
      }
    });

    await cliente.query("COMMIT");

    return res.json({
      mensagem: ativo
        ? "Ponto de coleta ativado com sucesso."
        : "Ponto de coleta desativado com sucesso.",
      ponto: pontoNovo
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer alteração de disponibilidade:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao alterar disponibilidade do ponto:",
      erro.message
    );

    return res.status(500).json({
      erro:
        "Não foi possível alterar a disponibilidade do ponto."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

// =====================================================
// EXPORTAÇÕES
// =====================================================
module.exports = {
  listarMeusPontos,
  cadastrarMeuPonto,
  editarMeuPonto,
  alterarStatusAtivoMeuPonto
};
