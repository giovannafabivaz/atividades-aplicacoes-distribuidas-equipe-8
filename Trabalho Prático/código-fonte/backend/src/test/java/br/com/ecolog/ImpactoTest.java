package br.com.ecolog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import br.com.ecolog.service.ImpactoCalculoService;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** AG13/AG14/D9/G7/A4: fonte única dos indicadores de impacto. */
class ImpactoTest extends ApiTestBase {

  @Test
  void calculoUsaFatoresDoMaterialEEnergiaOpcional() {
    var oleo = Map.<String, Object>of("agua_l_por_kg", "1000", "co2_kg_por_kg", "2.6", "energia_kwh_por_kg", "0.5");
    var v = ImpactoCalculoService.calcularValores(12, oleo);
    assertThat(v.get("agua_preservada_l")).isEqualTo(12000.0);
    assertThat(v.get("co2_evitado_kg")).isEqualTo(31.2);
    assertThat(v.get("energia_economizada_kwh")).isEqualTo(6.0);
    var semEnergia = Map.<String, Object>of("agua_l_por_kg", "200", "co2_kg_por_kg", "3.6");
    var v2 = ImpactoCalculoService.calcularValores(2, semEnergia);
    assertThat(v2.get("agua_preservada_l")).isEqualTo(400.0);
    assertThat(v2.get("energia_economizada_kwh")).isNull();
  }

  @Test
  void meuImpactoUsaRegraUnicaDePontos() throws Exception {
    when(db.query("impacto.consultarMeuImpactoResultado", CIDADAO, 15))
        .thenReturn(List.of(linha("coletas", 1, "total_kg", "12.000", "pontos", 180)));
    mvc.perform(get("/api/impacto/meu").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.impacto.coletas").value(1))
        .andExpect(jsonPath("$.impacto.pontos").value(180));
  }

  @Test
  void conclusaoRegistraImpactoEReversaoEstorna() throws Exception {
    when(db.query(eq("agendamentos.atualizarStatusAgendamentoResultado.comPeso"), any(Object[].class)))
        .thenReturn(List.of(linha("id", 5L, "status", "CONCLUIDO", "ponto_id", 3L)));
    when(db.query("impactoCalculo.buscarAgendamento", 5L))
        .thenReturn(
            List.of(
                linha("id", 5L, "cidadao_id", CIDADAO, "peso_kg", "2", "status", "CONCLUIDO",
                    "agua_l_por_kg", "200", "co2_kg_por_kg", "3.6", "energia_kwh_por_kg", null)));
    mvc.perform(
            patch("/api/agendamentos/5/status")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"CONCLUIDO\",\"peso_kg\":2}"))
        .andExpect(status().isOk());
    verify(db).query("impactoCalculo.inserir", CIDADAO, 5L, 400.0, 7.2, null);

    // A4: desfazer a conclusão (admin) apaga o impacto; pontos e kg são calculados só sobre
    // agendamentos CONCLUIDO, então também deixam de contar.
    when(db.query(eq("agendamentos.atualizarStatusAgendamentoResultado.comPeso"), any(Object[].class)))
        .thenReturn(List.of(linha("id", 5L, "status", "APROVADO", "ponto_id", 3L)));
    mvc.perform(
            patch("/api/agendamentos/5/status")
                .header("Authorization", bearer(ADMIN))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"APROVADO\",\"reverter\":true}"))
        .andExpect(status().isOk());
    verify(db).query("impactoCalculo.remover", 5L);
  }

  @Test
  void materiaisComFatoresExigemLogin() throws Exception {
    mvc.perform(get("/api/materiais")).andExpect(status().isUnauthorized());
    when(db.query("materiais.listarComFatores"))
        .thenReturn(List.of(linha("id", 2L, "nome", "Óleo de Cozinha", "agua_l_por_kg", "1000")));
    mvc.perform(get("/api/materiais").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].agua_l_por_kg").value("1000"));
  }
}
