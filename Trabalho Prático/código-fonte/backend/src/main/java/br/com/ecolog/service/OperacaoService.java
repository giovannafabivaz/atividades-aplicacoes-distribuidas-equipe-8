// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.service;

// Importa RequestDto. DTO (Data Transfer Object) de entrada: transporta corpo JSON, parâmetros do
// caminho e filtros sem depender de HTTP no Service.
import br.com.ecolog.dto.RequestDto;
// Importa ApiException. Exceção esperada da aplicação: associa status HTTP a uma mensagem e a dados
// públicos de erro.
import br.com.ecolog.exception.ApiException;
// Importa Usuario. Model do contexto autenticado: representa os dados do usuário consultado, sem
// criar ou alterar tabelas.
import br.com.ecolog.model.Usuario;
// Importa DatabaseException. Esse tipo do EcoLog permite reutilizar a responsabilidade em outra
// camada.
import br.com.ecolog.repository.EcologRepository.DatabaseException;
// Importa dicionário com associações entre chave e valor.
import java.util.Map;
// Importa a anotação que registra um Service no Spring.
import org.springframework.stereotype.Service;

// Registra a classe de regras como componente gerenciado e injetável pelo Spring.
@Service
/**
 * Coordena o encaminhamento das operações aos Services e traduz conflitos conhecidos de
 * persistência para erros da API.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class OperacaoService {
  // Guarda Service de autenticação; final impede trocar a referência após a construção.
  private final AuthService auth;
  // Guarda Service de consultas; final impede trocar a referência após a construção.
  private final ConsultaService consulta;
  // Guarda Service de agendamentos; final impede trocar a referência após a construção.
  private final AgendamentoService agendamento;
  // Guarda Service de regras dos pontos; final impede trocar a referência após a construção.
  private final PontoService ponto;
  // Guarda Service administrativo; final impede trocar a referência após a construção.
  private final AdminService admin;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public OperacaoService(
      // Recebe Service de autenticação para uso neste método.
      AuthService auth,
      // Recebe Service de consultas para uso neste método.
      ConsultaService consulta,
      // Recebe Service de agendamentos para uso neste método.
      AgendamentoService agendamento,
      // Recebe Service de regras dos pontos para uso neste método.
      PontoService ponto,
      // Recebe Service administrativo para uso neste método.
      AdminService admin) {
    // Guarda no objeto Service de autenticação recebido pelo construtor.
    this.auth = auth;
    // Guarda no objeto Service de consultas recebido pelo construtor.
    this.consulta = consulta;
    // Guarda no objeto Service de agendamentos recebido pelo construtor.
    this.agendamento = agendamento;
    // Guarda no objeto Service de regras dos pontos recebido pelo construtor.
    this.ponto = ponto;
    // Guarda no objeto Service administrativo recebido pelo construtor.
    this.admin = admin;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Valida identificadores específicos, encaminha a operação e traduz SQLSTATE de conflitos
   * conhecidos.
   */
  // Valida identificadores específicos, encaminha a operação e traduz SQLSTATE de conflitos
  // conhecidos.
  public Object execute(String op, RequestDto r, Usuario user) {
    // Reserva a variável para receber mensagem de ID inválido específica da operação.
    String invalidId =
        // Escolhe o resultado correspondente ao nome interno da operação recebido do Controller.
        switch (op) {
          // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
          // correspondente.
          case "homologarUsuario", "homologarPonto" -> "Dados inválidos";
          // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
          // correspondente.
          case "reverterRejeicaoUsuario", "editarUsuarioAdmin", "excluirUsuarioAdmin" ->
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "ID do usuário inválido.";
          // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
          // correspondente.
          case "excluirPontoAdmin" -> "ID do ponto de coleta inválido.";
          // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
          // correspondente.
          case "editarTipoEntidade", "excluirTipoEntidade" -> "ID do tipo de entidade inválido.";
          // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
          // correspondente.
          case "editarMaterial", "excluirMaterial" -> "ID do material inválido.";
          // Define o comportamento para operações sem um caso específico neste switch.
          default -> null;
            // Fecha o bloco ou a lista de argumentos aberta acima.
        };
    // Aplica a validação de ID quando a operação tem mensagem própria para identificador inválido.
    if (invalidId != null) Values.require(Values.positiveId(r.params().get("id")), invalidId);
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
      return dispatch(op, r, user);
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (DatabaseException e) {
      // Declara e inicializa mensagem pública da operação.
      String message = null;
      // Reconhece SQLSTATE 23503: violação de chave estrangeira ou vínculo impeditivo de exclusão.
      if ("23503".equals(e.code))
        // Atualiza mensagem pública da operação com o resultado da expressão à direita.
        message =
            // Cria um mapa imutável com os pares de campos e valores indicados nesta expressão.
            Map.of(
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "excluirPontoAdmin",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Este ponto possui registros vinculados e não pode ser excluído.",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "excluirUsuarioAdmin",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Não é possível excluir este usuário porque ele possui registros vinculados.",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "excluirMaterial",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Este material possui vínculos e não pode ser excluído.",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "excluirTipoEntidade",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Este tipo de entidade possui vínculos e não pode ser excluído.")
                // Seleciona a mensagem pública específica do conflito para a operação corrente.
                .get(op);
      // Reconhece SQLSTATE 23505: violação de unicidade, como e-mail ou nome já cadastrado.
      if ("23505".equals(e.code))
        // Atualiza mensagem pública da operação com o resultado da expressão à direita.
        message =
            // Cria um mapa imutável com os pares de campos e valores indicados nesta expressão.
            Map.of(
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "editarUsuarioAdmin",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Este e-mail já está cadastrado por outro usuário.",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "criarMaterial",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Esse material já está cadastrado.",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "editarMaterial",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Já existe outro material com esse nome.",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "criarTipoEntidade",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Esse tipo de entidade já está cadastrado.",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "editarTipoEntidade",
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "Já existe outro tipo de entidade com esse nome.")
                // Seleciona a mensagem pública específica do conflito para a operação corrente.
                .get(op);
      // Quando há tradução pública para esse conflito, devolve HTTP 409 com a mensagem específica.
      if (message != null) throw new ApiException(409, message);
      // Propaga a mesma falha, preservando os dados já associados à exceção.
      throw e;
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Encaminha o nome interno da operação ao Service responsável; o cliente HTTP não escolhe esse
   * nome.
   */
  // Encaminha o nome interno da operação ao Service responsável; o cliente HTTP não escolhe esse
  // nome.
  private Object dispatch(String op, RequestDto r, Usuario user) {
    // Encaminha a operação de login às regras de autenticação.
    if (op.equals("login")) return auth.login(r);
    // Encaminha cadastro público às regras de usuário e proteção de senha.
    if (op.equals("cadastrarUsuario")) return auth.cadastrar(r);
    // Atualização do próprio cadastro: nome e telefone do usuário autenticado.
    if (op.equals("atualizarMeuUsuario")) return auth.atualizarPerfil(r, user);
    // Encaminha feedback com o usuário autenticado como autor.
    if (op.equals("criarFeedback")) return consulta.feedback(r, user);
    // Identifica operações de agendamento pelo nome interno e delega ao seu Service.
    if (op.endsWith("Agendamento")
        || op.endsWith("Reagendamento")
        || op.equals("listarMeusAgendamentos"))
      // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
      return agendamento.execute(op, r, user);
    // Inicia a lista de operações de ponto que serão delegadas ao PontoService.
    if (op.equals("cadastrarPonto")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.equals("cadastrarMeuPonto")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.equals("editarMeuPonto")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.equals("alterarStatusAtivoMeuPonto")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.equals("cadastrarPontoAdmin")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.equals("editarPontoAdmin")) return ponto.execute(op, r, user);
    // Inicia a seleção de operações administrativas de homologação, manutenção e catálogos.
    if (op.startsWith("homologar")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.startsWith("reverter")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.startsWith("excluir")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.startsWith("editar")
        // Aceita também esta alternativa; || só avalia o lado direito quando necessário.
        || op.startsWith("criar")) return admin.execute(op, r, user);
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return consulta.execute(op, r, user);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
