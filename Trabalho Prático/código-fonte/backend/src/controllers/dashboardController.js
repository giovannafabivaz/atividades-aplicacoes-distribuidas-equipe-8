const pool = require("../config/database");

async function dashboardGeral(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM public.usuario)::integer
          AS total_usuarios,

        (SELECT COUNT(*) FROM public.ponto_coleta)::integer
          AS total_pontos,

        (SELECT COUNT(*) FROM public.ponto_coleta
         WHERE status_homologacao::text = 'HOMOLOGADO')::integer
          AS pontos_homologados,

        (SELECT COUNT(*) FROM public.agendamento)::integer
          AS total_agendamentos,

        (SELECT COUNT(*) FROM public.agendamento
         WHERE status::text = 'PENDENTE')::integer
          AS agendamentos_pendentes,

        (SELECT COUNT(*) FROM public.agendamento
         WHERE status::text = 'CONCLUIDO')::integer
          AS agendamentos_concluidos,

        (SELECT COALESCE(SUM(agua_preservada_l), 0)
         FROM public.impacto_ecologico)
          AS agua_preservada_l,

        (SELECT COALESCE(SUM(co2_evitado_kg), 0)
         FROM public.impacto_ecologico)
          AS co2_evitado_kg
    `);

    return res.json(resultado.rows[0]);

  } catch (erro) {
    console.error("Erro no dashboard:", erro.message);

    return res.status(500).json({
      erro: "Erro ao consultar dashboard"
    });
  }
}

async function dashboardAgendamentos(req, res) {
  try {
    const resultado = await pool.query(`
      SELECT
        status::text AS status,
        COUNT(*)::integer AS quantidade
      FROM public.agendamento
      GROUP BY status
      ORDER BY status
    `);

    return res.json(resultado.rows);

  } catch (erro) {
    console.error("Erro no dashboard:", erro.message);

    return res.status(500).json({
      erro: "Erro ao consultar agendamentos"
    });
  }
}

module.exports = {
  dashboardGeral,
  dashboardAgendamentos
};