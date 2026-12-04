const pool = require("../config/database");

async function registrarImpacto(req, res) {
  try {
    const { agendamento_id, cidadao_id, peso_kg, categoria_id } = req.body || {};
    const peso = Number(peso_kg);

    if (!Number.isFinite(peso) || peso <= 0) {
      return res.status(400).json({ erro: "Informe um peso válido maior que zero." });
    }

    let cidadaoAlvoId = cidadao_id ? Number(cidadao_id) : null;

    if (!cidadaoAlvoId && agendamento_id) {
      const agRes = await pool.query(
        `SELECT cidadao_id, categoria_id FROM public.agendamento WHERE id = $1`,
        [Number(agendamento_id)]
      );
      if (agRes.rows.length > 0) {
        cidadaoAlvoId = agRes.rows[0].cidadao_id;
      }
    }

    if (!cidadaoAlvoId) {
      cidadaoAlvoId = req.usuario.id;
    }

    // Busca fatores de impacto da categoria no banco (ou usa padrão seguro se não houver coluna)
    let fatorCo2 = 2.5;
    let fatorAgua = 50;

    if (categoria_id) {
      try {
        const catRes = await pool.query(
          `SELECT * FROM public.categoria_residuo WHERE id = $1`,
          [Number(categoria_id)]
        );
        if (catRes.rows.length > 0) {
          const cat = catRes.rows[0];
          if (Number(cat.fator_co2) > 0) fatorCo2 = Number(cat.fator_co2);
          if (Number(cat.fator_agua) > 0) fatorAgua = Number(cat.fator_agua);
        }
      } catch (_) {
        // Mantém fatores padrão caso a tabela de categoria não tenha colunas de fator
      }
    }

    const co2EvitadoKg = Number((peso * fatorCo2).toFixed(2));
    const aguaPreservadaL = Number((peso * fatorAgua).toFixed(2));

    const insertRes = await pool.query(
      `
      INSERT INTO public.impacto_ecologico (
        cidadao_id,
        agendamento_id,
        agua_preservada_l,
        co2_evitado_kg,
        data_calculo
      )
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING *
      `,
      [
        cidadaoAlvoId,
        agendamento_id ? Number(agendamento_id) : null,
        aguaPreservadaL,
        co2EvitadoKg,
      ]
    );

    return res.status(201).json({
      mensagem: "Impacto ecológico registrado com sucesso",
      impacto: insertRes.rows[0],
    });
  } catch (erro) {
    console.error("Erro ao registrar impacto:", erro.message);
    return res.status(500).json({
      erro: "Erro ao registrar impacto ecológico",
    });
  }
}

async function consultarMeuImpacto(req, res) {
  try {
    const resultado = await pool.query(
      `
      SELECT
        COUNT(*)::integer AS total_registros,
        COALESCE(SUM(i.agua_preservada_l), 0) AS agua_preservada_l,
        COALESCE(SUM(i.co2_evitado_kg), 0) AS co2_evitado_kg
      FROM public.impacto_ecologico i
      WHERE i.cidadao_id = $1
      `,
      [req.usuario.id]
    );

    return res.json({
      mensagem: "Impacto ecológico consultado com sucesso",
      impacto: resultado.rows[0],
    });
  } catch (erro) {
    console.error("Erro ao consultar impacto:", erro.message);

    return res.status(500).json({
      erro: "Erro ao consultar impacto ecológico",
    });
  }
}

async function listarHistoricoImpacto(req, res) {
  try {
    const resultado = await pool.query(
      `
      SELECT
        i.id,
        i.agendamento_id,
        i.agua_preservada_l,
        i.co2_evitado_kg,
        i.data_calculo
      FROM public.impacto_ecologico i
      WHERE i.cidadao_id = $1
      ORDER BY i.data_calculo DESC
      `,
      [req.usuario.id]
    );

    return res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao listar impacto:", erro.message);

    return res.status(500).json({
      erro: "Erro ao listar histórico de impacto",
    });
  }
}

module.exports = {
  registrarImpacto,
  consultarMeuImpacto,
  listarHistoricoImpacto,
};