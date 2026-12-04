/** AG13/AG14/D9/G7/A4: fonte única dos indicadores de impacto (porte de ImpactoTest.java). */
import request from "supertest";
import { calcularValores } from "../src/services/impacto";
import { ADMIN, bearer, CIDADAO, criarAmbiente, GESTOR } from "./apoio/app";

describe("impacto ecológico", () => {
  test("cálculo usa fatores do material e energia opcional", () => {
    const v = calcularValores(12, { agua_l_por_kg: "1000", co2_kg_por_kg: "2.6", energia_kwh_por_kg: "0.5" });
    expect(v).toEqual({ agua_preservada_l: 12000, co2_evitado_kg: 31.2, energia_economizada_kwh: 6 });
    const semEnergia = calcularValores(2, { agua_l_por_kg: "200", co2_kg_por_kg: "3.6" });
    expect(semEnergia?.agua_preservada_l).toBe(400);
    expect(semEnergia?.energia_economizada_kwh).toBeNull();
    expect(calcularValores(2, { agua_l_por_kg: null, co2_kg_por_kg: "3.6" })).toBeNull();
    expect(calcularValores(0, { agua_l_por_kg: "1", co2_kg_por_kg: "1" })).toBeNull();
  });

  test("meu impacto usa a regra única de pontos (15/kg)", async () => {
    const { app, db } = criarAmbiente();
    db.quando("impacto.consultarMeuImpactoResultado", CIDADAO, 15).retorna([{ coletas: 1, total_kg: "12.000", pontos: 180 }]);
    const r = await request(app).get("/api/usuarios/me/impacto").set("Authorization", bearer(CIDADAO));
    expect(r.status).toBe(200);
    expect(r.body.impacto.coletas).toBe(1);
    expect(r.body.impacto.pontos).toBe(180);
  });

  test("conclusão registra impacto e reversão estorna", async () => {
    const { app, db } = criarAmbiente();
    db.quandoQualquer("agendamentos.atualizarStatusAgendamentoResultado.comPeso").retorna([{ id: 5, status: "CONCLUIDO", ponto_id: 3 }]);
    db.quando("impactoCalculo.buscarAgendamento", 5).retorna([
      { id: 5, cidadao_id: CIDADAO, peso_kg: "2", status: "CONCLUIDO", agua_l_por_kg: "200", co2_kg_por_kg: "3.6", energia_kwh_por_kg: null },
    ]);
    const concluir = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(GESTOR)).send({ status: "CONCLUIDO", peso_kg: 2 });
    expect(concluir.status).toBe(200);
    expect(db.chamou("impactoCalculo.inserir", CIDADAO, 5, 400, 7.2, null)).toBe(true);

    db.quandoQualquer("agendamentos.atualizarStatusAgendamentoResultado.comPeso").retorna([{ id: 5, status: "APROVADO", ponto_id: 3 }]);
    const reverter = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(ADMIN)).send({ status: "APROVADO", reverter: true });
    expect(reverter.status).toBe(200);
    expect(db.chamou("impactoCalculo.remover", 5)).toBe(true);
  });

  test("concluir sem peso devolve 400; gestor não reverte (403)", async () => {
    const { app } = criarAmbiente();
    const semPeso = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(GESTOR)).send({ status: "CONCLUIDO" });
    expect(semPeso.status).toBe(400);
    const reverter = await request(app).patch("/api/agendamentos/5/status").set("Authorization", bearer(GESTOR)).send({ status: "APROVADO", reverter: true });
    expect(reverter.status).toBe(403);
  });

  test("materiais com fatores exigem login", async () => {
    const { app, db } = criarAmbiente();
    expect((await request(app).get("/api/materiais")).status).toBe(401);
    db.quando("materiais.listarComFatores").retorna([{ id: "2", nome: "Óleo de Cozinha", agua_l_por_kg: "1000" }]);
    const r = await request(app).get("/api/materiais").set("Authorization", bearer(CIDADAO));
    expect(r.status).toBe(200);
    expect(r.body[0].agua_l_por_kg).toBe("1000");
  });
});
