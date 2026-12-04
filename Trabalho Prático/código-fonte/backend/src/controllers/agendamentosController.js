const pool = require("../config/database");

/**
 * 1. CRIAR AGENDAMENTO
 * Cria um novo agendamento para o cidadão autenticado.
 */
async function criarAgendamento(req, res) {
  try {
    const { ponto_id, categoria_id, data_hora, tipo } = req.body || {};

    const pontoId = Number(ponto_id);
    const categoriaId = Number(categoria_id);
    const data = new Date(data_hora);

    if (
      !Number.isInteger(pontoId) || pontoId <= 0 ||
      !Number.isInteger(categoriaId) || categoriaId <= 0 ||
      typeof data_hora !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(data_hora) ||
      Number.isNaN(data.getTime()) ||
      data.getTime() <= Date.now() ||
      !["ENTREGA", "RECOLHIMENTO"].includes(tipo)
    ) {
      return res.status(400).json({
        erro: "Dados do agendamento inválidos"
      });
    }

    const ponto = await pool.query(
      `SELECT id FROM public.ponto_coleta
       WHERE id = $1
         AND status_homologacao::text = 'HOMOLOGADO'`,
      [pontoId]
    );

    if (ponto.rows.length === 0) {
      return res.status(404).json({
        erro: "Ponto de coleta não encontrado ou não homologado"
      });
    }

    const categoria = await pool.query(
      `SELECT 1 FROM public.ponto_categoria
       WHERE ponto_id = $1 AND categoria_id = $2`,
      [pontoId, categoriaId]
    );

    if (categoria.rows.length === 0) {
      return res.status(400).json({
        erro: "Esse ponto não recebe a categoria informada"
      });
    }

    const resultado = await pool.query(
      `INSERT INTO public.agendamento
         (cidadao_id, ponto_id, categoria_id, data_hora, tipo, status)
       VALUES ($1, $2, $3, $4, $5, 'PENDENTE')
       RETURNING *`,
      [req.usuario.id, pontoId, categoriaId, data, tipo]
    );

    return res.status(201).json({
      mensagem: "Agendamento criado com sucesso",
      agendamento: resultado.rows[0]
    });

  } catch (erro) {
    console.error("Erro ao criar agendamento:", erro.message);
    return res.status(500).json({
      erro: "Erro ao criar agendamento"
    });
  }
}

/**
 * 2. LISTAR AGENDAMENTOS
 *
 * CIDADAO: somente os próprios agendamentos (incluindo proposta pendente, se houver).
 * GESTOR: agendamentos dos pontos vinculados a ele.
 * ADMINISTRADOR: todos os agendamentos.
 */
async function listarMeusAgendamentos(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const tipoPerfil = req.usuario.tipo_perfil;

    let query = "";
    let params = [];

    if (tipoPerfil === "ADMINISTRADOR") {
      query = `
        SELECT
          a.id,
          a.ponto_id,
          p.nome AS ponto_nome,
          a.categoria_id,
          c.nome AS categoria_nome,
          a.data_hora,
          a.tipo,
          a.status,
          u.nome AS cidadao_nome,
          ap.id AS proposta_id,
          ap.data_hora_original,
          ap.data_hora_sugerida,
          ap.motivo AS motivo_reagendamento,
          ap.data_criacao AS proposta_data_criacao
        FROM public.agendamento a
        JOIN public.ponto_coleta p ON p.id = a.ponto_id
        JOIN public.categoria_material c ON c.id = a.categoria_id
        JOIN public.usuario u ON u.id = a.cidadao_id
        LEFT JOIN public.agendamento_proposta ap
          ON ap.agendamento_id = a.id AND ap.status::text = 'PENDENTE'
      ORDER BY a.id DESC, a.data_hora DESC
      `;
      params = [];

    } else if (tipoPerfil === "GESTOR") {
      query = `
        SELECT
          a.id,
          a.ponto_id,
          p.nome AS ponto_nome,
          a.categoria_id,
          c.nome AS categoria_nome,
          a.data_hora,
          a.tipo,
          a.status,
          u.nome AS cidadao_nome,
          ap.id AS proposta_id,
          ap.data_hora_original,
          ap.data_hora_sugerida,
          ap.motivo AS motivo_reagendamento,
          ap.data_criacao AS proposta_data_criacao
        FROM public.agendamento a
        JOIN public.ponto_coleta p ON p.id = a.ponto_id
        JOIN public.categoria_material c ON c.id = a.categoria_id
        JOIN public.usuario u ON u.id = a.cidadao_id
        LEFT JOIN public.agendamento_proposta ap
          ON ap.agendamento_id = a.id AND ap.status::text = 'PENDENTE'
        WHERE p.gestor_id = $1
       ORDER BY a.id DESC, a.data_hora DESC
      `;
      params = [usuarioId];

    } else if (tipoPerfil === "CIDADAO") {
      query = `
        SELECT
          a.id,
          a.ponto_id,
          p.nome AS ponto_nome,
          a.categoria_id,
          c.nome AS categoria_nome,
          a.data_hora,
          a.tipo,
          a.status,
          ap.id AS proposta_id,
          ap.data_hora_original,
          ap.data_hora_sugerida,
          ap.motivo AS motivo_reagendamento,
          ap.data_criacao AS proposta_data_criacao
        FROM public.agendamento a
        JOIN public.ponto_coleta p ON p.id = a.ponto_id
        JOIN public.categoria_material c ON c.id = a.categoria_id
        LEFT JOIN public.agendamento_proposta ap
          ON ap.agendamento_id = a.id AND ap.status::text = 'PENDENTE'
        WHERE a.cidadao_id = $1
       ORDER BY a.id DESC, a.data_hora DESC
      `;
      params = [usuarioId];

    } else {
      return res.status(403).json({
        erro: "Perfil sem permissão para consultar agendamentos."
      });
    }

    const resultado = await pool.query(query, params);

    return res.json(resultado.rows);

  } catch (erro) {
    console.error("Erro ao listar agendamentos:", erro.message);
    return res.status(500).json({
      erro: "Erro ao listar agendamentos"
    });
  }
}

/**
 * 3. EDITAR / REAGENDAR AGENDAMENTO
 * Apenas o cidadão responsável pode editar.
 */
async function editarAgendamento(req, res) {
  try {
    const id = Number(req.params.id);
    const { data_hora, tipo, categoria_id } = req.body || {};

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: "ID de agendamento inválido."
      });
    }

    const agendamentoExistente = await pool.query(
      `SELECT *
       FROM public.agendamento
       WHERE id = $1 AND cidadao_id = $2`,
      [id, req.usuario.id]
    );

    if (agendamentoExistente.rows.length === 0) {
      return res.status(404).json({
        erro: "Agendamento não encontrado ou não pertence a você."
      });
    }

    const agendamento = agendamentoExistente.rows[0];

    if (
      agendamento.status === "CONCLUIDO" ||
      agendamento.status === "CANCELADO"
    ) {
      return res.status(400).json({
        erro: `Não é possível editar um agendamento com status ${agendamento.status}.`
      });
    }

    const novaDataHora = data_hora
      ? new Date(data_hora)
      : agendamento.data_hora;

    const novoTipo = tipo || agendamento.tipo;

    const novaCategoriaId = categoria_id
      ? Number(categoria_id)
      : agendamento.categoria_id;

    if (
      data_hora &&
      (
        Number.isNaN(novaDataHora.getTime()) ||
        novaDataHora.getTime() <= Date.now()
      )
    ) {
      return res.status(400).json({
        erro: "A nova data/hora deve ser futura e válida."
      });
    }

    const resultado = await pool.query(
      `UPDATE public.agendamento
       SET data_hora = $1,
           tipo = $2,
           categoria_id = $3
       WHERE id = $4 AND cidadao_id = $5
       RETURNING *`,
      [
        novaDataHora,
        novoTipo,
        novaCategoriaId,
        id,
        req.usuario.id
      ]
    );

    return res.json({
      mensagem: "Agendamento atualizado com sucesso!",
      agendamento: resultado.rows[0]
    });

  } catch (erro) {
    console.error("Erro ao editar agendamento:", erro.message);
    return res.status(500).json({
      erro: "Erro ao editar agendamento."
    });
  }
}

/**
 * 4. CANCELAR AGENDAMENTO
 * Apenas o cidadão responsável pode cancelar.
 *
 * Não gera registro no histórico administrativo.
 */
async function cancelarAgendamento(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: "ID inválido"
      });
    }

    const resultado = await pool.query(
      `UPDATE public.agendamento
       SET status = 'CANCELADO'
       WHERE id = $1
         AND cidadao_id = $2
         AND status::text IN ('PENDENTE', 'APROVADO', 'REAGENDAMENTO_SUGERIDO')
       RETURNING id, status`,
      [id, req.usuario.id]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        erro: "Agendamento não encontrado ou não pode ser cancelado"
      });
    }

    return res.json({
      mensagem: "Agendamento cancelado com sucesso",
      agendamento: resultado.rows[0]
    });

  } catch (erro) {
    console.error("Erro ao cancelar agendamento:", erro.message);
    return res.status(500).json({
      erro: "Erro ao cancelar agendamento"
    });
  }
}

/**
 * 5. EXCLUIR AGENDAMENTO
 * Apenas o cidadão responsável pode excluir.
 *
 * Não gera registro no histórico administrativo.
 */
async function excluirAgendamento(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: "ID inválido"
      });
    }

    const resultado = await pool.query(
      `DELETE FROM public.agendamento
       WHERE id = $1 AND cidadao_id = $2
       RETURNING id`,
      [id, req.usuario.id]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        erro: "Agendamento não encontrado ou permissão negada."
      });
    }

    return res.json({
      mensagem: "Agendamento excluído com sucesso."
    });

  } catch (erro) {
    console.error("Erro ao excluir agendamento:", erro.message);
    return res.status(500).json({
      erro: "Erro ao excluir agendamento."
    });
  }
}

/**
 * 6. ATUALIZAR STATUS COM HISTÓRICO ADMINISTRATIVO
 */
async function atualizarStatusAgendamento(req, res) {
  const id = Number(req.params.id);
  const { status, reverter } = req.body || {};
  const perfil = req.usuario.tipo_perfil;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      erro: "ID de agendamento inválido."
    });
  }

  if (
    !["PENDENTE", "APROVADO", "CONCLUIDO"].includes(status) ||
    (reverter !== undefined && typeof reverter !== "boolean")
  ) {
    return res.status(400).json({
      erro: "Dados inválidos."
    });
  }

  if (
    perfil !== "GESTOR" &&
    perfil !== "ADMINISTRADOR"
  ) {
    return res.status(403).json({
      erro: "Sem permissão para alterar doações."
    });
  }

  const ehReversao = reverter === true;

  if (ehReversao && perfil !== "ADMINISTRADOR") {
    return res.status(403).json({
      erro: "Somente o administrador pode reverter uma doação."
    });
  }

  let statusAnterior;

  if (ehReversao) {
    if (status === "PENDENTE") {
      statusAnterior = "APROVADO";
    } else if (status === "APROVADO") {
      statusAnterior = "CONCLUIDO";
    } else {
      return res.status(400).json({
        erro: "Reversão de status não permitida."
      });
    }
  } else {
    if (status === "APROVADO") {
      statusAnterior = "PENDENTE";
    } else if (status === "CONCLUIDO") {
      statusAnterior = "APROVADO";
    } else {
      return res.status(400).json({
        erro: "Transição de status não permitida."
      });
    }
  }

  let acao;
  let descricao;

  if (ehReversao && status === "PENDENTE") {
    acao = "REVERTER_APROVACAO";
    descricao = `Aprovação da doação #${id} desfeita.`;
  } else if (ehReversao && status === "APROVADO") {
    acao = "REVERTER_CONCLUSAO";
    descricao = `Conclusão da doação #${id} desfeita.`;
  } else if (status === "APROVADO") {
    acao = "APROVAR_DOACAO";
    descricao = `Doação #${id} aprovada.`;
  } else {
    acao = "CONCLUIR_DOACAO";
    descricao = `Doação #${id} concluída.`;
  }

  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    const usuarioResultado = await client.query(
      `SELECT id, nome, tipo_perfil
       FROM public.usuario
       WHERE id = $1`,
      [req.usuario.id]
    );

    if (usuarioResultado.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        erro: "Usuário responsável não encontrado."
      });
    }

    const responsavel = usuarioResultado.rows[0];

    if (responsavel.tipo_perfil !== perfil) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        erro: "Perfil do usuário incompatível."
      });
    }

    const resultado = await client.query(
      `UPDATE public.agendamento a
       SET status = $1
       FROM public.ponto_coleta p
       WHERE a.id = $2
         AND a.ponto_id = p.id
         AND a.status::text = $3
         AND (
           $4 = 'ADMINISTRADOR'
           OR p.gestor_id = $5
         )
       RETURNING a.id, a.status, a.ponto_id`,
      [
        status,
        id,
        statusAnterior,
        perfil,
        req.usuario.id
      ]
    );

    if (!resultado.rows.length) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        erro: "Agendamento não encontrado, sem permissão ou status incompatível"
      });
    }

    const agendamentoAtualizado = resultado.rows[0];

    await client.query(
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
        "AGENDAMENTO",
        String(id),
        descricao,
        JSON.stringify({
          status: statusAnterior,
          ponto_id: agendamentoAtualizado.ponto_id
        }),
        JSON.stringify({
          status: status,
          ponto_id: agendamentoAtualizado.ponto_id
        })
      ]
    );

    await client.query("COMMIT");

    return res.json({
      mensagem: ehReversao
        ? "Status revertido com sucesso"
        : "Status atualizado com sucesso",
      agendamento: {
        id: agendamentoAtualizado.id,
        status: agendamentoAtualizado.status
      }
    });

  } catch (erro) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer transação:",
          erroRollback.message
        );
      }
    }

    console.error(
      "Erro ao atualizar status e registrar histórico:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao atualizar agendamento"
    });

  } finally {
    if (client) {
      client.release();
    }
  }
}

/**
 * 7. SUGERIR REAGENDAMENTO (GESTOR / ENTIDADE)
 * Cria proposta PENDENTE e muda o agendamento de PENDENTE para REAGENDAMENTO_SUGERIDO.
 */
async function sugerirReagendamento(req, res) {
  const agendamentoId = Number(req.params.id);
  const { data_hora_sugerida, motivo } = req.body || {};
  const usuarioId = req.usuario.id;
  const perfil = req.usuario.tipo_perfil;

  if (!Number.isInteger(agendamentoId) || agendamentoId <= 0 || !data_hora_sugerida) {
    return res.status(400).json({
      erro: "ID do agendamento e data_hora_sugerida são obrigatórios."
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // 1. Verifica permissão: gestor logado deve ser o gestor_id do ponto_coleta
    const agendamentoCheck = await client.query(
      `SELECT a.id, a.ponto_id, a.status, a.data_hora
       FROM public.agendamento a
       JOIN public.ponto_coleta p ON a.ponto_id = p.id
       WHERE a.id = $1 AND p.gestor_id = $2`,
      [agendamentoId, usuarioId]
    );

    if (agendamentoCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        erro: "Sem permissão para reagendar este agendamento."
      });
    }

    const agendamentoAtual = agendamentoCheck.rows[0];

    // 2. Chama a função do banco sugerir_reagendamento
    const propostaResult = await client.query(
      `SELECT public.sugerir_reagendamento($1, $2, $3, $4) AS proposta`,
      [agendamentoId, usuarioId, data_hora_sugerida, motivo || null]
    );

    // 3. Busca dados do usuário para o histórico
    const usuarioResultado = await client.query(
      `SELECT id, nome FROM public.usuario WHERE id = $1`,
      [usuarioId]
    );
    const responsavel = usuarioResultado.rows[0];

    // 4. Registra no historico_atividades
    await client.query(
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
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb)`,
      [
        responsavel.id,
        responsavel.nome,
        perfil,
        "SUGERIR_REAGENDAMENTO",
        "AGENDAMENTO",
        String(agendamentoId),
        `Nova data sugerida para o agendamento #${agendamentoId}.`,
        JSON.stringify({
          status: agendamentoAtual.status,
          data_hora: agendamentoAtual.data_hora,
          ponto_id: agendamentoAtual.ponto_id
        }),
        JSON.stringify({
          status: "REAGENDAMENTO_SUGERIDO",
          data_hora_sugerida,
          motivo: motivo || null,
          ponto_id: agendamentoAtual.ponto_id
        })
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      mensagem: "Sugestão de reagendamento enviada com sucesso!",
      proposta: propostaResult.rows[0].proposta
    });

  } catch (erro) {
    if (client) {
      try { await client.query("ROLLBACK"); } catch (_) {}
    }
    console.error("Erro ao sugerir reagendamento:", erro.message);
    return res.status(400).json({
      erro: erro.message
    });
  } finally {
    if (client) client.release();
  }
}

/**
 * 8. ACEITAR PROPOSTA DE REAGENDAMENTO (CIDADÃO)
 */
async function aceitarProposta(req, res) {
  const propostaId = Number(req.params.propostaId);
  const usuarioId = req.usuario.id;

  if (!Number.isInteger(propostaId) || propostaId <= 0) {
    return res.status(400).json({ erro: "ID da proposta inválido." });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const propostaCheck = await client.query(
      `SELECT ap.id, ap.agendamento_id, ap.data_hora_sugerida, a.cidadao_id
       FROM public.agendamento_proposta ap
       JOIN public.agendamento a ON ap.agendamento_id = a.id
       WHERE ap.id = $1 AND ap.status::text = 'PENDENTE'`,
      [propostaId]
    );

    if (propostaCheck.rows.length === 0 || propostaCheck.rows[0].cidadao_id !== usuarioId) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        erro: "Proposta não encontrada, já respondida ou sem permissão."
      });
    }

    const dados = propostaCheck.rows[0];

    await client.query(
      `UPDATE public.agendamento_proposta
       SET status = 'ACEITA', data_resposta = NOW()
       WHERE id = $1`,
      [propostaId]
    );

    await client.query(
      `UPDATE public.agendamento
       SET data_hora = $1, status = 'APROVADO'
       WHERE id = $2`,
      [dados.data_hora_sugerida, dados.agendamento_id]
    );

    await client.query("COMMIT");

    return res.json({
      ok: true,
      mensagem: "Proposta aceita e agendamento aprovado!"
    });

  } catch (erro) {
    if (client) {
      try { await client.query("ROLLBACK"); } catch (_) {}
    }
    console.error("Erro ao aceitar proposta:", erro.message);
    return res.status(400).json({
      erro: erro.message
    });
  } finally {
    if (client) client.release();
  }
}

/**
 * 9. RECUSAR PROPOSTA DE REAGENDAMENTO (CIDADÃO)
 */
async function recusarProposta(req, res) {
  const propostaId = Number(req.params.propostaId);
  const usuarioId = req.usuario.id;

  if (!Number.isInteger(propostaId) || propostaId <= 0) {
    return res.status(400).json({ erro: "ID da proposta inválido." });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const propostaCheck = await client.query(
      `SELECT ap.id, ap.agendamento_id, a.cidadao_id
       FROM public.agendamento_proposta ap
       JOIN public.agendamento a ON ap.agendamento_id = a.id
       WHERE ap.id = $1 AND ap.status::text = 'PENDENTE'`,
      [propostaId]
    );

    if (propostaCheck.rows.length === 0 || propostaCheck.rows[0].cidadao_id !== usuarioId) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        erro: "Proposta não encontrada, já respondida ou sem permissão."
      });
    }

    const dados = propostaCheck.rows[0];

    await client.query(
      `UPDATE public.agendamento_proposta
       SET status = 'RECUSADA', data_resposta = NOW()
       WHERE id = $1`,
      [propostaId]
    );

    await client.query(
      `UPDATE public.agendamento
       SET status = 'CANCELADO'
       WHERE id = $1`,
      [dados.agendamento_id]
    );

    await client.query("COMMIT");

    return res.json({
      ok: true,
      mensagem: "Proposta recusada e agendamento cancelado."
    });

  } catch (erro) {
    if (client) {
      try { await client.query("ROLLBACK"); } catch (_) {}
    }
    console.error("Erro ao recusar proposta:", erro.message);
    return res.status(400).json({
      erro: erro.message
    });
  } finally {
    if (client) client.release();
  }
}

module.exports = {
  criarAgendamento,
  listarMeusAgendamentos,
  editarAgendamento,
  cancelarAgendamento,
  excluirAgendamento,
  atualizarStatusAgendamento,
  sugerirReagendamento,
  aceitarProposta,
  recusarProposta
};