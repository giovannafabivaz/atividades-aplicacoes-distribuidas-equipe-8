const express = require("express");
const router = express.Router();

const {
  listarConteudos,
  buscarConteudo
} = require("../controllers/conteudosController");

router.get("/", listarConteudos);
router.get("/:id", buscarConteudo);

module.exports = router;