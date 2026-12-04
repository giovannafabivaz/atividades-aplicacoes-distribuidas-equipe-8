
const express = require("express");
const router = express.Router();
const pool = require("../config/database");

const {
  autenticar,
  permitirPerfis
} = require("../middlewares/authMiddleware");

const {
  listarMeusPontos,
  cadastrarMeuPonto,
  editarMeuPonto,
  alterarStatusAtivoMeuPonto
} = require("../controllers/gestorController");

// Todas as rotas exigem autenticação de gestor.
router.use(autenticar, permitirPerfis("GESTOR"));

// =====================================================
// PONTOS DE COLETA DO GESTOR
// =====================================================

// Listar os pontos pertencentes ao gestor.
router.get("/pontos", listarMeusPontos);

// Cadastrar um novo ponto.
router.post("/pontos", cadastrarMeuPonto);

// Editar os dados de um ponto existente.
router.patch("/pontos/:id", editarMeuPonto);

// Ativar ou desativar um ponto homologado do próprio gestor.
router.patch(
  "/pontos/:id/ativo",
  alterarStatusAtivoMeuPonto
);

// =====================================================
// TIPOS DE ENTIDADE
// =====================================================

router.get("/tipos-entidade", async (req, res) => {
  try {
    const resultado = await pool.query(
      "SELECT id, nome FROM public.tipo_entidade ORDER BY nome"
    );

    return res.json(resultado.rows);
  } catch (erro) {
    console.error(
      "Erro ao listar tipos de entidade:",
      erro.message
    );

    return res.status(500).json({
      erro: "Não foi possível carregar os tipos de entidade."
    });
  }
});

// =====================================================
// MATERIAIS ACEITOS
// =====================================================

router.get("/materiais", async (req, res) => {
  try {
    const resultado = await pool.query(
      "SELECT id, nome FROM public.categoria_material ORDER BY nome"
    );

    return res.json(resultado.rows);
  } catch (erro) {
    console.error(
      "Erro ao listar materiais:",
      erro.message
    );

    return res.status(500).json({
      erro: "Não foi possível carregar os materiais."
    });
  }
});

module.exports = router;
