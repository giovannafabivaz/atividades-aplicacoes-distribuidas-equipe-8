/** Catálogos, homologação, pontos do gestor/admin, mapa e tradução de erros do banco. */
import request from "supertest";
import { DatabaseError } from "../src/http/tipos";
import { data, isoInstante } from "../src/services/valores";
import { ADMIN, bearer, CIDADAO, criarAmbiente, GESTOR } from "./apoio/app";

const PONTO = {
  nome: "Ecoponto Centro",
  tipo_entidade: "Ecoponto",
  endereco: "Rua A, 10",
  latitude: -19.98,
  longitude: -43.85,
  capacidade_recebimento: 100,
  materiais: ["Óleo de Cozinha", "Pilhas", "Pilhas"],
};

describe("catálogos do administrador", () => {
  test("cria material (201) e audita", async () => {
    const { app, db } = criarAmbiente();
    db.quando("adminCategorias.criarMaterialResultado", "Vidro", null).retorna([{ id: 7, nome: "Vidro", descricao: null }]);
    const r = await request(app).post("/api/admin/materiais").set("Authorization", bearer(ADMIN)).send({ nome: " Vidro " });
    expect(r.status).toBe(201);
    expect(r.body).toEqual({ mensagem: "Material cadastrado com sucesso.", material: { id: 7, nome: "Vidro", descricao: null } });
    expect(db.chamadasDe("auditoria.inserir")[0]?.[3]).toBe("CRIAR_MATERIAL");
  });

  test("material duplicado devolve 409", async () => {
    const { app, db } = criarAmbiente();
    db.quando("adminCategorias.criarMaterialExistente", "Vidro").retorna([{ id: 7 }]);
    const r = await request(app).post("/api/admin/materiais").set("Authorization", bearer(ADMIN)).send({ nome: "Vidro" });
    expect(r.status).toBe(409);
  });

  test("violação de unicidade no banco (23505) vira 409 com mensagem da rota", async () => {
    const { app, db } = criarAmbiente();
    db.quando("adminCategorias.editarTipoEntidadeAtual", 4).retorna([{ id: 4, nome: "Igreja" }]);
    db.quandoQualquer("adminCategorias.editarTipoEntidadeResultado").retorna(() => {
      throw new DatabaseError({ code: "23505" });
    });
    const r = await request(app).patch("/api/admin/tipos-entidade/4").set("Authorization", bearer(ADMIN)).send({ nome: "Asilo" });
    expect(r.status).toBe(409);
    expect(r.body).toEqual({ erro: "Já existe outro tipo de entidade com esse nome." });
  });

  test("excluir tipo em uso devolve 409 com os pontos vinculados", async () => {
    const { app, db } = criarAmbiente();
    db.quando("adminCategorias.excluirTipoEntidadeExistente", 4).retorna([{ id: 4, nome: "Igreja" }]);
    db.quando("adminCategorias.excluirTipoEntidadeVinculados", "Igreja").retorna([{ id: 1, nome: "Paróquia" }]);
    const r = await request(app).delete("/api/admin/tipos-entidade/4").set("Authorization", bearer(ADMIN));
    expect(r.status).toBe(409);
    expect(r.body.pontos_vinculados).toEqual(["Paróquia"]);
    expect(r.body.quantidade_pontos).toBe(1);
  });

  test("ID inválido no caminho devolve 400 com mensagem específica", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).delete("/api/admin/materiais/abc").set("Authorization", bearer(ADMIN));
    expect(r.status).toBe(400);
    expect(r.body).toEqual({ erro: "ID do material inválido." });
  });

  test("erro inesperado devolve 500 com a mensagem da rota, sem detalhes internos", async () => {
    const { app, db } = criarAmbiente();
    db.quandoQualquer("adminCategorias.listarMateriaisResultado").retorna(() => {
      throw new Error("conexão recusada em 10.0.0.1");
    });
    const espiao = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const r = await request(app).get("/api/admin/materiais").set("Authorization", bearer(ADMIN));
    espiao.mockRestore();
    expect(r.status).toBe(500);
    expect(r.body).toEqual({ erro: "Erro ao buscar materiais." });
  });
});

describe("homologação e usuários", () => {
  test("admin não rejeita a si mesmo e não exclui a própria conta", async () => {
    const { app } = criarAmbiente();
    const rejeitar = await request(app).patch(`/api/admin/usuarios/${ADMIN}/homologacao`).set("Authorization", bearer(ADMIN)).send({ status: "REJEITADO" });
    expect(rejeitar.status).toBe(400);
    const excluir = await request(app).delete(`/api/admin/usuarios/${ADMIN}`).set("Authorization", bearer(ADMIN));
    expect(excluir.status).toBe(403);
  });

  test("homologa usuário pendente", async () => {
    const { app, db } = criarAmbiente();
    db.quando("admin.homologarUsuarioResultado", "HOMOLOGADO", 55).retorna([{ id: 55, nome: "Gestora", tipo_perfil: "GESTOR", status_homologacao: "HOMOLOGADO" }]);
    const r = await request(app).patch("/api/admin/usuarios/55/homologacao").set("Authorization", bearer(ADMIN)).send({ status: "HOMOLOGADO" });
    expect(r.status).toBe(200);
    expect(r.body.usuario.status_homologacao).toBe("HOMOLOGADO");
    expect(db.chamadasDe("auditoria.inserir")[0]?.[3]).toBe("HOMOLOGAR_USUARIO");
  });

  test("rotas de admin recusam cidadão (403)", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).get("/api/admin/pendentes").set("Authorization", bearer(CIDADAO));
    expect(r.status).toBe(403);
    expect(r.body).toEqual({ erro: "Acesso não permitido para este perfil" });
  });
});

describe("pontos de coleta", () => {
  test("gestor cadastra ponto com materiais sem duplicar (201)", async () => {
    const { app, db } = criarAmbiente();
    db.quando("gestor.cadastrarMeuPontoGestor", GESTOR).retorna([{ id: GESTOR }]);
    db.quando("gestor.cadastrarMeuPontoTipo", "Ecoponto").retorna([{ id: 1 }]);
    db.quando("gestor.cadastrarMeuPontoCategorias", ["Óleo de Cozinha", "Pilhas"]).retorna([
      { id: 2, nome: "Óleo de Cozinha" },
      { id: 3, nome: "Pilhas" },
    ]);
    db.quandoQualquer("gestor.cadastrarMeuPontoInsercao").retorna([{ id: 9, nome: "Ecoponto Centro", status_homologacao: "PENDENTE" }]);
    const r = await request(app).post("/api/gestor/pontos").set("Authorization", bearer(GESTOR)).send(PONTO);
    expect(r.status).toBe(201);
    expect(r.body.ponto.materiais).toEqual(["Óleo de Cozinha", "Pilhas"]);
    expect(db.chamou("gestor.cadastrarMeuPontoInsercao", GESTOR, "Ecoponto Centro", "Ecoponto", "Rua A, 10", -43.85, -19.98, 100)).toBe(true);
    expect(db.chamadasDe("gestor.cadastrarMeuPontoConsulta5")).toEqual([[9, 2], [9, 3]]);
  });

  test("material inexistente devolve 400", async () => {
    const { app, db } = criarAmbiente();
    db.quando("gestor.cadastrarMeuPontoGestor", GESTOR).retorna([{ id: GESTOR }]);
    db.quando("gestor.cadastrarMeuPontoTipo", "Ecoponto").retorna([{ id: 1 }]);
    db.quandoQualquer("gestor.cadastrarMeuPontoCategorias").retorna([{ id: 2, nome: "Óleo de Cozinha" }]);
    const r = await request(app).post("/api/gestor/pontos").set("Authorization", bearer(GESTOR)).send(PONTO);
    expect(r.status).toBe(400);
  });

  test("admin exige gestor homologado válido (400)", async () => {
    const { app } = criarAmbiente();
    const r = await request(app).post("/api/admin/pontos").set("Authorization", bearer(ADMIN)).send({ ...PONTO, gestor_id: 999 });
    expect(r.status).toBe(400);
    expect(r.body.erro).toBe("Selecione um gestor homologado válido.");
  });

  test("mapa público devolve links do Google Maps; sem coordenadas, 422", async () => {
    const { app, db } = criarAmbiente();
    db.quando("mapas.buscarPontoPublico", 3).retorna([{ id: 3, nome: "Ecoponto", endereco: "Rua A", latitude: -19.98, longitude: -43.85 }]);
    const r = await request(app).get("/api/pontos/3/mapa");
    expect(r.status).toBe(200);
    expect(r.body.links.mapa).toBe("https://www.google.com/maps/search/?api=1&query=-19.98%2C-43.85");
    db.quando("mapas.buscarPontoPublico", 4).retorna([{ id: 4, latitude: null, longitude: null }]);
    expect((await request(app).get("/api/pontos/4/mapa")).status).toBe(422);
  });
});

describe("conversão de datas", () => {
  test("aceita ISO com fuso, data simples e epoch; rejeita datas impossíveis", () => {
    expect(data("2030-01-01T10:00:00Z")?.toISOString()).toBe("2030-01-01T10:00:00.000Z");
    expect(data("2030-01-01T10:00:00-03:00")?.toISOString()).toBe("2030-01-01T13:00:00.000Z");
    expect(data("2030-01-01")?.toISOString()).toBe("2030-01-01T00:00:00.000Z");
    expect(data(0)?.toISOString()).toBe("1970-01-01T00:00:00.000Z");
    expect(data("2030-02-30T10:00:00Z")).toBeNull();
    expect(data("amanhã")).toBeNull();
    expect(data(null)).toBeNull();
    expect(isoInstante(new Date("2030-01-01T10:00:00.000Z"))).toBe("2030-01-01T10:00:00Z");
    expect(isoInstante(new Date("2030-01-01T10:00:00.120Z"))).toBe("2030-01-01T10:00:00.120Z");
  });
});
