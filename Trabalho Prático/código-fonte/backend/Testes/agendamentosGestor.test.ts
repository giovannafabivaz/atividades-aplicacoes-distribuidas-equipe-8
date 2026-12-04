/** AG9, AG10/G2 e G3: recusa, sugestão de nova data e isolamento por gestor (porte de AgendamentosGestorTest.java). */
import request from "supertest";
import { bearer, CIDADAO, criarAmbiente, diasAFrente, GESTOR, GESTOR_PENDENTE } from "./apoio/app";
import type { BancoSimulado } from "./apoio/bancoSimulado";

const JUSTIFICATIVA = "Ponto lotado nesta semana, sem espaço.";

/** O agendamento 5 pertence a um ponto do GESTOR; qualquer outro ID é de outro gestor. */
function agendamentoDoGestor(db: BancoSimulado, status: string): void {
  db.quando("agendamentos.buscarDoGestor", 5, "GESTOR", GESTOR).retorna([
    { id: 5, status, ponto_id: 3, data_hora: "2030-01-01T10:00:00.000Z" },
  ]);
}

function agendamentoDoCidadao(db: BancoSimulado): void {
  db.quando("agendamentos.editarAgendamentoAgendamentoExistente", 5, CIDADAO).retorna([
    { id: 5, ponto_id: 3, status: "PENDENTE", data_hora: "2030-01-01T10:00:00.000Z" },
  ]);
}

function auditou(db: BancoSimulado, acao: string, contem: string): boolean {
  return db
    .chamadasDe("auditoria.inserir")
    .some((a) => a[0] === GESTOR && a[2] === "GESTOR" && a[3] === acao && a[4] === "AGENDAMENTO" && a[5] === "5" && String(a[8]).includes(contem));
}

describe("recusa e sugestão de nova data", () => {
  test("gestor dono recusa com justificativa e grava auditoria", async () => {
    const { app, db } = criarAmbiente();
    agendamentoDoGestor(db, "PENDENTE");
    db.quando("agendamentos.recusarResultado", 5).retorna([{ id: 5, status: "CANCELADO" }]);
    const r = await request(app)
      .patch("/api/agendamentos/5/status")
      .set("Authorization", bearer(GESTOR))
      .send({ status: "CANCELADO", justificativa: JUSTIFICATIVA });
    expect(r.status).toBe(200);
    expect(r.body.agendamento.status).toBe("CANCELADO");
    expect(r.body.agendamento.motivo_recusa).toBe(JUSTIFICATIVA);
    expect(auditou(db, "RECUSAR_DOACAO", JUSTIFICATIVA)).toBe(true);
  });

  test("recusa em ponto de outro gestor devolve 404 sem gravar", async () => {
    const { app, db } = criarAmbiente();
    const r = await request(app)
      .patch("/api/agendamentos/99/status")
      .set("Authorization", bearer(GESTOR))
      .send({ status: "CANCELADO", justificativa: JUSTIFICATIVA });
    expect(r.status).toBe(404);
    expect(r.body.erro).toBeDefined();
    expect(db.chamadasDe("agendamentos.recusarResultado")).toHaveLength(0);
  });

  test("recusa exige justificativa (400) e status compatível (409)", async () => {
    const { app, db } = criarAmbiente();
    agendamentoDoGestor(db, "PENDENTE");
    const curta = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(GESTOR)).send({ status: "CANCELADO", justificativa: "curta" });
    expect(curta.status).toBe(400);
    agendamentoDoGestor(db, "CONCLUIDO");
    const concluido = await request(app)
      .patch("/api/agendamentos/5/status")
      .set("Authorization", bearer(GESTOR))
      .send({ status: "CANCELADO", justificativa: JUSTIFICATIVA });
    expect(concluido.status).toBe(409);
    expect(db.chamadasDe("agendamentos.recusarResultado")).toHaveLength(0);
  });

  test("cidadão não aprova e gestor não homologado não recusa (403)", async () => {
    const { app } = criarAmbiente();
    const cidadao = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(CIDADAO)).send({ status: "APROVADO" });
    expect(cidadao.status).toBe(403);
    const pendente = await request(app)
      .patch("/api/agendamentos/5/status")
      .set("Authorization", bearer(GESTOR_PENDENTE))
      .send({ status: "CANCELADO", justificativa: JUSTIFICATIVA });
    expect(pendente.status).toBe(403);
    expect(pendente.body.erro).toBe("Usuário ainda não homologado");
  });

  test("gestor sugere nova data futura", async () => {
    const { app, db } = criarAmbiente();
    agendamentoDoGestor(db, "PENDENTE");
    const futura = diasAFrente(3);
    const r = await request(app)
      .post("/api/agendamentos/5/propostas")
      .set("Authorization", bearer(GESTOR))
      .send({ data_hora_sugerida: futura, motivo: JUSTIFICATIVA });
    expect(r.status).toBe(201);
    expect(r.body.agendamento.data_hora_sugerida).toBe(futura);
    expect(auditou(db, "SUGERIR_REAGENDAMENTO", futura)).toBe(true);
  });

  test("sugestão rejeita data passada (400) e ponto alheio (404)", async () => {
    const { app, db } = criarAmbiente();
    agendamentoDoGestor(db, "PENDENTE");
    const passada = await request(app)
      .post("/api/agendamentos/5/propostas")
      .set("Authorization", bearer(GESTOR))
      .send({ data_hora_sugerida: "2020-01-01T10:00:00Z", motivo: JUSTIFICATIVA });
    expect(passada.status).toBe(400);
    const alheio = await request(app)
      .post("/api/agendamentos/77/propostas")
      .set("Authorization", bearer(GESTOR))
      .send({ data_hora_sugerida: diasAFrente(3), motivo: JUSTIFICATIVA });
    expect(alheio.status).toBe(404);
  });

  test("cidadão aceita a data sugerida lida do servidor (ignora a do corpo)", async () => {
    const { app, db } = criarAmbiente();
    agendamentoDoCidadao(db);
    const sugerida = diasAFrente(5);
    db.quando("agendamentos.ultimaAcaoReagendamento", "5").retorna([
      { acao: "SUGERIR_REAGENDAMENTO", dados_novos: { data_hora_sugerida: sugerida, motivo: JUSTIFICATIVA } },
    ]);
    db.quandoQualquer("agendamentos.aceitarSugestaoResultado").retorna([{ id: 5, status: "PENDENTE", data_hora: sugerida }]);
    const r = await request(app)
      .patch("/api/agendamentos/5/propostas/atual")
      .set("Authorization", bearer(CIDADAO))
      .send({ decisao: "ACEITA", data_hora: "2099-01-01T00:00:00Z" });
    expect(r.status).toBe(200);
    expect(db.chamou("agendamentos.aceitarSugestaoResultado", new Date(sugerida), 5, CIDADAO)).toBe(true);
  });

  test("sem sugestão aberta devolve 409", async () => {
    const { app, db } = criarAmbiente();
    agendamentoDoCidadao(db);
    const semSugestao = await request(app).patch("/api/agendamentos/5/propostas/atual").set("Authorization", bearer(CIDADAO)).send({ decisao: "RECUSADA" });
    expect(semSugestao.status).toBe(409);
    db.quando("agendamentos.ultimaAcaoReagendamento", "5").retorna([{ acao: "RECUSAR_SUGESTAO", dados_novos: {} }]);
    const jaRespondida = await request(app).patch("/api/agendamentos/5/propostas/atual").set("Authorization", bearer(CIDADAO)).send({ decisao: "ACEITA" });
    expect(jaRespondida.status).toBe(409);
  });

  test("cidadão recusa a sugestão mantendo a data original", async () => {
    const { app, db } = criarAmbiente();
    agendamentoDoCidadao(db);
    db.quando("agendamentos.ultimaAcaoReagendamento", "5").retorna([
      { acao: "SUGERIR_REAGENDAMENTO", dados_novos: { data_hora_sugerida: "2031-01-01T10:00:00Z" } },
    ]);
    const r = await request(app).patch("/api/agendamentos/5/propostas/atual").set("Authorization", bearer(CIDADAO)).send({ decisao: "RECUSADA" });
    expect(r.status).toBe(200);
    expect(r.body.agendamento.data_hora).toBe("2030-01-01T10:00:00.000Z");
    expect(db.chamadasDe("agendamentos.aceitarSugestaoResultado")).toHaveLength(0);
  });

  test("sugestão de agendamento de outro cidadão devolve 404", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).patch("/api/agendamentos/8/propostas/atual").set("Authorization", bearer(CIDADAO)).send({ decisao: "ACEITA" });
    expect(r.status).toBe(404);
  });

  test("painel do gestor usa a consulta filtrada pelo gestor", async () => {
    const { app, db } = criarAmbiente();
    const r = await request(app).get("/api/agendamentos").set("Authorization", bearer(GESTOR));
    expect(r.status).toBe(200);
    expect(db.chamou("agendamentos.listar.GESTOR", GESTOR)).toBe(true);
    expect(db.chamadasDe("agendamentos.listar.ADMINISTRADOR")).toHaveLength(0);
  });
});
