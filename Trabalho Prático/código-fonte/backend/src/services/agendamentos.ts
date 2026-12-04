/**
 * Agendamentos de entrega/recolhimento: criação, edição, cancelamento, exclusão,
 * transições de status (com cálculo de impacto), recusa e sugestão de nova data.
 */
import { ApiError, type Entrada, type Registro, type Usuario } from "../http/tipos";
import { registrarAuditoria, registrarComResponsavel } from "./auditoria";
import type { Contexto } from "./contexto";
import { registrarImpacto, removerImpacto } from "./impacto";
import {
  aparar,
  arredondar,
  data,
  envelope,
  exigir,
  id,
  idPositivo,
  isoInstante,
  numero,
  ou,
  paginacao,
  presente,
  primeiro,
  selecionar,
  texto,
} from "./valores";

const STATUS_ABERTOS = ["PENDENTE", "APROVADO"];

/** Lista conforme o perfil; o admin com ?pagina recebe o formato paginado com totais. */
export async function listarMeus(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro[] | Registro> {
  if (u.perfil === "ADMINISTRADOR" && "pagina" in r.query) return listarPaginado(ctx, r);
  return u.perfil === "ADMINISTRADOR"
    ? ctx.db.query("agendamentos.listar.ADMINISTRADOR")
    : ctx.db.query(`agendamentos.listar.${u.perfil}`, u.id);
}

async function exigirHorarioLivre(ctx: Contexto, ponto: number, quando: Date, ignorar: number): Promise<void> {
  if ((await ctx.db.query("agendamentos.conflitoHorario", ponto, quando, ignorar)).length > 0)
    throw new ApiError(409, "Este horário já está reservado neste ponto de coleta. Escolha outro horário.");
}

export async function criar(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const quando = data(r.body.data_hora);
  const tipo = texto(r.body.tipo);
  exigir(
    idPositivo(r.body.ponto_id) &&
      idPositivo(r.body.categoria_id) &&
      quando !== null &&
      quando.getTime() > Date.now() &&
      ["ENTREGA", "RECOLHIMENTO"].includes(tipo),
    "Dados do agendamento inválidos",
  );
  const ponto = id(r.body.ponto_id);
  const categoria = id(r.body.categoria_id);
  return ctx.db.transacao(async () => {
    primeiro(
      await ctx.db.query("agendamentos.criarAgendamentoPonto", ponto),
      "Ponto de coleta não encontrado ou não homologado",
    );
    exigir(
      (await ctx.db.query("agendamentos.criarAgendamentoCategoria", ponto, categoria)).length > 0,
      "Esse ponto não recebe a categoria informada",
    );
    await exigirHorarioLivre(ctx, ponto, quando, 0);
    return envelope(
      "Agendamento criado com sucesso",
      "agendamento",
      await ctx.db.query("agendamentos.criarAgendamentoResultado", u.id, ponto, categoria, quando, tipo),
    );
  });
}

export async function editar(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  exigir(idPositivo(r.params.id), "ID de agendamento inválido.");
  const agId = id(r.params.id);
  const ag = primeiro(
    await ctx.db.query("agendamentos.editarAgendamentoAgendamentoExistente", agId, u.id),
    "Agendamento não encontrado ou não pertence a você.",
  );
  exigir(
    !["CONCLUIDO", "CANCELADO"].includes(String(ag.status)),
    `Não é possível editar um agendamento com status ${String(ag.status)}.`,
  );
  const novaData = presente(r.body.data_hora);
  const quando = novaData ? data(r.body.data_hora) : data(ag.data_hora);
  exigir(!novaData || (quando !== null && quando.getTime() > Date.now()), "A nova data/hora deve ser futura e válida.");
  if (novaData && quando) await exigirHorarioLivre(ctx, id(ag.ponto_id), quando, agId);
  const linhas = await ctx.db.query(
    "agendamentos.editarAgendamentoResultado",
    quando,
    ou(r.body.tipo, ag.tipo),
    ou(r.body.categoria_id, ag.categoria_id),
    agId,
    u.id,
  );
  return envelope("Agendamento atualizado com sucesso!", "agendamento", linhas);
}

/**
 * PATCH /agendamentos/:id/status — porta única para mudar o status:
 * - CANCELADO pelo cidadão: cancela o próprio agendamento;
 * - CANCELADO pelo gestor/admin: recusa a doação (exige justificativa);
 * - PENDENTE, APROVADO ou CONCLUIDO: fluxo do gestor/admin (com reversão e impacto).
 */
export async function alterarStatus(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const novo = texto(r.body.status);
  if (novo === "CANCELADO") return u.perfil === "CIDADAO" ? cancelar(ctx, r, u) : recusar(ctx, r, u);
  if (u.perfil === "CIDADAO") throw new ApiError(403, "O cidadão só pode cancelar o próprio agendamento.");
  return atualizarStatus(ctx, r, u);
}

/** PATCH /agendamentos/:id/propostas/atual — o cidadão responde à proposta de nova data. */
export function responderProposta(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const decisao = texto(r.body.decisao).toUpperCase();
  exigir(["ACEITA", "RECUSADA"].includes(decisao), "Informe a decisão: ACEITA ou RECUSADA.");
  return responderSugestao(ctx, r, u, decisao === "ACEITA");
}

async function cancelar(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const linhas = await ctx.db.query("agendamentos.cancelarAgendamentoResultado", id(r.params.id), u.id);
  const ag = primeiro(linhas, "Agendamento não encontrado ou não pode ser cancelado");
  return { mensagem: "Agendamento cancelado com sucesso", agendamento: ag };
}

export async function excluir(ctx: Contexto, r: Entrada, u: Usuario): Promise<null> {
  primeiro(
    await ctx.db.query("agendamentos.excluirAgendamentoResultado", id(r.params.id), u.id),
    "Agendamento não encontrado ou permissão negada.",
  );
  return null;
}

/**
PENDENTE→APROVADO→CONCLUIDO (gestor do ponto ou admin).
 * Concluir exige peso_kg e grava o impacto; o admin pode reverter (reverter: true),
 * e reverter uma conclusão estorna o impacto.
 */
async function atualizarStatus(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  exigir(idPositivo(r.params.id), "ID de agendamento inválido.");
  const agId = id(r.params.id);
  const novo = texto(r.body.status);
  const reverter = r.body.reverter === true;
  exigir(
    ["PENDENTE", "APROVADO", "CONCLUIDO"].includes(novo) &&
      (!("reverter" in r.body) || typeof r.body.reverter === "boolean"),
    "Dados inválidos.",
  );
  if (reverter && u.perfil !== "ADMINISTRADOR")
    throw new ApiError(403, "Somente o administrador pode reverter uma doação.");
  const anterior = reverter
    ? novo === "PENDENTE" ? "APROVADO" : novo === "APROVADO" ? "CONCLUIDO" : ""
    : novo === "APROVADO" ? "PENDENTE" : novo === "CONCLUIDO" ? "APROVADO" : "";
  exigir(anterior !== "", reverter ? "Reversão de status não permitida." : "Transição de status não permitida.");

  const impacto = ctx.impactoAutomatico;
  const pesoBruto = r.body.peso_kg;
  const peso = impacto && !reverter && novo === "CONCLUIDO" ? numero(pesoBruto) : null;
  exigir(
    peso === null ||
      ((typeof pesoBruto === "number" || typeof pesoBruto === "string") &&
        Number.isFinite(peso) &&
        peso > 0 &&
        peso <= 100000 &&
        arredondar(peso, 3) > 0),
    "Informe o peso do material em kg (maior que zero) para concluir",
  );

  return ctx.db.transacao(async () => {
    const [responsavel] = await ctx.db.query("agendamentos.atualizarStatusAgendamentoUsuarioResultado", u.id);
    if (!responsavel) throw new ApiError(403, "Usuário responsável não encontrado.");
    if (u.perfil !== responsavel.tipo_perfil) throw new ApiError(403, "Perfil do usuário incompatível.");
    const params: unknown[] = [novo, agId, anterior, u.perfil, u.id];
    if (impacto) params.push(peso === null ? null : arredondar(peso, 3));
    const ag = primeiro(
      await ctx.db.query(
        `agendamentos.atualizarStatusAgendamentoResultado.${impacto ? "comPeso" : "semPeso"}`,
        ...params,
      ),
      "Agendamento não encontrado, sem permissão ou status incompatível",
    );
    const acao = reverter
      ? novo === "PENDENTE" ? "REVERTER_APROVACAO" : "REVERTER_CONCLUSAO"
      : novo === "APROVADO" ? "APROVAR_DOACAO" : "CONCLUIR_DOACAO";
    const descricao = reverter
      ? `${novo === "PENDENTE" ? "Aprovação" : "Conclusão"} da doação #${agId} desfeita.`
      : `Doação #${agId}${novo === "APROVADO" ? " aprovada." : " concluída."}`;
    await registrarComResponsavel(ctx.db, u, responsavel, {
      acao,
      entidade: "AGENDAMENTO",
      registroId: agId,
      descricao,
      antes: { status: anterior, ponto_id: ag.ponto_id },
      depois: { status: novo, ponto_id: ag.ponto_id },
    });
    if (impacto) {
      if (reverter && anterior === "CONCLUIDO") await removerImpacto(ctx.db, agId);
      else if (novo === "CONCLUIDO") await registrarImpacto(ctx.db, agId);
    }
    return {
      mensagem: reverter ? "Status revertido com sucesso" : "Status atualizado com sucesso",
      agendamento: selecionar(ag, "id", "status"),
    };
  });
}

async function listarPaginado(ctx: Contexto, r: Entrada): Promise<Registro> {
  const { pagina, limite } = paginacao(r.query);
  const status = aparar(r.query.status).toUpperCase();
  exigir(
    status === "" || status === "TODOS" || ["PENDENTE", "APROVADO", "CONCLUIDO", "CANCELADO"].includes(status),
    "Status inválido.",
  );
  const busca = aparar(r.query.busca);
  exigir(busca.length <= 200, "A pesquisa deve ter no máximo 200 caracteres.");
  const st = status === "" || status === "TODOS" ? null : status;
  const termo = busca === "" ? null : `%${busca}%`;
  const [contagem] = await ctx.db.query("agendamentos.admin.total", st, termo, busca);
  const total = Number(contagem?.total ?? 0);
  const agendamentos = await ctx.db.query("agendamentos.admin.pagina", st, termo, busca, limite, (pagina - 1) * limite);
  const [totais] = await ctx.db.query("agendamentos.admin.totais");
  return { agendamentos, pagina, limite, total, total_paginas: Math.ceil(total / limite), totais: totais ?? {} };
}

/** Agendamento de um ponto do gestor (ou qualquer um, para o admin), bloqueado para atualização. */
async function agendamentoDoGestor(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  exigir(idPositivo(r.params.id), "ID de agendamento inválido.");
  return primeiro(
    await ctx.db.query("agendamentos.buscarDoGestor", id(r.params.id), u.perfil, u.id),
    "Agendamento não encontrado ou não pertence aos seus pontos de coleta.",
  );
}

function justificativa(valor: unknown, rotulo: string): string {
  const t = aparar(valor);
  exigir(t.length >= 10 && t.length <= 500, `Informe ${rotulo} com 10 a 500 caracteres.`);
  return t;
}

/** Gestor/admin recusa a doação com justificativa (status vira CANCELADO). */
async function recusar(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const motivo = justificativa(ou(r.body.justificativa, r.body.motivo), "a justificativa");
  return ctx.db.transacao(async () => {
    const ag = await agendamentoDoGestor(ctx, r, u);
    const agId = Number(ag.id);
    const anterior = texto(ag.status);
    if (!STATUS_ABERTOS.includes(anterior))
      throw new ApiError(409, "Só é possível recusar agendamentos pendentes ou aprovados.");
    primeiro(await ctx.db.query("agendamentos.recusarResultado", agId), "Agendamento não encontrado.");
    await registrarAuditoria(ctx.db, u, {
      acao: "RECUSAR_DOACAO",
      entidade: "AGENDAMENTO",
      registroId: agId,
      descricao: `Doação #${agId} recusada.`,
      antes: { status: anterior, ponto_id: ag.ponto_id },
      depois: { status: "CANCELADO", ponto_id: ag.ponto_id, justificativa: motivo },
    });
    return {
      mensagem: "Agendamento recusado e justificativa registrada.",
      agendamento: { id: agId, status: "CANCELADO", motivo_recusa: motivo },
    };
  });
}

/** Gestor/admin sugere nova data; a sugestão fica registrada no histórico de atividades. */
export async function sugerir(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const quando = data(r.body.data_hora_sugerida);
  exigir(quando !== null && quando.getTime() > Date.now(), "Informe uma nova data e hora futuras e válidas.");
  const motivo = justificativa(r.body.motivo, "o motivo da alteração");
  return ctx.db.transacao(async () => {
    const ag = await agendamentoDoGestor(ctx, r, u);
    const agId = Number(ag.id);
    if (!STATUS_ABERTOS.includes(texto(ag.status)))
      throw new ApiError(409, "Só é possível sugerir nova data para agendamentos pendentes ou aprovados.");
    await exigirHorarioLivre(ctx, id(ag.ponto_id), quando, agId);
    const sugerida = isoInstante(quando);
    await registrarAuditoria(ctx.db, u, {
      acao: "SUGERIR_REAGENDAMENTO",
      entidade: "AGENDAMENTO",
      registroId: agId,
      descricao: `Nova data sugerida para a doação #${agId}.`,
      antes: { data_hora: ag.data_hora },
      depois: { data_hora_sugerida: sugerida, motivo },
    });
    return {
      mensagem: "Sugestão de nova data enviada ao doador.",
      agendamento: { id: agId, status: ag.status, data_hora_sugerida: sugerida },
    };
  });
}

/** Cidadão aceita (data muda) ou recusa (data original mantida) a sugestão pendente. */
async function responderSugestao(ctx: Contexto, r: Entrada, u: Usuario, aceitar: boolean): Promise<Registro> {
  exigir(idPositivo(r.params.id), "ID de agendamento inválido.");
  const agId = id(r.params.id);
  return ctx.db.transacao(async () => {
    const ag = primeiro(
      await ctx.db.query("agendamentos.editarAgendamentoAgendamentoExistente", agId, u.id),
      "Agendamento não encontrado ou não pertence a você.",
    );
    const [ultima] = await ctx.db.query("agendamentos.ultimaAcaoReagendamento", String(agId));
    const dados =
      ultima && typeof ultima.dados_novos === "object" && ultima.dados_novos !== null
        ? (ultima.dados_novos as Registro)
        : {};
    const aberta = ultima?.acao === "SUGERIR_REAGENDAMENTO" && STATUS_ABERTOS.includes(texto(ag.status));
    if (!aberta) throw new ApiError(409, "Não há sugestão de nova data pendente para este agendamento.");
    const sugerida = data(dados.data_hora_sugerida);
    let resultado: Registro;
    if (aceitar) {
      if (!sugerida || sugerida.getTime() <= Date.now())
        throw new ApiError(409, "A data sugerida já passou. Peça uma nova data ao ponto de coleta.");
      await exigirHorarioLivre(ctx, id(ag.ponto_id), sugerida, agId);
      resultado = primeiro(
        await ctx.db.query("agendamentos.aceitarSugestaoResultado", sugerida, agId, u.id),
        "Agendamento não encontrado.",
      );
    } else {
      resultado = { id: agId, status: ag.status, data_hora: ag.data_hora };
    }
    await registrarAuditoria(ctx.db, u, {
      acao: aceitar ? "ACEITAR_SUGESTAO" : "RECUSAR_SUGESTAO",
      entidade: "AGENDAMENTO",
      registroId: agId,
      descricao: `Nova data da doação #${agId}${aceitar ? " aceita." : " recusada."}`,
      antes: { data_hora: ag.data_hora },
      depois: { data_hora: aceitar && sugerida ? isoInstante(sugerida) : ag.data_hora },
    });
    return {
      mensagem: aceitar ? "Nova data confirmada." : "Sugestão recusada; a data original foi mantida.",
      agendamento: resultado,
    };
  });
}
