const pool = require("../config/database");

async function listarConteudos(req, res) {
  try {
    const { categoria } = req.query;

    const resultado = await pool.query(
      `
      SELECT
        ce.id,
        ce.titulo,
        ce.tipo,
        ce.corpo_texto,
        ce.categoria_id,
        cm.nome AS categoria_nome
      FROM public.conteudo_educativo ce
      LEFT JOIN public.categoria_material cm
        ON cm.id = ce.categoria_id
      WHERE (
        $1::text IS NULL
        OR cm.nome ILIKE '%' || $1 || '%'
      )
      ORDER BY ce.id
      `,
      [categoria || null]
    );

    res.json(resultado.rows);

  } catch (erro) {
    console.error("Erro ao listar conteúdos:", erro.message);

    res.status(500).json({
      erro: "Erro ao consultar conteúdos educativos"
    });
  }
}

async function buscarConteudo(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        erro: "ID inválido"
      });
    }

    const resultado = await pool.query(
      `
      SELECT
        ce.id,
        ce.titulo,
        ce.tipo,
        ce.corpo_texto,
        ce.categoria_id,
        cm.nome AS categoria_nome
      FROM public.conteudo_educativo ce
      LEFT JOIN public.categoria_material cm
        ON cm.id = ce.categoria_id
      WHERE ce.id = $1
      `,
      [id]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        erro: "Conteúdo não encontrado"
      });
    }

    res.json(resultado.rows[0]);

  } catch (erro) {
    console.error("Erro ao buscar conteúdo:", erro.message);

    res.status(500).json({
      erro: "Erro ao buscar conteúdo educativo"
    });
  }
}

module.exports = {
  listarConteudos,
  buscarConteudo
};