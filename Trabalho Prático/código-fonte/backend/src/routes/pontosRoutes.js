const express = require("express");
const router = express.Router();

const {
  listarPontos,
  cadastrarPonto
} = require("../controllers/pontosController");

const {
  autenticar,
  permitirPerfis
} = require("../middlewares/authMiddleware");

router.get("/", listarPontos);

router.post(
  "/",
  autenticar,
  permitirPerfis("GESTOR"),
  cadastrarPonto
);

module.exports = router;