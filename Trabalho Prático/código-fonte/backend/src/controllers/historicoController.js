
const pool = require("../config/database");

// =====================================================
// LISTAR HISTÓRICO DE ATIVIDADES
// ACESSO EXCLUSIVO DO ADMINISTRADOR
// =====================================================
async function listarHistorico(req, res) {
  const perfil = String(req.query.perfil || "")
    .trim()
    .toUpperCase();

  const busca = String(req.query.busca || "").trim();

  const paginaInformada = Number(req.query.pagina || 1);
  const limiteInformado = Number(req.query.limite || 20);

  if (!["ADMINISTRADOR", "GESTOR"].includes(perfil)) {
    return res.status(400).json({
      erro:
        "Informe o perfil ADMINISTRADOR ou GESTOR."
    });
  }

  if (
    !Number.isSafeInteger(paginaInformada) ||
    paginaInformada < 1
  ) {
    return res.status(400).json({
      erro: "Página inválida."
    });
  }

  if (
    !Number.isSafeInteger(limiteInformado) ||
    limiteInformado < 1 ||
    limiteInformado > 100
  ) {
    return res.status(400).json({
      erro: "O limite deve estar entre 1 e 100."
    });
  }

  if (busca.length > 200) {
    return res.status(400).json({
      erro: "A pesquisa deve ter no máximo 200 caracteres."
    });
  }

  const pagina = paginaInformada;
  const limite = limiteInformado;
  const deslocamento = (pagina - 1) * limite;

  try {
    const parametros = [perfil];

    let filtro = `
      WHERE usuario_perfil = $1
    `;

    if (busca) {
      parametros.push(`%${busca}%`);

      filtro += `
        AND (
          usuario_nome ILIKE $2
          OR acao ILIKE $2
          OR entidade ILIKE $2
          OR registro_id ILIKE $2
          OR descricao ILIKE $2
          OR dados_anteriores::text ILIKE $2
          OR dados_novos::text ILIKE $2
        )
      `;
    }

    const resultadoTotal = await pool.query(
      `SELECT COUNT(*)::integer AS total
       FROM public.historico_atividades
       ${filtro}`,
      parametros
    );

    const total = resultadoTotal.rows[0].total;

    const parametrosListagem = [
      ...parametros,
      limite,
      deslocamento
    ];

    const indiceLimite = parametros.length + 1;
    const indiceDeslocamento = parametros.length + 2;

    const resultado = await pool.query(
      `SELECT
         id,
         usuario_id,
         usuario_nome,
         usuario_perfil,
         acao,
         entidade,
         registro_id,
         descricao,
         dados_anteriores,
         dados_novos,
         data_hora
       FROM public.historico_atividades
       ${filtro}
       ORDER BY data_hora DESC, id DESC
       LIMIT $${indiceLimite}
       OFFSET $${indiceDeslocamento}`,
      parametrosListagem
    );

    return res.status(200).json({
      perfil,
      pagina,
      limite,
      total,
      total_paginas: Math.ceil(total / limite),
      atividades: resultado.rows
    });

  } catch (erro) {
    console.error(
      "Erro ao consultar histórico de atividades:",
      erro.message
    );

    return res.status(500).json({
      erro:
        "Não foi possível consultar o histórico de atividades."
    });
  }
}

module.exports = {
  listarHistorico
};