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
 * Controller de administração e homologação: declara endpoints, recebe dados HTTP e delega regras
 * aos Services.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class AdminController {
  // Guarda Service que coordena as operações; final impede trocar a referência após a construção.
  private final OperacaoService service;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public AdminController(OperacaoService service) {
    // Guarda no objeto Service que coordena as operações recebido pelo construtor.
    this.service = service;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/historico", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método listarHistorico; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarHistorico(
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
    request.setAttribute("mensagemErro", "Não foi possível consultar o histórico de atividades.");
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
                    "listarHistorico", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/pendentes", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método listarPendentes; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarPendentes(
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
    request.setAttribute("mensagemErro", "Erro ao listar pendentes");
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
                    "listarPendentes", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/pontos", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método listarTodosPontos; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarTodosPontos(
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
    request.setAttribute("mensagemErro", "Erro ao consultar pontos administrativos");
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
                    "listarTodosPontos", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/gestores", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método listarGestoresHomologados; expõe esta operação HTTP e devolve status e
  // conteúdo.
  public ResponseEntity<?> listarGestoresHomologados(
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
    request.setAttribute("mensagemErro", "Erro ao consultar gestores homologados.");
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
                    "listarGestoresHomologados",
                    // Fornece input como valor desta chamada ou expressão.
                    input,
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/usuarios", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método listarTodosUsuarios; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarTodosUsuarios(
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
    request.setAttribute("mensagemErro", "Erro ao buscar usuários.");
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
                    "listarTodosUsuarios", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/usuarios/{id}", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método editarUsuarioAdmin; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> editarUsuarioAdmin(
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
    request.setAttribute("mensagemErro", "Não foi possível atualizar o usuário.");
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
                    "editarUsuarioAdmin", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/usuarios/{id}", method = RequestMethod.DELETE)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método excluirUsuarioAdmin; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> excluirUsuarioAdmin(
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
    request.setAttribute("mensagemErro", "Não foi possível excluir o usuário.");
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
                    "excluirUsuarioAdmin", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/pontos", method = RequestMethod.POST)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método cadastrarPontoAdmin; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> cadastrarPontoAdmin(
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
    request.setAttribute("mensagemErro", "Erro ao cadastrar ponto de coleta.");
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
                    "cadastrarPontoAdmin", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/pontos/{id}", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método editarPontoAdmin; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> editarPontoAdmin(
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
    request.setAttribute("mensagemErro", "Erro ao atualizar ponto de coleta.");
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
                    "editarPontoAdmin", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/pontos/{id}", method = RequestMethod.DELETE)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método excluirPontoAdmin; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> excluirPontoAdmin(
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
    request.setAttribute("mensagemErro", "Erro ao excluir ponto de coleta.");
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
                    "excluirPontoAdmin", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/usuarios/{id}/homologacao", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método homologarUsuario; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> homologarUsuario(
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
    request.setAttribute("mensagemErro", "Erro ao homologar usuário");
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
                    "homologarUsuario", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/pontos/{id}/homologacao", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método homologarPonto; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> homologarPonto(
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
    request.setAttribute("mensagemErro", "Erro ao homologar ponto");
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
                    "homologarPonto", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/usuarios/{id}/reverter-rejeicao", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método reverterRejeicaoUsuario; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> reverterRejeicaoUsuario(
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
    request.setAttribute("mensagemErro", "Erro ao reverter rejeição do usuário.");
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
                    "reverterRejeicaoUsuario", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/tipos-entidade", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método listarTiposEntidade; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarTiposEntidade(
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
    request.setAttribute("mensagemErro", "Erro ao buscar tipos de entidade.");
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
                    "listarTiposEntidade", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/tipos-entidade", method = RequestMethod.POST)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método criarTipoEntidade; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> criarTipoEntidade(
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
    request.setAttribute("mensagemErro", "Erro ao cadastrar tipo de entidade.");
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
                    "criarTipoEntidade", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/tipos-entidade/{id}", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método editarTipoEntidade; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> editarTipoEntidade(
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
    request.setAttribute("mensagemErro", "Erro ao atualizar tipo de entidade.");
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
                    "editarTipoEntidade", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/tipos-entidade/{id}", method = RequestMethod.DELETE)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método excluirTipoEntidade; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> excluirTipoEntidade(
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
    request.setAttribute("mensagemErro", "Erro ao excluir tipo de entidade.");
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
                    "excluirTipoEntidade", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/materiais", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método listarMateriais; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarMateriais(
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
    request.setAttribute("mensagemErro", "Erro ao buscar materiais.");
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
                    "listarMateriais", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/materiais", method = RequestMethod.POST)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método criarMaterial; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> criarMaterial(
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
    request.setAttribute("mensagemErro", "Erro ao cadastrar material.");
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
                    "criarMaterial", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/materiais/{id}", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método editarMaterial; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> editarMaterial(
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
    request.setAttribute("mensagemErro", "Erro ao atualizar material.");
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
                    "editarMaterial", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/admin/materiais/{id}", method = RequestMethod.DELETE)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método excluirMaterial; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> excluirMaterial(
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
    request.setAttribute("mensagemErro", "Erro ao excluir material.");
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
                    "excluirMaterial", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
