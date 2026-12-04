const express = require("express");
const router = express.Router();

const {
  cadastrarUsuario
} = require("../controllers/usuariosController");

const {
  autenticar,
  permitirPerfis
} = require("../middlewares/authMiddleware");

router.post("/", cadastrarUsuario);

router.get("/me", autenticar, (req, res) => {
  res.json(req.usuario);
});

router.get(
  "/admin/teste",
  autenticar,
  permitirPerfis("ADMINISTRADOR"),
  (req, res) => {
    res.json({
      mensagem: "Acesso de administrador autorizado"
    });
  }
);

module.exports = router;