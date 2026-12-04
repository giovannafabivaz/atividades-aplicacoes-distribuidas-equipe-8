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
 * Controller de operações do gestor: declara endpoints, recebe dados HTTP e delega regras aos
 * Services.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class GestorController {
  // Guarda Service que coordena as operações; final impede trocar a referência após a construção.
  private final OperacaoService service;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public GestorController(OperacaoService service) {
    // Guarda no objeto Service que coordena as operações recebido pelo construtor.
    this.service = service;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/gestor/pontos", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis GESTOR com homologação para gestores/administradores.
  @Perfis({"GESTOR"})
  // Declara o método listarMeusPontos; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarMeusPontos(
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
    request.setAttribute("mensagemErro", "Erro ao consultar seus pontos de coleta.");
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
                    "listarMeusPontos", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/gestor/pontos", method = RequestMethod.POST)
  // Exige JWT válido e permite os perfis GESTOR com homologação para gestores/administradores.
  @Perfis({"GESTOR"})
  // Declara o método cadastrarMeuPonto; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> cadastrarMeuPonto(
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
                    "cadastrarMeuPonto", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/gestor/pontos/{id}", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis GESTOR com homologação para gestores/administradores.
  @Perfis({"GESTOR"})
  // Declara o método editarMeuPonto; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> editarMeuPonto(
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
                    "editarMeuPonto", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/gestor/pontos/{id}/ativo", method = RequestMethod.PATCH)
  // Exige JWT válido e permite os perfis GESTOR com homologação para gestores/administradores.
  @Perfis({"GESTOR"})
  // Declara o método alterarStatusAtivoMeuPonto; expõe esta operação HTTP e devolve status e
  // conteúdo.
  public ResponseEntity<?> alterarStatusAtivoMeuPonto(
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
    request.setAttribute("mensagemErro", "Não foi possível alterar a disponibilidade do ponto.");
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
                    "alterarStatusAtivoMeuPonto",
                    // Fornece input como valor desta chamada ou expressão.
                    input,
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/gestor/tipos-entidade", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis GESTOR com homologação para gestores/administradores.
  @Perfis({"GESTOR"})
  // Declara o método listarTiposEntidadeGestor; expõe esta operação HTTP e devolve status e
  // conteúdo.
  public ResponseEntity<?> listarTiposEntidadeGestor(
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
    request.setAttribute("mensagemErro", "Não foi possível carregar os tipos de entidade.");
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
                    "listarTiposEntidadeGestor",
                    // Fornece input como valor desta chamada ou expressão.
                    input,
                    // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                    // autenticado, sem confiar no body.
                    (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/gestor/materiais", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis GESTOR com homologação para gestores/administradores.
  @Perfis({"GESTOR"})
  // Declara o método listarMateriaisGestor; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarMateriaisGestor(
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
    request.setAttribute("mensagemErro", "Não foi possível carregar os materiais.");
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
                    "listarMateriaisGestor", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
