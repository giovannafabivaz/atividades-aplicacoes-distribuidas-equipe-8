package br.com.ecolog;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import br.com.ecolog.repository.EcologRepository;
import br.com.ecolog.security.JwtService;
import br.com.ecolog.service.*;
import java.util.*;
import java.util.function.Supplier;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Base dos testes de rota: carrega Controllers, interceptor, CORS e Services reais, simulando
 * somente o banco (EcologRepository) e a verificação do JWT. Não precisa de PostgreSQL.
 */
@WebMvcTest
@Import({
  OperacaoService.class,
  AuthService.class,
  ConsultaService.class,
  AgendamentoService.class,
  PontoService.class,
  AdminService.class,
  AuditoriaService.class,
  ImpactoCalculoService.class
})
public abstract class ApiTestBase {
  @Autowired protected MockMvc mvc;
  @MockitoBean protected EcologRepository db;
  @MockitoBean protected JwtService jwt;

  protected static final long CIDADAO = 10, GESTOR = 20, ADMIN = 30, GESTOR_PENDENTE = 40;

  @BeforeEach
  void configurarBase() {
    // Transações executam o callback diretamente.
    when(db.transaction(any()))
        .thenAnswer(inv -> ((Supplier<?>) inv.getArgument(0)).get());
    // Consultas não configuradas devolvem lista vazia.
    when(db.query(anyString(), any(Object[].class))).thenReturn(List.of());
    usuario(CIDADAO, "Cidadã Teste", "CIDADAO", "HOMOLOGADO");
    usuario(GESTOR, "Gestor Teste", "GESTOR", "HOMOLOGADO");
    usuario(ADMIN, "Admin Teste", "ADMINISTRADOR", "HOMOLOGADO");
    usuario(GESTOR_PENDENTE, "Gestor Pendente", "GESTOR", "PENDENTE");
  }

  /** Registra um usuário autenticável pelo token "tok-{id}". */
  protected void usuario(long id, String nome, String perfil, String homologacao) {
    when(jwt.verify("tok-" + id)).thenReturn(id);
    var row = linha("id", id, "nome", nome, "email", "u" + id + "@teste.com", "tipo_perfil", perfil,
        "status_homologacao", homologacao);
    when(db.query(eq("usuarios.buscarPorId"), eq(id))).thenReturn(List.of(row));
    when(db.query(eq("auditoria.buscarResponsavel"), eq(id))).thenReturn(List.of(row));
    when(db.query(eq("agendamentos.atualizarStatusAgendamentoUsuarioResultado"), eq(id)))
        .thenReturn(List.of(row));
  }

  protected static String bearer(long id) {
    return "Bearer tok-" + id;
  }

  protected static Map<String, Object> linha(Object... pares) {
    var m = new LinkedHashMap<String, Object>();
    for (int i = 0; i < pares.length; i += 2) m.put((String) pares[i], pares[i + 1]);
    return m;
  }
}
