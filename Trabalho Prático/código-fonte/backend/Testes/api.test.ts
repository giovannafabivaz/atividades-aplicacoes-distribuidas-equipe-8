/** Testes básicos da API: saúde, autenticação obrigatória e formato de erro. */
import request from "supertest";
import { criarAmbiente } from "./apoio/app";

describe("API EcoLog", () => {
  const { app } = criarAmbiente();

  test("GET / deve retornar API funcionando", async () => {
    const resposta = await request(app).get("/");
    expect(resposta.status).toBe(200);
    expect(resposta.body.mensagem).toBe("API EcoLog funcionando!");
  });

  test.each([
    "/api/usuarios/me",
    "/api/admin/pendentes",
    "/api/agendamentos",
    "/api/denuncias",
    "/api/usuarios/me/impacto",
    "/api/dashboard/geral",
  ])("GET %s deve exigir autenticação", async (caminho) => {
    const resposta = await request(app).get(caminho);
    expect(resposta.status).toBe(401);
    expect(resposta.body).toEqual({ erro: "Token não informado" });
  });

  test("token inválido devolve 401 com mensagem padronizada", async () => {
    const resposta = await request(app).get("/api/usuarios/me").set("Authorization", "Bearer xyz");
    expect(resposta.status).toBe(401);
    expect(resposta.body).toEqual({ erro: "Token inválido ou expirado" });
  });

  test("JSON malformado devolve 400 em JSON", async () => {
    const resposta = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email":');
    expect(resposta.status).toBe(400);
    expect(resposta.body).toEqual({ erro: "JSON inválido" });
  });

  test("login sem campos devolve 400", async () => {
    const resposta = await request(app).post("/api/auth/login").send({});
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe("Email e senha são obrigatórios");
  });

  test("rota de teste de admin foi removida", async () => {
    const resposta = await request(app).get("/api/usuarios/admin/teste");
    expect(resposta.status).toBe(404);
  });
});
