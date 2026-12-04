const express = require("express");
const router = express.Router();

const {
  registrarImpacto,
  consultarMeuImpacto,
  listarHistoricoImpacto
} = require("../controllers/impactoController");

const {
  autenticar,
  permitirPerfis
} = require("../middlewares/authMiddleware");

router.post(
  "/registrar",
  autenticar,
  permitirPerfis("GESTOR", "ADMIN"),
  registrarImpacto
);

router.get(
  "/meu",
  autenticar,
  permitirPerfis("CIDADAO"),
  consultarMeuImpacto
);

router.get(
  "/historico",
  autenticar,
  permitirPerfis("CIDADAO"),
  listarHistoricoImpacto
);

module.exports = router;