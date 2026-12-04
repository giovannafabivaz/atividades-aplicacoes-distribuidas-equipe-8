const express = require("express");
const router = express.Router();

const { autenticar, permitirPerfis } = require("../middlewares/authMiddleware");
const {
  criarAgendamento,
  listarMeusAgendamentos,
  editarAgendamento,
  cancelarAgendamento,
  excluirAgendamento,
  atualizarStatusAgendamento,
  sugerirReagendamento,
  aceitarProposta,
  recusarProposta
} = require("../controllers/agendamentosController");

/**
 * 1. CRIAR AGENDAMENTO
 *
 * Somente cidadão autenticado.
 */
router.post(
  "/",
  autenticar,
  permitirPerfis("CIDADAO"),
  criarAgendamento
);

/**
 * 2. LISTAR AGENDAMENTOS
 *
 * CIDADAO:
 *   Visualiza somente os próprios agendamentos.
 *
 * GESTOR:
 *   Visualiza os agendamentos dos seus pontos.
 *
 * ADMINISTRADOR:
 *   Visualiza todos os agendamentos.
 */
router.get(
  "/meus",
  autenticar,
  permitirPerfis("CIDADAO", "GESTOR", "ADMINISTRADOR"),
  listarMeusAgendamentos
);

/**
 * 3. EDITAR OU REAGENDAR
 *
 * Somente cidadão autenticado.
 * O controlador verifica se o agendamento pertence a ele.
 */
router.put(
  "/:id",
  autenticar,
  permitirPerfis("CIDADAO"),
  editarAgendamento
);

/**
 * 4. CANCELAR AGENDAMENTO
 *
 * Somente cidadão autenticado.
 */
router.patch(
  "/:id/cancelar",
  autenticar,
  permitirPerfis("CIDADAO"),
  cancelarAgendamento
);

/**
 * 5. EXCLUIR AGENDAMENTO
 *
 * Somente cidadão autenticado.
 */
router.delete(
  "/:id",
  autenticar,
  permitirPerfis("CIDADAO"),
  excluirAgendamento
);

/**
 * 6. ATUALIZAR STATUS DA DOAÇÃO
 *
 * GESTOR:
 *   PENDENTE -> APROVADO
 *   APROVADO -> CONCLUIDO
 *   Somente nos seus pontos de coleta.
 *
 * ADMINISTRADOR:
 *   PENDENTE -> APROVADO
 *   APROVADO -> CONCLUIDO
 *   APROVADO -> PENDENTE (reversão)
 *   CONCLUIDO -> APROVADO (reversão)
 *
 * A autorização para reverter é verificada
 * no agendamentosController.js.
 */
router.patch(
  "/:id/status",
  autenticar,
  permitirPerfis("GESTOR", "ADMINISTRADOR"),
  atualizarStatusAgendamento
);

/**
 * 7. SUGERIR REAGENDAMENTO
 *
 * Gestor do ponto sugere uma nova data para um agendamento PENDENTE.
 */
router.post(
  "/:id/sugerir-reagendamento",
  autenticar,
  permitirPerfis("GESTOR"),
  sugerirReagendamento
);

/**
 * 8. ACEITAR PROPOSTA DE REAGENDAMENTO
 *
 * Cidadão aceita a proposta de nova data sugerida pela entidade.
 */
router.patch(
  "/propostas/:propostaId/aceitar",
  autenticar,
  permitirPerfis("CIDADAO"),
  aceitarProposta
);

/**
 * 9. RECUSAR PROPOSTA DE REAGENDAMENTO
 *
 * Cidadão recusa a proposta de nova data e cancela o agendamento.
 */
router.patch(
  "/propostas/:propostaId/recusar",
  autenticar,
  permitirPerfis("CIDADAO"),
  recusarProposta
);

module.exports = router;