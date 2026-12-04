// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.controller;

// Importa RequestDto. DTO (Data Transfer Object) de entrada: transporta corpo JSON, parâmetros do
// caminho e filtros sem depender de HTTP no Service.
import br.com.ecolog.dto.RequestDto;
// Importa ResponseDto. DTO de saída: entrega seu conteúdo diretamente ao Jackson, preservando o
// contrato JSON da API.
import br.com.ecolog.dto.ResponseDto;
// Importa Usuario. Model do contexto autenticado: representa os dados do usuário consultado, sem
// criar ou alterar tabelas.
import br.com.ecolog.model.Usuario;
// Importa Perfis. Anotação de autorização: informa ao interceptor quais perfis podem executar um
// método HTTP.
import br.com.ecolog.security.Perfis;
// Importa OperacaoService. Coordena o encaminhamento das operações aos Services e traduz conflitos
// conhecidos de persistência para erros da API.
import br.com.ecolog.service.OperacaoService;
// Importa o contexto HTTP com atributos preenchidos pela autenticação.
import jakarta.servlet.http.HttpServletRequest;
// Importa dicionário com associações entre chave e valor.
import java.util.Map;
// Importa o tipo que permite definir status, cabeçalhos e corpo HTTP.
import org.springframework.http.ResponseEntity;
// Importa anotações Spring MVC que declaram rotas, entradas e tratamento de erros.
import org.springframework.web.bind.annotation.*;

// Registra um Controller HTTP; os resultados são serializados como JSON pelo Spring/Jackson.
@RestController
/**
 * Controller de agendamentos: declara endpoints, recebe dados HTTP e delega regras aos Services.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class AgendamentosController {
  // Guarda Service que coordena as operações; final impede trocar a referência após a construção.
  private final OperacaoService service;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public AgendamentosController(OperacaoService service) {
    // Guarda no objeto Service que coordena as operações recebido pelo construtor.
    this.service = service;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/agendamentos", method = RequestMethod.POST)
  // Exige JWT válido e permite os perfis CIDADAO.
  @Perfis({"CIDADAO"})
  // Declara o método criarAgendamento; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> criarAgendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao criar agendamento");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(201)
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(
            // Envolve o resultado no DTO cuja anotação @JsonValue mantém o formato JSON existente.
            new ResponseDto(
                // Chama o encaminhamento de regras, passando operação, entrada e contexto
                // autenticado.
                service.execute(
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    "criarAgendamento", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/agendamentos/meus", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis CIDADAO, GESTOR, ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"CIDADAO", "GESTOR", "ADMINISTRADOR"})
  // Declara o método listarMeusAgendamentos; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarMeusAgendamentos(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao listar agendamentos");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(200)
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(
            // Envolve o resultado no DTO cuja anotação @JsonValue mantém o formato JSON existente.
            new ResponseDto(
                // Chama o encaminhamento de regras, passando operação, entrada e contexto
                // autenticado.
                service.execute(
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    "listarMeusAgendamentos", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/agendamentos/{id}", method = RequestMethod.PUT)
  // Exige JWT válido e permite os perfis CIDADAO.
  @Perfis({"CIDADAO"})
  // Declara o método editarAgendamento; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> editarAgendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao editar agendamento.");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(200)
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(
            // Envolve o resultado no DTO cuja anotação @JsonValue mantém o formato JSON existente.
            new ResponseDto(
                // Chama o encaminhamento de regras, passando operação, entrada e contexto
                // autenticado.
                service.execute(
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    "editarAgendamento", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/agendamentos/{id}/cancelar", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis CIDADAO.
  @Perfis({"CIDADAO"})
  // Declara o método cancelarAgendamento; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> cancelarAgendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao cancelar agendamento");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(200)
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(
            // Envolve o resultado no DTO cuja anotação @JsonValue mantém o formato JSON existente.
            new ResponseDto(
                // Chama o encaminhamento de regras, passando operação, entrada e contexto
                // autenticado.
                service.execute(
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    "cancelarAgendamento", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/agendamentos/{id}", method = RequestMethod.DELETE)
  // Exige JWT válido e permite os perfis CIDADAO.
  @Perfis({"CIDADAO"})
  // Declara o método excluirAgendamento; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> excluirAgendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao excluir agendamento.");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(200)
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(
            // Envolve o resultado no DTO cuja anotação @JsonValue mantém o formato JSON existente.
            new ResponseDto(
                // Chama o encaminhamento de regras, passando operação, entrada e contexto
                // autenticado.
                service.execute(
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    "excluirAgendamento", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/agendamentos/{id}/status", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis GESTOR, ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"GESTOR", "ADMINISTRADOR"})
  // Declara o método atualizarStatusAgendamento; expõe esta operação HTTP e devolve status e
  // conteúdo.
  public ResponseEntity<?> atualizarStatusAgendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao atualizar agendamento");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(200)
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(
            // Envolve o resultado no DTO cuja anotação @JsonValue mantém o formato JSON existente.
            new ResponseDto(
                // Chama o encaminhamento de regras, passando operação, entrada e contexto
                // autenticado.
                service.execute(
                    // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                    // cenário em construção.
                    "atualizarStatusAgendamento",
                    // Fornece input como valor desta chamada ou expressão.
                    input,
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.

  // Associa este método ao caminho e verbo HTTP indicados.
  @RequestMapping(path = "/api/agendamentos/{id}/recusar", method = RequestMethod.PATCH)
  // Exige JWT válido e restringe aos perfis indicados.
  @Perfis({"GESTOR", "ADMINISTRADOR"})
  /** Recusa pelo gestor do ponto, com justificativa obrigatória (AG10/G2). */
  public ResponseEntity<?> recusarAgendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao recusar agendamento");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Delega a regra ao Service, com o usuário autenticado pelo interceptor.
    return ResponseEntity.status(200)
        .body(
            new ResponseDto(
                service.execute("recusarAgendamento", input, (Usuario) request.getAttribute("usuario"))));
  }

  // Associa este método ao caminho e verbo HTTP indicados.
  @RequestMapping(path = "/api/agendamentos/{id}/sugerir-reagendamento", method = RequestMethod.POST)
  // Exige JWT válido e restringe aos perfis indicados.
  @Perfis({"GESTOR", "ADMINISTRADOR"})
  /** Sugestão de nova data pelo gestor do ponto; o cidadão aceita ou recusa (AG9). */
  public ResponseEntity<?> sugerirReagendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao sugerir nova data");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Delega a regra ao Service, com o usuário autenticado pelo interceptor.
    return ResponseEntity.status(200)
        .body(
            new ResponseDto(
                service.execute("sugerirReagendamento", input, (Usuario) request.getAttribute("usuario"))));
  }

  // Associa este método ao caminho e verbo HTTP indicados.
  @RequestMapping(path = "/api/agendamentos/{id}/sugestao/aceitar", method = RequestMethod.PATCH)
  // Exige JWT válido e restringe aos perfis indicados.
  @Perfis({"CIDADAO"})
  /** O cidadão aceita a data sugerida pelo gestor; a data vem do servidor, não do corpo (AG9). */
  public ResponseEntity<?> aceitarSugestaoReagendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao aceitar a nova data");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Delega a regra ao Service, com o usuário autenticado pelo interceptor.
    return ResponseEntity.status(200)
        .body(
            new ResponseDto(
                service.execute("aceitarSugestaoReagendamento", input, (Usuario) request.getAttribute("usuario"))));
  }

  // Associa este método ao caminho e verbo HTTP indicados.
  @RequestMapping(path = "/api/agendamentos/{id}/sugestao/recusar", method = RequestMethod.PATCH)
  // Exige JWT válido e restringe aos perfis indicados.
  @Perfis({"CIDADAO"})
  /** O cidadão recusa a data sugerida e mantém a data original (AG9). */
  public ResponseEntity<?> recusarSugestaoReagendamento(
      // Recebe o JSON como dicionário nome/valor; required=false permite validar corpo ausente no
      // Service.
      @RequestBody(required = false) Map<String, Object> body,
      // Recebe parâmetros do caminho, como {id}, ainda representados como texto.
      @PathVariable Map<String, String> params,
      // Recebe os filtros após ? na URL como pares de nome e texto.
      @RequestParam Map<String, String> query,
      // Recebe o contexto HTTP, incluindo o usuário preenchido pelo interceptor.
      HttpServletRequest request) {
    // Define a mensagem pública usada pelo tratamento global caso esta operação falhe
    // inesperadamente.
    request.setAttribute("mensagemErro", "Erro ao recusar a nova data");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Delega a regra ao Service, com o usuário autenticado pelo interceptor.
    return ResponseEntity.status(200)
        .body(
            new ResponseDto(
                service.execute("recusarSugestaoReagendamento", input, (Usuario) request.getAttribute("usuario"))));
  }
}
