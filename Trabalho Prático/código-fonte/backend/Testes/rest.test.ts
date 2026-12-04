/**
 * Contrato REST (Fase 3): recursos no plural, sem verbos no caminho, 204 em exclusões,
 * 201 em criações, 404/405 em JSON e o CRUD de conteúdo educativo.
 */
import request from "supertest";
import { ADMIN, bearer, CIDADAO, criarAmbiente, diasAFrente, GESTOR } from "./apoio/app";

const JUSTIFICATIVA = "Ponto fechado para manutenção nesta data.";

describe("rotas antigas com verbo no caminho foram removidas", () => {
  test.each([
    ["patch", "/api/agendamentos/5/cancelar"],
    ["patch", "/api/agendamentos/5/recusar"],
    ["post", "/api/agendamentos/5/sugerir-reagendamento"],
    ["patch", "/api/agendamentos/5/sugestao/aceitar"],
    ["patch", "/api/agendamentos/5/sugestao/recusar"],
    ["patch", "/api/admin/usuarios/5/reverter-rejeicao"],
    ["get", "/api/agendamentos/meus"],
    ["get", "/api/feedback/meus"],
    ["post", "/api/feedback"],
    ["get", "/api/impacto/meu"],
    ["get", "/api/impacto/historico"],
  ] as const)("%s %s não existe mais", async (metodo, caminho) => {
    const { app } = criarAmbiente();
    const r = await request(app)[metodo](caminho).set("Authorization", bearer(ADMIN));
    expect([404, 405]).toContain(r.status);
    expect(r.body.erro).toBeDefined();
  });

  test("POST /api/pontos duplicado foi removido (cadastro em /gestor/pontos)", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).post("/api/pontos").set("Authorization", bearer(GESTOR)).send({});
    expect(r.status).toBe(405);
    expect(r.body).toEqual({ erro: "Método não permitido" });
  });
});

describe("PATCH /agendamentos/:id/status", () => {
  test("cidadão cancela o próprio agendamento com status CANCELADO", async () => {
    const { app, db } = criarAmbiente();
    db.quando("agendamentos.cancelarAgendamentoResultado", 5, CIDADAO).retorna([{ id: 5, status: "CANCELADO" }]);
    const r = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(CIDADAO)).send({ status: "CANCELADO" });
    expect(r.status).toBe(200);
    expect(r.body.agendamento.status).toBe("CANCELADO");
  });

  test("gestor que envia CANCELADO sem justificativa recebe 400 (recusa exige motivo)", async () => {
    const { app, db } = criarAmbiente();
    const r = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(GESTOR)).send({ status: "CANCELADO" });
    expect(r.status).toBe(400);
    expect(db.chamadasDe("agendamentos.cancelarAgendamentoResultado")).toHaveLength(0);
  });

  test("ID inválido devolve 400", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).patch("/api/agendamentos/abc/status").set("Authorization", bearer(CIDADAO)).send({ status: "CANCELADO" });
    expect(r.status).toBe(400);
    expect(r.body).toEqual({ erro: "ID de agendamento inválido." });
  });
});

describe("propostas de nova data", () => {
  test("decisão inválida devolve 400", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).patch("/api/agendamentos/5/propostas/atual").set("Authorization", bearer(CIDADAO)).send({ decisao: "TALVEZ" });
    expect(r.status).toBe(400);
  });

  test("cidadão não cria proposta (403)", async () => {
    const { app } = criarAmbiente();
    const r = await request(app)
      .post("/api/agendamentos/5/propostas")
      .set("Authorization", bearer(CIDADAO))
      .send({ data_hora_sugerida: diasAFrente(3), motivo: JUSTIFICATIVA });
    expect(r.status).toBe(403);
  });
});

describe("DELETE responde 204 sem corpo", () => {
  test("cidadão exclui o próprio agendamento", async () => {
    const { app, db } = criarAmbiente();
    db.quando("agendamentos.excluirAgendamentoResultado", 5, CIDADAO).retorna([{ id: 5 }]);
    const r = await request(app).delete("/api/agendamentos/5").set("Authorization", bearer(CIDADAO));
    expect(r.status).toBe(204);
    expect(r.text).toBe("");
  });

  test("admin exclui ponto de coleta", async () => {
    const { app, db } = criarAmbiente();
    db.quando("admin.excluirPontoAdminResultado", 7).retorna([{ id: 7, nome: "Ponto", gestor_id: GESTOR }]);
    const r = await request(app).delete("/api/admin/pontos/7").set("Authorization", bearer(ADMIN));
    expect(r.status).toBe(204);
    expect(r.text).toBe("");
  });
});

describe("homologação de usuário", () => {
  test("status PENDENTE desfaz a rejeição (antigo /reverter-rejeicao)", async () => {
    const { app, db } = criarAmbiente();
    db.quando("admin.reverterRejeicaoUsuarioResultado", 55).retorna([{ id: 55, nome: "Gestora", tipo_perfil: "GESTOR", status_homologacao: "PENDENTE" }]);
    const r = await request(app).patch("/api/admin/usuarios/55/homologacao").set("Authorization", bearer(ADMIN)).send({ status: "PENDENTE" });
    expect(r.status).toBe(200);
    expect(r.body.usuario.status_homologacao).toBe("PENDENTE");
    expect(db.chamadasDe("auditoria.inserir")[0]?.[3]).toBe("REVERTER_REJEICAO_USUARIO");
  });

  test("usuário que não está rejeitado devolve 404", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).patch("/api/admin/usuarios/56/homologacao").set("Authorization", bearer(ADMIN)).send({ status: "PENDENTE" });
    expect(r.status).toBe(404);
  });
});

describe("recursos renomeados", () => {
  test("GET /usuarios/me/impacto e /historico para o cidadão", async () => {
    const { app } = criarAmbiente();
    expect((await request(app).get("/api/usuarios/me/impacto").set("Authorization", bearer(CIDADAO))).status).toBe(200);
    expect((await request(app).get("/api/usuarios/me/impacto/historico").set("Authorization", bearer(CIDADAO))).status).toBe(200);
    expect((await request(app).get("/api/usuarios/me/impacto").set("Authorization", bearer(GESTOR))).status).toBe(403);
  });

  test("POST /denuncias cria (201) e GET /denuncias lista as do cidadão", async () => {
    const { app, db } = criarAmbiente();
    db.quandoQualquer("feedback.criar").retorna([{ id: 1, ponto_id: 3, motivo: "Ponto sempre fechado no horário.", status: "ABERTA" }]);
    const criada = await request(app).post("/api/denuncias").set("Authorization", bearer(CIDADAO)).send({ ponto_id: 3, motivo: "Ponto sempre fechado no horário." });
    expect(criada.status).toBe(201);
    const lista = await request(app).get("/api/denuncias").set("Authorization", bearer(CIDADAO));
    expect(lista.status).toBe(200);
    expect(db.chamou("feedback.listarPorUsuario", CIDADAO)).toBe(true);
  });
});

describe("CRUD de conteúdo educativo", () => {
  const valido = { titulo: "Como separar o vidro", tipo: "ARTIGO", corpo_texto: "Lave e separe por cor antes de entregar.", categoria_id: 2 };
  const linha = { id: 9, titulo: valido.titulo, tipo: valido.tipo, corpo_texto: valido.corpo_texto, categoria_id: 2 };

  test("leitura é pública", async () => {
    const { app, db } = criarAmbiente();
    db.quando("conteudos.buscarPorId", 9).retorna([linha]);
    expect((await request(app).get("/api/conteudos")).status).toBe(200);
    const um = await request(app).get("/api/conteudos/9");
    expect(um.status).toBe(200);
    expect(um.body.titulo).toBe(valido.titulo);
    expect((await request(app).get("/api/conteudos/10")).status).toBe(404);
  });

  test("admin cria (201), atualiza (200) e exclui (204)", async () => {
    const { app, db } = criarAmbiente();
    db.quando("conteudos.categoriaExiste", 2).retorna([{ id: 2 }]);
    db.quando("conteudos.criar", valido.titulo, "ARTIGO", valido.corpo_texto, 2).retorna([linha]);
    const criado = await request(app).post("/api/conteudos").set("Authorization", bearer(ADMIN)).send(valido);
    expect(criado.status).toBe(201);
    expect(criado.body.conteudo.id).toBe(9);

    db.quando("conteudos.atualizar", "Vidro: guia", "ARTIGO", valido.corpo_texto, null, 9).retorna([{ ...linha, titulo: "Vidro: guia", categoria_id: null }]);
    const editado = await request(app).put("/api/conteudos/9").set("Authorization", bearer(ADMIN)).send({ ...valido, titulo: "Vidro: guia", categoria_id: null });
    expect(editado.status).toBe(200);
    expect(editado.body.conteudo.titulo).toBe("Vidro: guia");

    db.quando("conteudos.excluir", 9).retorna([{ id: 9 }]);
    const excluido = await request(app).delete("/api/conteudos/9").set("Authorization", bearer(ADMIN));
    expect(excluido.status).toBe(204);
  });

  test("validação (400), categoria inexistente (400) e conteúdo inexistente (404)", async () => {
    const { app, db } = criarAmbiente();
    const curto = await request(app).post("/api/conteudos").set("Authorization", bearer(ADMIN)).send({ ...valido, titulo: "x" });
    expect(curto.status).toBe(400);
    const semCategoria = await request(app).post("/api/conteudos").set("Authorization", bearer(ADMIN)).send({ ...valido, categoria_id: 999 });
    expect(semCategoria.status).toBe(400);
    expect(semCategoria.body).toEqual({ erro: "Categoria de material não encontrada." });
    expect(db.chamadasDe("conteudos.criar")).toHaveLength(0);
    const inexistente = await request(app).delete("/api/conteudos/77").set("Authorization", bearer(ADMIN));
    expect(inexistente.status).toBe(404);
  });

  test("somente o administrador altera (401 sem token, 403 para outros perfis)", async () => {
    const { app } = criarAmbiente();
    expect((await request(app).post("/api/conteudos").send(valido)).status).toBe(401);
    expect((await request(app).post("/api/conteudos").set("Authorization", bearer(GESTOR)).send(valido)).status).toBe(403);
    expect((await request(app).delete("/api/conteudos/9").set("Authorization", bearer(CIDADAO))).status).toBe(403);
  });
});
