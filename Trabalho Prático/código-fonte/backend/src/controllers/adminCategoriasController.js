
const pool = require("../config/database");

/**
 * FUNÇÕES AUXILIARES
 */
function limparNome(nome) {
  return typeof nome === "string" ? nome.trim() : "";
}

function validarId(valor) {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function nomesDosPontos(pontos) {
  return pontos.map((ponto) => ponto.nome);
}

/**
 * REGISTRAR HISTÓRICO ADMINISTRATIVO
 *
 * Utiliza a mesma conexão da operação principal.
 * A alteração e o histórico são confirmados juntos.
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
    !Number.isSafeInteger(usuarioId) ||
    usuarioId <= 0 ||
    !["ADMINISTRADOR", "GESTOR"].includes(perfil)
  ) {
    throw new Error("Responsável administrativo inválido.");
  }

  const resultado = await cliente.query(
    `SELECT id, nome, tipo_perfil
     FROM public.usuario
     WHERE id = $1`,
    [usuarioId]
  );

  if (!resultado.rows.length) {
    throw new Error("Responsável administrativo não encontrado.");
  }

  const responsavel = resultado.rows[0];

  if (responsavel.tipo_perfil !== perfil) {
    throw new Error("Perfil do responsável incompatível.");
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
 * 1. LISTAR TIPOS DE ENTIDADE
 * GET /admin/tipos-entidade
 *
 * Apenas consulta. Não gera histórico.
 */
async function listarTiposEntidade(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT id, nome
      FROM public.tipo_entidade
      ORDER BY nome
    `);

    return res.status(200).json(resultado.rows);

  } catch (erro) {
    console.error(
      "Erro ao listar tipos de entidade:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao buscar tipos de entidade."
    });
  }
}

/**
 * 2. CRIAR TIPO DE ENTIDADE
 * POST /admin/tipos-entidade
 *
 * Histórico: CRIAR_TIPO_ENTIDADE
 */
async function criarTipoEntidade(req, res) {
  const nome = limparNome(req.body?.nome);

  if (!nome) {
    return res.status(400).json({
      erro: "Informe o nome do tipo de entidade."
    });
  }

  if (nome.length > 50) {
    return res.status(400).json({
      erro: "O tipo de entidade deve ter no máximo 50 caracteres."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `INSERT INTO public.tipo_entidade (nome)
       VALUES ($1)
       ON CONFLICT DO NOTHING
       RETURNING id, nome`,
      [nome]
    );

    if (resultado.rows.length === 0) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro: "Esse tipo de entidade já está cadastrado."
      });
    }

    const tipo = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao: "CRIAR_TIPO_ENTIDADE",
      entidade: "TIPO_ENTIDADE",
      registroId: tipo.id,
      descricao:
        `Tipo de entidade "${tipo.nome}" (#${tipo.id}) cadastrado.`,
      dadosAnteriores: null,
      dadosNovos: tipo
    });

    await cliente.query("COMMIT");

    return res.status(201).json({
      mensagem: "Tipo de entidade cadastrado com sucesso.",
      tipo
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro no rollback do cadastro de entidade:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao criar tipo de entidade:",
      erro.message
    );

    if (erro.code === "23505") {
      return res.status(409).json({
        erro: "Esse tipo de entidade já está cadastrado."
      });
    }

    return res.status(500).json({
      erro: "Erro ao cadastrar tipo de entidade."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 3. EDITAR TIPO DE ENTIDADE
 * PATCH /admin/tipos-entidade/:id
 *
 * Mantém a atualização do nome nos pontos vinculados.
 *
 * Histórico: EDITAR_TIPO_ENTIDADE
 */
async function editarTipoEntidade(req, res) {
  const id = validarId(req.params.id);
  const nome = limparNome(req.body?.nome);

  if (!id) {
    return res.status(400).json({
      erro: "ID do tipo de entidade inválido."
    });
  }

  if (!nome) {
    return res.status(400).json({
      erro: "Informe o nome do tipo de entidade."
    });
  }

  if (nome.length > 50) {
    return res.status(400).json({
      erro: "O tipo de entidade deve ter no máximo 50 caracteres."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const atual = await cliente.query(
      `SELECT id, nome
       FROM public.tipo_entidade
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (atual.rows.length === 0) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Tipo de entidade não encontrado."
      });
    }

    const tipoAnterior = atual.rows[0];
    const nomeAnterior = tipoAnterior.nome;

    const duplicado = await cliente.query(
      `SELECT id
       FROM public.tipo_entidade
       WHERE LOWER(TRIM(nome)) = LOWER($1)
         AND id <> $2
       LIMIT 1`,
      [nome, id]
    );

    if (duplicado.rows.length > 0) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro: "Já existe outro tipo de entidade com esse nome."
      });
    }

    const resultado = await cliente.query(
      `UPDATE public.tipo_entidade
       SET nome = $1
       WHERE id = $2
       RETURNING id, nome`,
      [nome, id]
    );

    // Mantém a atualização dos pontos de coleta existentes.
    const pontosAtualizados = await cliente.query(
      `UPDATE public.ponto_coleta
       SET tipo_entidade = $1
       WHERE tipo_entidade = $2`,
      [nome, nomeAnterior]
    );

    const tipoNovo = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao: "EDITAR_TIPO_ENTIDADE",
      entidade: "TIPO_ENTIDADE",
      registroId: id,
      descricao:
        `Tipo de entidade "${nomeAnterior}" renomeado para "${tipoNovo.nome}".`,
      dadosAnteriores: {
        id,
        nome: nomeAnterior
      },
      dadosNovos: {
        id,
        nome: tipoNovo.nome,
        pontos_atualizados: pontosAtualizados.rowCount
      }
    });

    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem: "Tipo de entidade atualizado com sucesso.",
      tipo: tipoNovo,
      pontos_atualizados: pontosAtualizados.rowCount
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro no rollback da edição de entidade:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao editar tipo de entidade:",
      erro.message
    );

    if (erro.code === "23505") {
      return res.status(409).json({
        erro: "Já existe outro tipo de entidade com esse nome."
      });
    }

    return res.status(500).json({
      erro: "Erro ao atualizar tipo de entidade."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 4. EXCLUIR TIPO DE ENTIDADE
 * DELETE /admin/tipos-entidade/:id
 *
 * Não permite excluir tipos usados por pontos.
 *
 * Histórico: EXCLUIR_TIPO_ENTIDADE
 */
async function excluirTipoEntidade(req, res) {
  const id = validarId(req.params.id);

  if (!id) {
    return res.status(400).json({
      erro: "ID do tipo de entidade inválido."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const existente = await cliente.query(
      `SELECT id, nome
       FROM public.tipo_entidade
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (existente.rows.length === 0) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Tipo de entidade não encontrado."
      });
    }

    const tipo = existente.rows[0];

    const vinculados = await cliente.query(
      `SELECT id, nome
       FROM public.ponto_coleta
       WHERE tipo_entidade = $1
       ORDER BY nome`,
      [tipo.nome]
    );

    if (vinculados.rows.length > 0) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro:
          "Não é possível excluir este tipo de entidade porque ele está sendo utilizado por pontos de coleta.",
        pontos_vinculados: nomesDosPontos(vinculados.rows),
        quantidade_pontos: vinculados.rows.length
      });
    }

    await cliente.query(
      `DELETE FROM public.tipo_entidade
       WHERE id = $1`,
      [id]
    );

    await registrarHistorico(cliente, req, {
      acao: "EXCLUIR_TIPO_ENTIDADE",
      entidade: "TIPO_ENTIDADE",
      registroId: id,
      descricao:
        `Tipo de entidade "${tipo.nome}" (#${id}) excluído.`,
      dadosAnteriores: tipo,
      dadosNovos: null
    });

    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem:
        `Tipo de entidade "${tipo.nome}" excluído com sucesso.`
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro no rollback da exclusão de entidade:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao excluir tipo de entidade:",
      erro.message
    );

    if (erro.code === "23503") {
      return res.status(409).json({
        erro:
          "Este tipo de entidade possui vínculos e não pode ser excluído."
      });
    }

    return res.status(500).json({
      erro: "Erro ao excluir tipo de entidade."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 5. LISTAR MATERIAIS
 * GET /admin/materiais
 *
 * Apenas consulta. Não gera histórico.
 */
async function listarMateriais(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT id, nome, descricao
      FROM public.categoria_material
      ORDER BY nome
    `);

    return res.status(200).json(resultado.rows);

  } catch (erro) {
    console.error(
      "Erro ao listar materiais:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao buscar materiais."
    });
  }
}

/**
 * 6. CRIAR MATERIAL
 * POST /admin/materiais
 *
 * Histórico: CRIAR_MATERIAL
 */
async function criarMaterial(req, res) {
  const nome = limparNome(req.body?.nome);

  const descricao =
    typeof req.body?.descricao === "string"
      ? req.body.descricao.trim()
      : null;

  if (!nome) {
    return res.status(400).json({
      erro: "Informe o nome do material."
    });
  }

  if (nome.length > 80) {
    return res.status(400).json({
      erro: "O nome do material deve ter no máximo 80 caracteres."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const existente = await cliente.query(
      `SELECT id
       FROM public.categoria_material
       WHERE LOWER(TRIM(nome)) = LOWER($1)
       LIMIT 1`,
      [nome]
    );

    if (existente.rows.length > 0) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro: "Esse material já está cadastrado."
      });
    }

    const resultado = await cliente.query(
      `INSERT INTO public.categoria_material (
         nome,
         descricao
       )
       VALUES ($1, $2)
       ON CONFLICT (nome) DO NOTHING
       RETURNING id, nome, descricao`,
      [nome, descricao || null]
    );

    if (resultado.rows.length === 0) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro: "Esse material já está cadastrado."
      });
    }

    const material = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao: "CRIAR_MATERIAL",
      entidade: "CATEGORIA_MATERIAL",
      registroId: material.id,
      descricao:
        `Material "${material.nome}" (#${material.id}) cadastrado.`,
      dadosAnteriores: null,
      dadosNovos: material
    });

    await cliente.query("COMMIT");

    return res.status(201).json({
      mensagem: "Material cadastrado com sucesso.",
      material
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro no rollback do cadastro de material:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao criar material:",
      erro.message
    );

    if (erro.code === "23505") {
      return res.status(409).json({
        erro: "Esse material já está cadastrado."
      });
    }

    return res.status(500).json({
      erro: "Erro ao cadastrar material."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 7. EDITAR MATERIAL
 * PATCH /admin/materiais/:id
 *
 * Mantém a edição apenas do nome.
 * A descrição existente permanece inalterada.
 *
 * Histórico: EDITAR_MATERIAL
 */
async function editarMaterial(req, res) {
  const id = validarId(req.params.id);
  const nome = limparNome(req.body?.nome);

  if (!id) {
    return res.status(400).json({
      erro: "ID do material inválido."
    });
  }

  if (!nome) {
    return res.status(400).json({
      erro: "Informe o nome do material."
    });
  }

  if (nome.length > 80) {
    return res.status(400).json({
      erro: "O nome do material deve ter no máximo 80 caracteres."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const materialExistente = await cliente.query(
      `SELECT id, nome, descricao
       FROM public.categoria_material
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (!materialExistente.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Material não encontrado."
      });
    }

    const materialAnterior = materialExistente.rows[0];

    const duplicado = await cliente.query(
      `SELECT id
       FROM public.categoria_material
       WHERE LOWER(TRIM(nome)) = LOWER($1)
         AND id <> $2
       LIMIT 1`,
      [nome, id]
    );

    if (duplicado.rows.length > 0) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro: "Já existe outro material com esse nome."
      });
    }

    const resultado = await cliente.query(
      `UPDATE public.categoria_material
       SET nome = $1
       WHERE id = $2
       RETURNING id, nome, descricao`,
      [nome, id]
    );

    const materialAtualizado = resultado.rows[0];

    await registrarHistorico(cliente, req, {
      acao: "EDITAR_MATERIAL",
      entidade: "CATEGORIA_MATERIAL",
      registroId: id,
      descricao:
        `Material "${materialAnterior.nome}" renomeado para "${materialAtualizado.nome}".`,
      dadosAnteriores: materialAnterior,
      dadosNovos: materialAtualizado
    });

    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem: "Material atualizado com sucesso.",
      material: materialAtualizado
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro no rollback da edição de material:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao editar material:",
      erro.message
    );

    if (erro.code === "23505") {
      return res.status(409).json({
        erro: "Já existe outro material com esse nome."
      });
    }

    return res.status(500).json({
      erro: "Erro ao atualizar material."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 8. EXCLUIR MATERIAL
 * DELETE /admin/materiais/:id
 *
 * Mantém a proteção contra exclusão de materiais
 * utilizados por pontos de coleta.
 *
 * Histórico: EXCLUIR_MATERIAL
 */
async function excluirMaterial(req, res) {
  const id = validarId(req.params.id);

  if (!id) {
    return res.status(400).json({
      erro: "ID do material inválido."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    const existente = await cliente.query(
      `SELECT id, nome, descricao
       FROM public.categoria_material
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (existente.rows.length === 0) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Material não encontrado."
      });
    }

    const material = existente.rows[0];

    const vinculados = await cliente.query(
      `SELECT DISTINCT pc.id, pc.nome
       FROM public.ponto_coleta pc
       INNER JOIN public.ponto_categoria pct
         ON pct.ponto_id = pc.id
       WHERE pct.categoria_id = $1
       ORDER BY pc.nome`,
      [id]
    );

    if (vinculados.rows.length > 0) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro:
          "Não é possível excluir este material porque ele está sendo utilizado por pontos de coleta.",
        pontos_vinculados: nomesDosPontos(vinculados.rows),
        quantidade_pontos: vinculados.rows.length
      });
    }

    await cliente.query(
      `DELETE FROM public.categoria_material
       WHERE id = $1`,
      [id]
    );

    await registrarHistorico(cliente, req, {
      acao: "EXCLUIR_MATERIAL",
      entidade: "CATEGORIA_MATERIAL",
      registroId: id,
      descricao:
        `Material "${material.nome}" (#${id}) excluído.`,
      dadosAnteriores: material,
      dadosNovos: null
    });

    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem:
        `Material "${material.nome}" excluído com sucesso.`
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro no rollback da exclusão de material:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao excluir material:",
      erro.message
    );

    if (erro.code === "23503") {
      return res.status(409).json({
        erro: "Este material possui vínculos e não pode ser excluído."
      });
    }

    return res.status(500).json({
      erro: "Erro ao excluir material."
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
 * Todas as oito funções originais foram mantidas.
 */
module.exports = {
  listarTiposEntidade,
  criarTipoEntidade,
  editarTipoEntidade,
  excluirTipoEntidade,
  listarMateriais,
  criarMaterial,
  editarMaterial,
  excluirMaterial
};
