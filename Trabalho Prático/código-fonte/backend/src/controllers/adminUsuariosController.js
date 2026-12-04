
const pool = require("../config/database");

/**
 * REGISTRAR HISTÓRICO ADMINISTRATIVO
 *
 * Salva a ação utilizando a mesma conexão e transação
 * da operação principal.
 *
 * Somente ADMINISTRADOR ou GESTOR podem ser registrados
 * no histórico da retaguarda.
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

  const resultadoResponsavel = await cliente.query(
    `SELECT id, nome, tipo_perfil
     FROM public.usuario
     WHERE id = $1`,
    [usuarioId]
  );

  if (!resultadoResponsavel.rows.length) {
    throw new Error(
      "Responsável pela ação administrativa não encontrado."
    );
  }

  const responsavel = resultadoResponsavel.rows[0];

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
 * 1. EDITAR USUÁRIO — SOMENTE NOME E E-MAIL
 *
 * Mantém:
 * - Validação do ID.
 * - Validação de nome e e-mail.
 * - Alteração somente de nome e e-mail.
 * - Tratamento de e-mail duplicado.
 *
 * Histórico:
 * - EDITAR_USUARIO
 * - Registra nome e e-mail anteriores e novos.
 */
async function editarUsuarioAdmin(req, res) {
  const id = Number(req.params.id);
  const { nome, email } = req.body || {};

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      erro: "ID do usuário inválido."
    });
  }

  if (
    typeof nome !== "string" ||
    !nome.trim() ||
    typeof email !== "string" ||
    !email.trim()
  ) {
    return res.status(400).json({
      erro: "Informe o nome e o e-mail do usuário."
    });
  }

  const nomeLimpo = nome.trim();
  const emailLimpo = email.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
    return res.status(400).json({
      erro: "Informe um e-mail válido."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    // Busca os dados atuais e bloqueia o registro
    // enquanto a edição estiver sendo realizada.
    const usuarioExistente = await cliente.query(
      `SELECT
         id,
         nome,
         email,
         tipo_perfil,
         status_homologacao
       FROM public.usuario
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (!usuarioExistente.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Usuário não encontrado."
      });
    }

    const dadosAnteriores = usuarioExistente.rows[0];

    // Mantém a alteração restrita a nome e e-mail.
    const resultado = await cliente.query(
      `UPDATE public.usuario
       SET nome = $1,
           email = $2
       WHERE id = $3
       RETURNING
         id,
         nome,
         email,
         tipo_perfil,
         status_homologacao`,
      [nomeLimpo, emailLimpo, id]
    );

    const usuarioAtualizado = resultado.rows[0];

    // Registra os dados antes e depois da edição.
    await registrarHistorico(cliente, req, {
      acao: "EDITAR_USUARIO",
      entidade: "USUARIO",
      registroId: id,
      descricao:
        `Usuário ${usuarioAtualizado.nome} (#${id}) editado.`,
      dadosAnteriores: {
        nome: dadosAnteriores.nome,
        email: dadosAnteriores.email,
        tipo_perfil: dadosAnteriores.tipo_perfil,
        status_homologacao:
          dadosAnteriores.status_homologacao
      },
      dadosNovos: {
        nome: usuarioAtualizado.nome,
        email: usuarioAtualizado.email,
        tipo_perfil: usuarioAtualizado.tipo_perfil,
        status_homologacao:
          usuarioAtualizado.status_homologacao
      }
    });

    // Confirma a edição e o histórico juntos.
    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem: "Usuário atualizado com sucesso.",
      usuario: usuarioAtualizado
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer edição de usuário:",
          erroRollback.message
        );
      }
    }

    console.error("Erro ao editar usuário:", erro.message);

    if (erro.code === "23505") {
      return res.status(409).json({
        erro: "Este e-mail já está cadastrado por outro usuário."
      });
    }

    return res.status(500).json({
      erro: "Não foi possível atualizar o usuário."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

/**
 * 2. EXCLUIR USUÁRIO
 *
 * Mantém:
 * - Validação do ID.
 * - Proibição de excluir a própria conta.
 * - Verificação de pontos vinculados.
 * - Tratamento de registros vinculados.
 *
 * Histórico:
 * - EXCLUIR_USUARIO
 * - Registra os dados do usuário excluído.
 * - Preserva o histórico após a exclusão.
 */
async function excluirUsuarioAdmin(req, res) {
  const id = Number(req.params.id);
  const idAdministrador = Number(req.usuario?.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      erro: "ID do usuário inválido."
    });
  }

  if (id === idAdministrador) {
    return res.status(403).json({
      erro: "Você não pode excluir sua própria conta."
    });
  }

  let cliente;

  try {
    cliente = await pool.connect();
    await cliente.query("BEGIN");

    // Busca o usuário e bloqueia o registro
    // durante a operação de exclusão.
    const resultadoUsuario = await cliente.query(
      `SELECT
         id,
         nome,
         email,
         tipo_perfil,
         status_homologacao
       FROM public.usuario
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (!resultadoUsuario.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(404).json({
        erro: "Usuário não encontrado."
      });
    }

    const usuario = resultadoUsuario.rows[0];

    // Mantém a proteção contra exclusão de gestores
    // vinculados a pontos de coleta.
    const resultadoPontos = await cliente.query(
      `SELECT id
       FROM public.ponto_coleta
       WHERE gestor_id = $1
       LIMIT 1`,
      [id]
    );

    if (resultadoPontos.rows.length) {
      await cliente.query("ROLLBACK");

      return res.status(409).json({
        erro:
          "Não é possível excluir este usuário porque ele está vinculado a um ponto de coleta."
      });
    }

    // Exclui o usuário.
    // Se houver vínculos protegidos por chaves estrangeiras,
    // o PostgreSQL impedirá a operação.
    await cliente.query(
      `DELETE FROM public.usuario
       WHERE id = $1`,
      [id]
    );

    // Registra a exclusão sem armazenar senha ou token.
    await registrarHistorico(cliente, req, {
      acao: "EXCLUIR_USUARIO",
      entidade: "USUARIO",
      registroId: id,
      descricao:
        `Usuário ${usuario.nome} (#${id}) excluído.`,
      dadosAnteriores: {
        nome: usuario.nome,
        email: usuario.email,
        tipo_perfil: usuario.tipo_perfil,
        status_homologacao:
          usuario.status_homologacao
      },
      dadosNovos: null
    });

    // Confirma a exclusão e o histórico juntos.
    await cliente.query("COMMIT");

    return res.status(200).json({
      mensagem: "Usuário excluído com sucesso.",
      usuario: {
        id: usuario.id,
        nome: usuario.nome
      }
    });

  } catch (erro) {
    if (cliente) {
      try {
        await cliente.query("ROLLBACK");
      } catch (erroRollback) {
        console.error(
          "Erro ao desfazer exclusão de usuário:",
          erroRollback.message
        );
      }
    }

    console.error("Erro ao excluir usuário:", erro.message);

    if (erro.code === "23503") {
      return res.status(409).json({
        erro:
          "Não é possível excluir este usuário porque ele possui registros vinculados."
      });
    }

    return res.status(500).json({
      erro: "Não foi possível excluir o usuário."
    });

  } finally {
    if (cliente) {
      cliente.release();
    }
  }
}

module.exports = {
  editarUsuarioAdmin,
  excluirUsuarioAdmin
};
