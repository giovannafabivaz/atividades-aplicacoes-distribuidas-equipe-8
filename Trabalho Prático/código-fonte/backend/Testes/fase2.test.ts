/** AG15, D4, D8, S4, P6 e P7 (porte de Fase2Test.java). */
import request from "supertest";
import { documentoValido } from "../src/services/documentos";
import { ADMIN, bearer, CIDADAO, criarAmbiente, diasAFrente, GESTOR } from "./apoio/app";
import type { BancoSimulado } from "./apoio/bancoSimulado";

function agendamento(dataHora: string) {
  return { ponto_id: 3, categoria_id: 2, data_hora: dataHora, tipo: "ENTREGA" };
}

function pontoValido(db: BancoSimulado): void {
  db.quando("agendamentos.criarAgendamentoPonto", 3).retorna([{ id: 3 }]);
  db.quando("agendamentos.criarAgendamentoCategoria", 3, 2).retorna([{ x: 1 }]);
}

describe("agendamentos (cidadão)", () => {
  test("AG15: recusa horário já reservado no ponto (409)", async () => {
    const { app, db } = criarAmbiente();
    pontoValido(db);
    const quando = diasAFrente(2);
    db.quando("agendamentos.conflitoHorario", 3, new Date(quando), 0).retorna([{ id: 9 }]);
    const r = await request(app).post("/api/agendamentos").set("Authorization", bearer(CIDADAO)).send(agendamento(quando));
    expect(r.status).toBe(409);
    expect(r.body.erro).toContain("reservado");
    expect(db.chamadasDe("agendamentos.criarAgendamentoResultado")).toHaveLength(0);
  });

  test("AG15: horário livre cria dentro de transação (201)", async () => {
    const { app, db } = criarAmbiente();
    pontoValido(db);
    db.quandoQualquer("agendamentos.criarAgendamentoResultado").retorna([{ id: 50, status: "PENDENTE" }]);
    const r = await request(app).post("/api/agendamentos").set("Authorization", bearer(CIDADAO)).send(agendamento(diasAFrente(2)));
    expect(r.status).toBe(201);
    expect(r.body.agendamento.id).toBe(50);
    expect(db.transacoes).toBe(1);
  });

  test("D4: rejeita data passada (400)", async () => {
    const { app, db } = criarAmbiente();
    pontoValido(db);
    const r = await request(app).post("/api/agendamentos").set("Authorization", bearer(CIDADAO)).send(agendamento("2020-01-01T10:00:00Z"));
    expect(r.status).toBe(400);
  });

  test("D8: cancelar e apagar só do próprio cidadão", async () => {
    const { app, db } = criarAmbiente();
    expect((await request(app).patch("/api/agendamentos/77/status").set("Authorization", bearer(CIDADAO)).send({ status: "CANCELADO" })).status).toBe(404);
    expect((await request(app).delete("/api/agendamentos/77").set("Authorization", bearer(CIDADAO))).status).toBe(404);
    expect(db.chamou("agendamentos.cancelarAgendamentoResultado", 77, CIDADAO)).toBe(true);
    expect(db.chamou("agendamentos.excluirAgendamentoResultado", 77, CIDADAO)).toBe(true);
    expect((await request(app).delete("/api/agendamentos/77").set("Authorization", bearer(GESTOR))).status).toBe(403);
  });
});

describe("cadastro com CPF/CNPJ", () => {
  test("S4: valida dígitos verificadores", () => {
    expect(documentoValido("529.982.247-25")).toBe(true);
    expect(documentoValido("52998224725")).toBe(true);
    expect(documentoValido("529.982.247-24")).toBe(false);
    expect(documentoValido("111.111.111-11")).toBe(false);
    expect(documentoValido("11.222.333/0001-81")).toBe(true);
    expect(documentoValido("11.222.333/0001-80")).toBe(false);
    expect(documentoValido("123")).toBe(false);
    expect(documentoValido("abc.def.ghi-jk")).toBe(false);
  });

  test("S4: cadastro com CPF inválido devolve 400 sem gravar", async () => {
    const { app, db } = criarAmbiente();
    const r = await request(app)
      .post("/api/usuarios")
      .send({ nome: "Ana", email: "ana@teste.com", senha: "Senha@123", documento: "123.456.789-00" });
    expect(r.status).toBe(400);
    expect(r.body.erro).toBe("CPF/CNPJ inválido.");
    expect(db.chamadasDe("usuarios.criar")).toHaveLength(0);
  });

  test("cadastro válido devolve 201 e e-mail repetido 409", async () => {
    const { app, db } = criarAmbiente();
    db.quandoQualquer("usuarios.criar").retorna([{ id: 1, nome: "Ana", email: "ana@teste.com", tipo_perfil: "CIDADAO", status_homologacao: "HOMOLOGADO" }]);
    const ok = await request(app).post("/api/usuarios").send({ nome: "Ana", email: "ANA@teste.com", senha: "Senha@123", documento: "529.982.247-25" });
    expect(ok.status).toBe(201);
    expect(ok.body.usuario.email).toBe("ana@teste.com");
    const [args] = db.chamadasDe("usuarios.criar");
    expect(args?.[1]).toBe("ana@teste.com");
    expect(String(args?.[2])).toMatch(/^\$2[aby]\$12\$/);
    db.quando("usuarios.emailExiste", "ana@teste.com").retorna([{ id: 1 }]);
    const repetido = await request(app).post("/api/usuarios").send({ nome: "Ana", email: "ana@teste.com", senha: "Senha@123" });
    expect(repetido.status).toBe(409);
  });
});

describe("paginação administrativa", () => {
  test("P7: usuários paginados com filtros no servidor", async () => {
    const { app, db } = criarAmbiente();
    db.quando("admin.usuarios.total", "%ana%", "ana", "CIDADAO", null).retorna([{ total: 41 }]);
    db.quando("admin.usuarios.resumo").retorna([{ total: 100 }]);
    const r = await request(app)
      .get("/api/admin/usuarios?pagina=3&limite=20&busca=ana&perfil=cidadao&status=TODOS")
      .set("Authorization", bearer(ADMIN));
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(41);
    expect(r.body.total_paginas).toBe(3);
    expect(r.body.resumo.total).toBe(100);
    expect(db.chamou("admin.usuarios.pagina", "%ana%", "ana", "CIDADAO", null, 20, 40)).toBe(true);
  });

  test("P7: sem página mantém formato antigo e valida limite", async () => {
    const { app } = criarAmbiente();
    const lista = await request(app).get("/api/admin/usuarios").set("Authorization", bearer(ADMIN));
    expect(lista.status).toBe(200);
    expect(Array.isArray(lista.body)).toBe(true);
    const limite = await request(app).get("/api/admin/usuarios?pagina=1&limite=500").set("Authorization", bearer(ADMIN));
    expect(limite.status).toBe(400);
  });

  test("P6: doações paginadas para admin; gestor ignora paginação", async () => {
    const { app, db } = criarAmbiente();
    db.quando("agendamentos.admin.total", "PENDENTE", null, "").retorna([{ total: 5 }]);
    db.quando("agendamentos.admin.totais").retorna([{ total: 18 }]);
    const r = await request(app).get("/api/agendamentos?pagina=1&limite=2&status=PENDENTE").set("Authorization", bearer(ADMIN));
    expect(r.status).toBe(200);
    expect(r.body.total_paginas).toBe(3);
    expect(r.body.totais.total).toBe(18);
    expect(db.chamou("agendamentos.admin.pagina", "PENDENTE", null, "", 2, 0)).toBe(true);
    const gestor = await request(app).get("/api/agendamentos?pagina=1").set("Authorization", bearer(GESTOR));
    expect(gestor.status).toBe(200);
    expect(db.chamou("agendamentos.listar.GESTOR", GESTOR)).toBe(true);
  });
});
