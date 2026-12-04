
const express = require("express");
const router = express.Router();

const {
  listarPendentes,
  homologarUsuario,
  homologarPonto,
  listarTodosPontos,
  cadastrarPontoAdmin,
  editarPontoAdmin,
  excluirPontoAdmin,
  listarGestoresHomologados,
  listarTodosUsuarios,
  reverterRejeicaoUsuario
} = require("../controllers/adminController");

const {
  editarUsuarioAdmin,
  excluirUsuarioAdmin
} = require("../controllers/adminUsuariosController");

const {
  listarTiposEntidade,
  criarTipoEntidade,
  editarTipoEntidade,
  excluirTipoEntidade,
  listarMateriais,
  criarMaterial,
  editarMaterial,
  excluirMaterial
} = require("../controllers/adminCategoriasController");

const {
  listarHistorico
} = require("../controllers/historicoController");

const {
  autenticar,
  permitirPerfis
} = require("../middlewares/authMiddleware");

// =====================================================
// SEGURANÇA
// =====================================================

// Todas as rotas exigem administrador autenticado.
// Gestores e cidadãos não podem acessar estas rotas.
router.use(
  autenticar,
  permitirPerfis("ADMINISTRADOR")
);

// =====================================================
// HISTÓRICO DE ATIVIDADES
// =====================================================

// Somente o administrador pode consultar.
//
// Exemplos:
// GET /admin/historico?perfil=ADMINISTRADOR
// GET /admin/historico?perfil=GESTOR
// GET /admin/historico?perfil=GESTOR&busca=ponto
// GET /admin/historico?perfil=ADMINISTRADOR&pagina=2
router.get("/historico", listarHistorico);

// =====================================================
// LISTAGEM ADMINISTRATIVA
// =====================================================

router.get("/pendentes", listarPendentes);
router.get("/pontos", listarTodosPontos);
router.get("/gestores", listarGestoresHomologados);
router.get("/usuarios", listarTodosUsuarios);

// =====================================================
// EDIÇÃO E EXCLUSÃO DE USUÁRIOS
// =====================================================

// Somente nome e e-mail podem ser editados.
router.patch(
  "/usuarios/:id",
  editarUsuarioAdmin
);

router.delete(
  "/usuarios/:id",
  excluirUsuarioAdmin
);

// =====================================================
// CADASTRO, EDIÇÃO E EXCLUSÃO DE PONTOS
// =====================================================

router.post(
  "/pontos",
  cadastrarPontoAdmin
);

router.patch(
  "/pontos/:id",
  editarPontoAdmin
);

router.delete(
  "/pontos/:id",
  excluirPontoAdmin
);

// =====================================================
// HOMOLOGAÇÃO DE USUÁRIOS E PONTOS
// =====================================================

router.patch(
  "/usuarios/:id/homologacao",
  homologarUsuario
);

router.patch(
  "/pontos/:id/homologacao",
  homologarPonto
);

// =====================================================
// REVERTER REJEIÇÃO DE USUÁRIO
// REJEITADO -> PENDENTE
// =====================================================

router.patch(
  "/usuarios/:id/reverter-rejeicao",
  reverterRejeicaoUsuario
);

// =====================================================
// TIPOS DE ENTIDADE
// =====================================================

router.get(
  "/tipos-entidade",
  listarTiposEntidade
);

router.post(
  "/tipos-entidade",
  criarTipoEntidade
);

router.patch(
  "/tipos-entidade/:id",
  editarTipoEntidade
);

router.delete(
  "/tipos-entidade/:id",
  excluirTipoEntidade
);

// =====================================================
// MATERIAIS ACEITOS
// =====================================================

router.get(
  "/materiais",
  listarMateriais
);

router.post(
  "/materiais",
  criarMaterial
);

router.patch(
  "/materiais/:id",
  editarMaterial
);

router.delete(
  "/materiais/:id",
  excluirMaterial
);

// =====================================================
// EXPORTAÇÃO
// =====================================================

module.exports = router;