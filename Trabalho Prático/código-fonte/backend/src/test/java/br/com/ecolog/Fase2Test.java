package br.com.ecolog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import br.com.ecolog.service.Documentos;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** AG15, D4, D8, S4, P6 e P7. */
class Fase2Test extends ApiTestBase {

  private String agendamento(String dataHora) {
    return "{\"ponto_id\":3,\"categoria_id\":2,\"data_hora\":\"" + dataHora + "\",\"tipo\":\"ENTREGA\"}";
  }

  private void pontoValido() {
    when(db.query("agendamentos.criarAgendamentoPonto", 3L)).thenReturn(List.of(linha("id", 3L)));
    when(db.query("agendamentos.criarAgendamentoCategoria", 3L, 2L)).thenReturn(List.of(linha("x", 1)));
  }

  @Test
  void ag15RecusaHorarioJaReservadoNoPonto() throws Exception {
    pontoValido();
    Instant data = Instant.now().plus(2, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
    when(db.query("agendamentos.conflitoHorario", 3L, data, 0L)).thenReturn(List.of(linha("id", 9L)));
    mvc.perform(
            post("/api/agendamentos")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                .content(agendamento(data.toString())))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.erro").value(org.hamcrest.Matchers.containsString("reservado")));
    verify(db, never()).query(eq("agendamentos.criarAgendamentoResultado"), any(Object[].class));
  }

  @Test
  void ag15HorarioLivreCriaDentroDeTransacao() throws Exception {
    pontoValido();
    when(db.query(eq("agendamentos.criarAgendamentoResultado"), any(Object[].class)))
        .thenReturn(List.of(linha("id", 50L, "status", "PENDENTE")));
    mvc.perform(
            post("/api/agendamentos")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                .content(agendamento(Instant.now().plus(2, ChronoUnit.DAYS).toString())))
        .andExpect(status().is2xxSuccessful());
    verify(db).transaction(any());
  }

  @Test
  void d4RejeitaDataPassada() throws Exception {
    pontoValido();
    mvc.perform(
            post("/api/agendamentos")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                .content(agendamento("2020-01-01T10:00:00Z")))
        .andExpect(status().isBadRequest());
  }

  @Test
  void d8CancelarEApagarSoDoProprioCidadao() throws Exception {
    // As consultas filtram por cidadao_id do token; agendamento alheio não é encontrado (404).
    mvc.perform(patch("/api/agendamentos/77/cancelar").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isNotFound());
    mvc.perform(delete("/api/agendamentos/77").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isNotFound());
    verify(db).query("agendamentos.cancelarAgendamentoResultado", 77L, CIDADAO);
    verify(db).query("agendamentos.excluirAgendamentoResultado", 77L, CIDADAO);
    // Gestor e admin não usam essas rotas.
    mvc.perform(delete("/api/agendamentos/77").header("Authorization", bearer(GESTOR)))
        .andExpect(status().isForbidden());
  }

  @Test
  void s4ValidaDigitosVerificadores() {
    assertThat(Documentos.valido("529.982.247-25")).isTrue();
    assertThat(Documentos.valido("52998224725")).isTrue();
    assertThat(Documentos.valido("529.982.247-24")).isFalse();
    assertThat(Documentos.valido("111.111.111-11")).isFalse();
    assertThat(Documentos.valido("11.222.333/0001-81")).isTrue();
    assertThat(Documentos.valido("11.222.333/0001-80")).isFalse();
    assertThat(Documentos.valido("123")).isFalse();
    assertThat(Documentos.valido("abc.def.ghi-jk")).isFalse();
  }

  @Test
  void s4CadastroComCpfInvalidoDevolve400() throws Exception {
    mvc.perform(
            post("/api/usuarios")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"nome\":\"Ana\",\"email\":\"ana@teste.com\",\"senha\":\"Senha@123\","
                        + "\"documento\":\"123.456.789-00\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.erro").value("CPF/CNPJ inválido."));
    verify(db, never()).query(eq("usuarios.criar"), any(Object[].class));
  }

  @Test
  void p7UsuariosPaginadosComFiltrosNoServidor() throws Exception {
    when(db.query("admin.usuarios.total", "%ana%", "ana", "CIDADAO", null))
        .thenReturn(List.of(linha("total", 41)));
    when(db.query("admin.usuarios.resumo")).thenReturn(List.of(linha("total", 100)));
    mvc.perform(
            get("/api/admin/usuarios?pagina=3&limite=20&busca=ana&perfil=cidadao&status=TODOS")
                .header("Authorization", bearer(ADMIN)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.total").value(41))
        .andExpect(jsonPath("$.total_paginas").value(3))
        .andExpect(jsonPath("$.resumo.total").value(100));
    verify(db).query("admin.usuarios.pagina", "%ana%", "ana", "CIDADAO", null, 20L, 40L);
  }

  @Test
  void p7SemPaginaMantemFormatoAntigoEValidaLimite() throws Exception {
    mvc.perform(get("/api/admin/usuarios").header("Authorization", bearer(ADMIN)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isArray());
    mvc.perform(get("/api/admin/usuarios?pagina=1&limite=500").header("Authorization", bearer(ADMIN)))
        .andExpect(status().isBadRequest());
  }

  @Test
  void p6DoacoesPaginadasParaAdmin() throws Exception {
    when(db.query("agendamentos.admin.total", "PENDENTE", null, ""))
        .thenReturn(List.of(linha("total", 5)));
    when(db.query("agendamentos.admin.totais")).thenReturn(List.of(linha("total", 18)));
    mvc.perform(
            get("/api/agendamentos/meus?pagina=1&limite=2&status=PENDENTE")
                .header("Authorization", bearer(ADMIN)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.total_paginas").value(3))
        .andExpect(jsonPath("$.totais.total").value(18));
    verify(db).query("agendamentos.admin.pagina", "PENDENTE", null, "", 2L, 0L);
    // Para o gestor, "pagina" é ignorado e a consulta continua filtrada pelos seus pontos.
    mvc.perform(get("/api/agendamentos/meus?pagina=1").header("Authorization", bearer(GESTOR)))
        .andExpect(status().isOk());
    verify(db).query("agendamentos.listar.GESTOR", GESTOR);
  }
}
