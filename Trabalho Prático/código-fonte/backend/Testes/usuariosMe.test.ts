/** D1/D2: PATCH /api/usuarios/me e cabeçalhos CORS em respostas de erro (porte de UsuariosMeTest.java). */
import request from "supertest";
import { bearer, CIDADAO, criarAmbiente } from "./apoio/app";

describe("/api/usuarios/me", () => {
  function ambienteComAtualizacao() {
    const amb = criarAmbiente();
    amb.db.quandoQualquer("usuarios.atualizarPerfil").retorna((args) => [
      { id: CIDADAO, nome: args[0], email: "u@teste.com", telefone: args[2], tipo_perfil: "CIDADAO" },
    ]);
    return amb;
  }

  test("atualiza nome e telefone do próprio usuário", async () => {
    const { app, db } = ambienteComAtualizacao();
    const r = await request(app)
      .patch("/api/usuarios/me")
      .set("Authorization", bearer(CIDADAO))
      .send({ nome: "  Maria   da Silva ", telefone: "(31) 99876-5432" });
    expect(r.status).toBe(200);
    expect(r.body.mensagem).toBe("Perfil atualizado com sucesso");
    expect(r.body.usuario.nome).toBe("Maria da Silva");
    expect(r.body.usuario.telefone).toBe("31998765432");
    expect(db.chamou("usuarios.atualizarPerfil", "Maria da Silva", true, "31998765432", CIDADAO)).toBe(true);
  });

  test("telefone vazio apaga e nome ausente é preservado", async () => {
    const { app, db } = ambienteComAtualizacao();
    const r = await request(app).patch("/api/usuarios/me").set("Authorization", bearer(CIDADAO)).send({ telefone: "" });
    expect(r.status).toBe(200);
    expect(db.chamou("usuarios.atualizarPerfil", null, true, null, CIDADAO)).toBe(true);
  });

  test.each(["", "A", "Jo4o", "<script>", "x".repeat(101)])("rejeita nome inválido %p", async (nome) => {
    const { app, db } = ambienteComAtualizacao();
    const r = await request(app).patch("/api/usuarios/me").set("Authorization", bearer(CIDADAO)).send({ nome });
    expect(r.status).toBe(400);
    expect(r.body.erro).toBeDefined();
    expect(db.chamadasDe("usuarios.atualizarPerfil")).toHaveLength(0);
  });

  test.each(["123", "abc99999999", "3199999999999", "01999998888"])("rejeita telefone inválido %p", async (telefone) => {
    const { app } = ambienteComAtualizacao();
    const r = await request(app).patch("/api/usuarios/me").set("Authorization", bearer(CIDADAO)).send({ telefone });
    expect(r.status).toBe(400);
  });

  test("rejeita corpo sem campos editáveis", async () => {
    const { app } = criarAmbiente();
    const r = await request(app)
      .patch("/api/usuarios/me")
      .set("Authorization", bearer(CIDADAO))
      .send({ email: "outro@teste.com" });
    expect(r.status).toBe(400);
  });

  test("exige autenticação e mantém CORS no 401", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).patch("/api/usuarios/me").set("Origin", "https://ecolog.vercel.app").send({ nome: "Maria" });
    expect(r.status).toBe(401);
    expect(r.headers["access-control-allow-origin"]).toBe("*");
  });

  test("respostas 404 e 405 também têm CORS e corpo JSON", async () => {
    const { app } = criarAmbiente();
    const r405 = await request(app).put("/api/usuarios/me").set("Origin", "https://ecolog.vercel.app");
    expect(r405.status).toBe(405);
    expect(r405.headers["access-control-allow-origin"]).toBe("*");
    expect(r405.body).toEqual({ erro: "Método não permitido" });
    const r404 = await request(app).get("/api/nao-existe").set("Origin", "https://ecolog.vercel.app");
    expect(r404.status).toBe(404);
    expect(r404.headers["access-control-allow-origin"]).toBe("*");
    expect(r404.body).toEqual({ erro: "Endpoint não encontrado" });
  });

  test("preflight do PATCH é permitido", async () => {
    const { app } = criarAmbiente();
    const r = await request(app)
      .options("/api/usuarios/me")
      .set("Origin", "https://ecolog.vercel.app")
      .set("Access-Control-Request-Method", "PATCH")
      .set("Access-Control-Request-Headers", "authorization,content-type");
    expect(r.status).toBe(200);
    expect(r.headers["access-control-allow-origin"]).toBe("*");
    expect(r.headers["access-control-allow-methods"]).toContain("PATCH");
  });

  test("consulta do próprio usuário devolve telefone", async () => {
    const { app, db } = criarAmbiente();
    db.quando("usuarios.buscarPerfil", CIDADAO).retorna([{ id: CIDADAO, nome: "Maria", telefone: "31998765432" }]);
    const r = await request(app).get("/api/usuarios/me").set("Authorization", bearer(CIDADAO));
    expect(r.status).toBe(200);
    expect(r.body.telefone).toBe("31998765432");
  });
});
