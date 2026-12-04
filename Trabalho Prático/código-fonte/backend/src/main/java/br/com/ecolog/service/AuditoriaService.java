// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.service;

// Importa auxiliares de validação, conversão e montagem de respostas.
import static br.com.ecolog.service.Values.*;

// Importa Usuario. Model do contexto autenticado: representa os dados do usuário consultado, sem
// criar ou alterar tabelas.
import br.com.ecolog.model.Usuario;
// Importa EcologRepository. Repository (persistência): centraliza SQL parametrizado, conversão de
// resultados e transações JDBC.
import br.com.ecolog.repository.EcologRepository;
// Importa o conversor Jackson que lê e escreve JSON.
import com.fasterxml.jackson.databind.ObjectMapper;
// Importa a anotação que registra um Service no Spring.
import org.springframework.stereotype.Service;

// Registra a classe de regras como componente gerenciado e injetável pelo Spring.
@Service
/**
 * Registro de histórico: confirma o responsável e grava ação e estados anterior/novo na transação
 * da operação.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class AuditoriaService {
  // Guarda Repository que executa a persistência; final impede trocar a referência após a
  // construção.
  private final EcologRepository db;
  // Guarda conversor Jackson entre objetos e JSON; final impede trocar a referência após a
  // construção.
  private final ObjectMapper json;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public AuditoriaService(EcologRepository db, ObjectMapper json) {
    // Guarda no objeto Repository que executa a persistência recebido pelo construtor.
    this.db = db;
    // Guarda no objeto conversor Jackson entre objetos e JSON recebido pelo construtor.
    this.json = json;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Consulta o responsável real no banco e reutiliza sua identidade ao gravar o histórico na
   * transação.
   */
  // Consulta o responsável real no banco e reutiliza sua identidade ao gravar o histórico na
  // transação.
  public void registrar(
      // Recebe usuário usado nesta operação para uso neste método.
      Usuario user,
      // Recebe código da ação de auditoria para uso neste método.
      String acao,
      // Recebe nome lógico do tipo de registro auditado para uso neste método.
      String entidade,
      // Recebe identificador do registro alvo para uso neste método.
      Object id,
      // Recebe descrição legível da atividade para uso neste método.
      String descricao,
      // Recebe estado anterior para a auditoria para uso neste método.
      Object antes,
      // Recebe estado novo para a auditoria ou resposta para uso neste método.
      Object depois) {
    // Declara e inicializa linhas retornadas pela consulta obtido pela consulta parametrizada
    // indicada.
    var rows = db.query("auditoria.buscarResponsavel", user.id());
    // Avalia esta condição antes de executar o próximo comando ou bloco; ! nega o resultado lógico.
    if (rows.isEmpty())
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new IllegalStateException("Responsável administrativo não encontrado.");
    // Declara e inicializa dados do responsável consultado no banco.
    var responsavel = rows.getFirst();
    // Encaminha os dados da ação ao gravador que reutiliza o responsável já consultado.
    registrarComResponsavel(user, responsavel, acao, entidade, id, descricao, antes, depois);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Grava auditoria reutilizando o responsável já consultado, na mesma conexão transacional. */
  // Grava auditoria reutilizando o responsável já consultado, na mesma conexão transacional.
  public void registrarComResponsavel(
      // Recebe usuário usado nesta operação para uso neste método.
      Usuario user,
      // Recebe dados do responsável consultado no banco para uso neste método.
      java.util.Map<String, Object> responsavel,
      // Recebe código da ação de auditoria para uso neste método.
      String acao,
      // Recebe nome lógico do tipo de registro auditado para uso neste método.
      String entidade,
      // Recebe identificador do registro alvo para uso neste método.
      Object id,
      // Recebe descrição legível da atividade para uso neste método.
      String descricao,
      // Recebe estado anterior para a auditoria para uso neste método.
      Object antes,
      // Recebe estado novo para a auditoria ou resposta para uso neste método.
      Object depois) {
    // Impede gravar auditoria com um perfil diferente do perfil real consultado.
    if (!user.perfil().equals(responsavel.get("tipo_perfil")))
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new IllegalStateException("Perfil incompatível");
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
      // interpolados.
      db.query(
          // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
          // construção.
          "auditoria.inserir",
          // Fornece o ID do usuário autenticado para restringir autor ou proprietário da operação.
          user.id(),
          // Usa o nome confirmado no banco para identificar quem realizou a ação.
          responsavel.get("nome"),
          // Fornece o perfil atual do responsável para registrar a atividade.
          user.perfil(),
          // Fornece código da ação de auditoria.
          acao,
          // Fornece nome lógico do tipo de registro auditado.
          entidade,
          // Representa o ID como texto no campo genérico de identificação da auditoria.
          String.valueOf(id),
          // Fornece descrição legível da atividade.
          descricao,
          // Sem estado anterior grava null; caso exista, converte-o para texto JSON da auditoria.
          antes == null ? null : json.writeValueAsString(antes),
          // Sem estado novo grava null; caso exista, serializa-o como JSON para a auditoria.
          depois == null ? null : json.writeValueAsString(depois));
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new IllegalArgumentException("Histórico inválido", e);
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
