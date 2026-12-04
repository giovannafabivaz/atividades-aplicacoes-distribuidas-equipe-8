const pool = require("../config/database");

// =====================================================
// LISTAR PONTOS PÚBLICOS
// Somente pontos homologados e ativos.
// =====================================================
async function listarPontos(req, res) {
  try {
    const { busca, categoria } = req.query;

    const resultado = await pool.query(
      `
      SELECT
        p.id,
        p.nome,
        p.tipo_entidade,
        p.endereco,
        ST_Y(p.geolocalizacao::geometry) AS latitude,
        ST_X(p.geolocalizacao::geometry) AS longitude,
        p.capacidade_recebimento,
        p.status_homologacao,
        p.ativo,
        COALESCE(
          ARRAY_AGG(DISTINCT c.id) FILTER (WHERE c.id IS NOT NULL),
          '{}'
        ) AS categoria_ids,
        COALESCE(
          ARRAY_AGG(DISTINCT c.nome) FILTER (WHERE c.nome IS NOT NULL),
          '{}'
        ) AS materiais_aceitos
      FROM public.ponto_coleta p
      LEFT JOIN public.ponto_categoria pc
        ON pc.ponto_id = p.id
      LEFT JOIN public.categoria_material c
        ON c.id = pc.categoria_id
      WHERE p.status_homologacao::text = 'HOMOLOGADO'
        AND p.ativo = TRUE
        AND (
          $1::text IS NULL
          OR p.nome ILIKE '%' || $1 || '%'
          OR p.endereco ILIKE '%' || $1 || '%'
        )
        AND (
          $2::text IS NULL
          OR EXISTS (
            SELECT 1
            FROM public.ponto_categoria pc2
            JOIN public.categoria_material c2
              ON c2.id = pc2.categoria_id
            WHERE pc2.ponto_id = p.id
              AND c2.nome ILIKE '%' || $2 || '%'
          )
        )
      GROUP BY p.id
      ORDER BY p.id
      `,
      [busca || null, categoria || null]
    );

    return res.json(resultado.rows);
  } catch (erro) {
    console.error(
      "Erro ao buscar pontos:",
      erro.message
    );

    return res.status(500).json({
      erro: "Erro ao consultar pontos de coleta"
    });
  }
}

async function cadastrarPonto(req, res) {
  const client = await pool.connect();
  try {
    const {
      nome,
      tipo_entidade,
      endereco,
      latitude,
      longitude,
      capacidade_recebimento,
      categoria_ids
    } = req.body || {};

    const lat = Number(latitude);
    const lon = Number(longitude);
    const capacidade = Number(capacidade_recebimento);

    if (
      typeof nome !== "string" || !nome.trim() ||
      typeof tipo_entidade !== "string" || !tipo_entidade.trim() ||
      typeof endereco !== "string" || !endereco.trim() ||
      latitude == null || longitude == null ||
      !Number.isFinite(lat) || lat < -90 || lat > 90 ||
      !Number.isFinite(lon) || lon < -180 || lon > 180 ||
      !Number.isInteger(capacidade) || capacidade < 0
    ) {
      return res.status(400).json({
        erro: "Dados do ponto de coleta inválidos"
      });
    }

    await client.query("BEGIN");

    const resultado = await client.query(
      `
      INSERT INTO public.ponto_coleta
        (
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
        $1,
        $2,
        $3,
        $4,
        ST_SetSRID(
          ST_MakePoint($5, $6),
          4326
        )::extensions.geography,
        $7,
        'PENDENTE',
        TRUE
      )
      RETURNING
        id,
        gestor_id,
        nome,
        endereco,
        capacidade_recebimento,
        status_homologacao,
        ativo
      `,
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

    const novoPonto = resultado.rows[0];

    if (Array.isArray(categoria_ids) && categoria_ids.length > 0) {
      const idsValidos = categoria_ids
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0);

      for (const catId of idsValidos) {
        await client.query(
          `
          INSERT INTO public.ponto_categoria (ponto_id, categoria_id)
          VALUES ($1, $2)
          ON CONFLICT DO NOTHING
          `,
          [novoPonto.id, catId]
        );
      }
    }

    await client.query("COMMIT");

    return res.status(201).json({
      mensagem: "Ponto cadastrado e aguardando homologação",
      ponto: novoPonto
    });
  } catch (erro) {
    await client.query("ROLLBACK");
    console.error("Erro ao cadastrar ponto:", erro.message);

    return res.status(500).json({
      erro: "Erro ao cadastrar ponto de coleta"
    });
  } finally {
    client.release();
  }
}