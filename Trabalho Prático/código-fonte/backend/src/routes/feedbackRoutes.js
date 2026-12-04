const express = require("express");
const router = express.Router();

const {
  criarFeedback,
  listarMeusFeedbacks
} = require("../controllers/feedbackController");

const {
  autenticar,
  permitirPerfis
} = require("../middlewares/authMiddleware");

router.post(
  "/",
  autenticar,
  permitirPerfis("CIDADAO"),
  criarFeedback
);

router.get(
  "/meus",
  autenticar,
  permitirPerfis("CIDADAO"),
  listarMeusFeedbacks
);

module.exports = router;