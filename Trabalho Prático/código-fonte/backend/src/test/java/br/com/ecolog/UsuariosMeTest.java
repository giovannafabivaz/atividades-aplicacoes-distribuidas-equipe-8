package br.com.ecolog;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** D1/D2: PATCH /api/usuarios/me e cabeçalhos CORS em respostas de erro. */
class UsuariosMeTest extends ApiTestBase {

  private void stubAtualizacao() {
    when(db.query(eq("usuarios.atualizarPerfil"), any(Object[].class)))
        .thenAnswer(
            inv ->
                List.of(
                    linha("id", CIDADAO, "nome", inv.getArgument(1), "email", "u@teste.com",
                        "telefone", inv.getArgument(3), "tipo_perfil", "CIDADAO")));
  }

  @Test
  void atualizaNomeETelefoneDoProprioUsuario() throws Exception {
    stubAtualizacao();
    mvc.perform(
            patch("/api/usuarios/me")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"nome\":\"  Maria   da Silva \",\"telefone\":\"(31) 99876-5432\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.mensagem").value("Perfil atualizado com sucesso"))
        .andExpect(jsonPath("$.usuario.nome").value("Maria da Silva"))
        .andExpect(jsonPath("$.usuario.telefone").value("31998765432"));
    // O ID usado é o do token, não um ID enviado no corpo.
    verify(db).query("usuarios.atualizarPerfil", "Maria da Silva", true, "31998765432", CIDADAO);
  }

  @Test
  void telefoneVazioApagaENomeAusenteEPreservado() throws Exception {
    stubAtualizacao();
    mvc.perform(
            patch("/api/usuarios/me")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"telefone\":\"\"}"))
        .andExpect(status().isOk());
    verify(db).query("usuarios.atualizarPerfil", null, true, null, CIDADAO);
  }

  @Test
  void rejeitaNomeInvalido() throws Exception {
    for (String nome : new String[] {"", "A", "Jo4o", "<script>", "x".repeat(101)}) {
      mvc.perform(
              patch("/api/usuarios/me")
                  .header("Authorization", bearer(CIDADAO))
                  .contentType(MediaType.APPLICATION_JSON)
                  .content("{\"nome\":\"" + nome + "\"}"))
          .andExpect(status().isBadRequest())
          .andExpect(jsonPath("$.erro").exists());
    }
    verify(db, never()).query(eq("usuarios.atualizarPerfil"), any(Object[].class));
  }

  @Test
  void rejeitaTelefoneInvalido() throws Exception {
    for (String tel : new String[] {"123", "abc99999999", "3199999999999", "01999998888"}) {
      mvc.perform(
              patch("/api/usuarios/me")
                  .header("Authorization", bearer(CIDADAO))
                  .contentType(MediaType.APPLICATION_JSON)
                  .content("{\"telefone\":\"" + tel + "\"}"))
          .andExpect(status().isBadRequest());
    }
  }

  @Test
  void rejeitaCorpoSemCamposEditaveis() throws Exception {
    mvc.perform(
            patch("/api/usuarios/me")
                .header("Authorization", bearer(CIDADAO))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"outro@teste.com\"}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void exigeAutenticacaoComCors() throws Exception {
    mvc.perform(
            patch("/api/usuarios/me")
                .header("Origin", "https://ecolog.vercel.app")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"nome\":\"Maria\"}"))
        .andExpect(status().isUnauthorized())
        .andExpect(header().string("Access-Control-Allow-Origin", "*"));
  }

  @Test
  void respostas404E405TambemTemCors() throws Exception {
    mvc.perform(put("/api/usuarios/me").header("Origin", "https://ecolog.vercel.app"))
        .andExpect(status().isMethodNotAllowed())
        .andExpect(header().string("Access-Control-Allow-Origin", "*"));
    mvc.perform(get("/api/nao-existe").header("Origin", "https://ecolog.vercel.app"))
        .andExpect(status().isNotFound())
        .andExpect(header().string("Access-Control-Allow-Origin", "*"));
  }

  @Test
  void preflightDoPatchEPermitido() throws Exception {
    mvc.perform(
            options("/api/usuarios/me")
                .header("Origin", "https://ecolog.vercel.app")
                .header("Access-Control-Request-Method", "PATCH")
                .header("Access-Control-Request-Headers", "authorization,content-type"))
        .andExpect(status().isOk())
        .andExpect(header().string("Access-Control-Allow-Origin", "*"));
  }

  @Test
  void consultaMeuUsuarioDevolveTelefone() throws Exception {
    when(db.query("usuarios.buscarPerfil", CIDADAO))
        .thenReturn(List.of(linha("id", CIDADAO, "nome", "Maria", "telefone", "31998765432")));
    mvc.perform(get("/api/usuarios/me").header("Authorization", bearer(CIDADAO)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.telefone").value("31998765432"));
  }
}
