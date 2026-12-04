const pool = require("../config/database");

async function criarFeedback(req, res) {
  try {
    const { ponto_id, motivo } = req.body || {};
    const pontoId = Number(ponto_id);

    if (
      !Number.isInteger(pontoId) ||
      pontoId <= 0 ||
      typeof motivo !== "string" ||
      motivo.trim().length < 10 ||
      motivo.trim().length > 2000
    ) {
      return res.status(400).json({
        erro: "Informe um ponto válido e um feedback entre 10 e 2000 caracteres"
      });
    }

    const resultado = await pool.query(
      `INSERT INTO public.denuncia
         (usuario_id, ponto_id, motivo, status)
       SELECT $1, p.id, $3, 'ABERTA'
       FROM public.ponto_coleta p
       WHERE p.id = $2
       RETURNING id, ponto_id, motivo, status, data_criacao`,
      [req.usuario.id, pontoId, motivo.trim()]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        erro: "Ponto de coleta não encontrado"
      });
    }

    return res.status(201).json({
      mensagem: "Feedback enviado com sucesso",
      feedback: resultado.rows[0]
    });
  } catch (erro) {
    console.error("Erro ao enviar feedback:", erro.message);
    return res.status(500).json({
      erro: "Erro ao enviar feedback"
    });
  }
}

async function listarMeusFeedbacks(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT d.id, d.ponto_id, p.nome AS ponto_nome,
              d.motivo, d.status, d.data_criacao
       FROM public.denuncia d
       JOIN public.ponto_coleta p ON p.id = d.ponto_id
       WHERE d.usuario_id = $1
       ORDER BY d.data_criacao DESC`,
      [req.usuario.id]
    );

    return res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao consultar feedbacks:", erro.message);
    return res.status(500).json({
      erro: "Erro ao consultar feedbacks"
    });
  }
}

module.exports = {
  criarFeedback,
  listarMeusFeedbacks
};