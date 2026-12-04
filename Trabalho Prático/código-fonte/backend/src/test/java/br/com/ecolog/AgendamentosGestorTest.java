package br.com.ecolog;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** AG9, AG10/G2 e G3: recusa, sugestão de nova data e isolamento por gestor. */
class AgendamentosGestorTest extends ApiTestBase {
  private static final String JUSTIFICATIVA = "Ponto lotado nesta semana, sem espaço.";

  /** O agendamento 5 pertence a um ponto do GESTOR; qualquer outro ID é de outro gestor. */
  private void agendamentoDoGestor(String status) {
    when(db.query("agendamentos.buscarDoGestor", 5L, "GESTOR", GESTOR))
        .thenReturn(
            List.of(linha("id", 5L, "status", status, "ponto_id", 3L, "data_hora", "2030-01-01T10:00:00.000Z")));
  }

  private String json(String corpo) {
    return corpo;
  }

  @Test
  void gestorDonoRecusaComJustificativaEGravaAuditoria() throws Exception {
    agendamentoDoGestor("PENDENTE");
    when(db.query("agendamentos.recusarResultado", 5L))
        .thenReturn(List.of(linha("id", 5L, "status", "CANCELADO")));
    mvc.perform(
            patch("/api/agendamentos/5/recusar")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"justificativa\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.agendamento.status").value("CANCELADO"))
        .andExpect(jsonPath("$.agendamento.motivo_recusa").value(JUSTIFICATIVA));
    verify(db)
        .query(
            eq("auditoria.inserir"),
            eq(GESTOR), any(), eq("GESTOR"), eq("RECUSAR_DOACAO"), eq("AGENDAMENTO"), eq("5"),
            any(), any(), contains(JUSTIFICATIVA));
  }

  @Test
  void recusaEmPontoDeOutroGestorDevolve404SemGravar() throws Exception {
    mvc.perform(
            patch("/api/agendamentos/99/recusar")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"justificativa\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.erro").exists());
    verify(db, never()).query(eq("agendamentos.recusarResultado"), any(Object[].class));
  }

  @Test
  void recusaExigeJustificativaEStatusCompativel() throws Exception {
    agendamentoDoGestor("PENDENTE");
    mvc.perform(
            patch("/api/agendamentos/5/recusar")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"justificativa\":\"curta\"}"))
        .andExpect(status().isBadRequest());
    agendamentoDoGestor("CONCLUIDO");
    mvc.perform(
            patch("/api/agendamentos/5/recusar")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"justificativa\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isConflict());
    verify(db, never()).query(eq("agendamentos.recusarResultado"), any(Object[].class));
  }

  @Test
  void cidadaoEGestorNaoHomologadoNaoRecusam() throws Exception {
    mvc.perform(
            patch("/api/agendamentos/5/recusar")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"justificativa\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isForbidden());
    mvc.perform(
            patch("/api/agendamentos/5/recusar")
                .header("Authorization", bearer(GESTOR_PENDENTE))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"justificativa\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.erro").value("Usuário ainda não homologado"));
  }

  @Test
  void gestorSugereNovaDataFutura() throws Exception {
    agendamentoDoGestor("PENDENTE");
    String futura = Instant.now().plus(3, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS).toString();
    mvc.perform(
            post("/api/agendamentos/5/sugerir-reagendamento")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"data_hora_sugerida\":\"" + futura + "\",\"motivo\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.agendamento.data_hora_sugerida").value(futura));
    verify(db)
        .query(
            eq("auditoria.inserir"),
            eq(GESTOR), any(), eq("GESTOR"), eq("SUGERIR_REAGENDAMENTO"), eq("AGENDAMENTO"),
            eq("5"), any(), any(), contains(futura));
  }

  @Test
  void sugestaoRejeitaDataPassadaEPontoAlheio() throws Exception {
    agendamentoDoGestor("PENDENTE");
    mvc.perform(
            post("/api/agendamentos/5/sugerir-reagendamento")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"data_hora_sugerida\":\"2020-01-01T10:00:00Z\",\"motivo\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isBadRequest());
    String futura = Instant.now().plus(3, ChronoUnit.DAYS).toString();
    mvc.perform(
            post("/api/agendamentos/77/sugerir-reagendamento")
                .header("Authorization", bearer(GESTOR))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"data_hora_sugerida\":\"" + futura + "\",\"motivo\":\"" + JUSTIFICATIVA + "\"}"))
        .andExpect(status().isNotFound());
  }

  private void agendamentoDoCidadao() {
    when(db.query("agendamentos.editarAgendamentoAgendamentoExistente", 5L, CIDADAO))
        .thenReturn(List.of(linha("id", 5L, "ponto_id", 3L, "status", "PENDENTE", "data_hora", "2030-01-01T10:00:00.000Z")));
  }

  @Test
  void cidadaoAceitaDataSugeridaLidaDoServidor() throws Exception {
    agendamentoDoCidadao();
    Instant sugerida = Instant.now().plus(5, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
    when(db.query("agendamentos.ultimaAcaoReagendamento", "5"))
        .thenReturn(
            List.of(
                linha("acao", "SUGERIR_REAGENDAMENTO", "dados_novos",
                    Map.of("data_hora_sugerida", sugerida.toString(), "motivo", JUSTIFICATIVA))));
    when(db.query(eq("agendamentos.aceitarSugestaoResultado"), any(Object[].class)))
        .thenReturn(List.of(linha("id", 5L, "status", "PENDENTE", "data_hora", sugerida.toString())));
    mvc.perform(
            patch("/api/agendamentos/5/sugestao/aceitar")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                // Data enviada pelo cliente é ignorada: vale a da sugestão registrada.
                .content("{\"data_hora\":\"2099-01-01T00:00:00Z\"}"))
        .andExpect(status().isOk());
    verify(db).query("agendamentos.aceitarSugestaoResultado", sugerida, 5L, CIDADAO);
  }

  @Test
  void semSugestaoAbertaDevolve409() throws Exception {
    agendamentoDoCidadao();
    mvc.perform(
            patch("/api/agendamentos/5/sugestao/recusar").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isConflict());
    when(db.query("agendamentos.ultimaAcaoReagendamento", "5"))
        .thenReturn(List.of(linha("acao", "RECUSAR_SUGESTAO", "dados_novos", Map.of())));
    mvc.perform(
            patch("/api/agendamentos/5/sugestao/aceitar").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isConflict());
  }

  @Test
  void cidadaoRecusaSugestaoMantendoData() throws Exception {
    agendamentoDoCidadao();
    when(db.query("agendamentos.ultimaAcaoReagendamento", "5"))
        .thenReturn(
            List.of(linha("acao", "SUGERIR_REAGENDAMENTO", "dados_novos",
                Map.of("data_hora_sugerida", "2031-01-01T10:00:00Z"))));
    mvc.perform(
            patch("/api/agendamentos/5/sugestao/recusar").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.agendamento.data_hora").value("2030-01-01T10:00:00.000Z"));
    verify(db, never()).query(eq("agendamentos.aceitarSugestaoResultado"), any(Object[].class));
  }

  @Test
  void sugestaoDeAgendamentoDeOutroCidadaoDevolve404() throws Exception {
    mvc.perform(
            patch("/api/agendamentos/8/sugestao/aceitar").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isNotFound());
  }

  @Test
  void painelDoGestorUsaConsultaFiltradaPeloGestor() throws Exception {
    // G3: o gestor recebe somente a consulta com WHERE p.gestor_id = $1, com o próprio ID.
    mvc.perform(get("/api/agendamentos/meus").header("Authorization", bearer(GESTOR)))
        .andExpect(status().isOk());
    verify(db).query("agendamentos.listar.GESTOR", GESTOR);
    verify(db, never()).query(eq("agendamentos.listar.ADMINISTRADOR"), any(Object[].class));
  }
}
