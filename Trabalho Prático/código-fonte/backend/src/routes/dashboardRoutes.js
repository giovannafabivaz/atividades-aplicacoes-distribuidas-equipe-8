const express = require("express");
const router = express.Router();

const {
  dashboardGeral,
  dashboardAgendamentos
} = require("../controllers/dashboardController");

const {
  autenticar,
  permitirPerfis
} = require("../middlewares/authMiddleware");

// Apenas administradores homologados
router.use(
  autenticar,
  permitirPerfis("ADMINISTRADOR")
);

router.get("/geral", dashboardGeral);
router.get("/agendamentos", dashboardAgendamentos);

module.exports = router;