const request = require("supertest");
const app = require("../src/app");

describe("API EcoLog", () => {

  test("GET / deve retornar API funcionando", async () => {
    const resposta = await request(app).get("/");

    expect(resposta.status).toBe(200);
    expect(resposta.body.mensagem).toBe(
      "API EcoLog funcionando!"
    );
  });

  test("GET /api/usuarios/me deve exigir autenticação", async () => {
    const resposta = await request(app).get("/api/usuarios/me");

    expect(resposta.status).toBe(401);
  });

  test("GET /api/admin/pendentes deve exigir autenticação", async () => {
    const resposta = await request(app).get("/api/admin/pendentes");

    expect(resposta.status).toBe(401);
  });

  test("GET /api/agendamentos/meus deve exigir autenticação", async () => {
    const resposta = await request(app).get("/api/agendamentos/meus");

    expect(resposta.status).toBe(401);
  });

  test("GET /api/feedback/meus deve exigir autenticação", async () => {
    const resposta = await request(app).get("/api/feedback/meus");

    expect(resposta.status).toBe(401);
  });

  test("GET /api/dashboard/geral deve exigir autenticação", async () => {
    const resposta = await request(app).get("/api/dashboard/geral");

    expect(resposta.status).toBe(401);
  });

});