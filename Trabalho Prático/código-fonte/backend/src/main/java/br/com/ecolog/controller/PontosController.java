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
 * Controller de pontos públicos e mapas: declara endpoints, recebe dados HTTP e delega regras aos
 * Services.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class PontosController {
  // Guarda Service que coordena as operações; final impede trocar a referência após a construção.
  private final OperacaoService service;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public PontosController(OperacaoService service) {
    // Guarda no objeto Service que coordena as operações recebido pelo construtor.
    this.service = service;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/pontos", method = RequestMethod.GET)
  // Declara o método listarPontos; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> listarPontos(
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
    request.setAttribute("mensagemErro", "Erro ao consultar pontos de coleta");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(200)
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(
            // Envolve o resultado no DTO cuja anotação @JsonValue mantém o formato JSON existente.
            new ResponseDto(
                // Passa o usuário do interceptor; o cast para Usuario recupera o contexto
                // autenticado, sem confiar no body.
                service.execute("listarPontos", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/pontos/{id}/mapa", method = RequestMethod.GET)
  // Declara o método consultarMapa; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> consultarMapa(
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
    request.setAttribute("mensagemErro", "Erro ao consultar mapa do ponto de coleta");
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
                    "consultarMapa", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/pontos", method = RequestMethod.POST)
  // Exige JWT válido e permite os perfis GESTOR com homologação para gestores/administradores.
  @Perfis({"GESTOR"})
  // Declara o método cadastrarPonto; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> cadastrarPonto(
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
    request.setAttribute("mensagemErro", "Erro ao cadastrar ponto de coleta");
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
                    "cadastrarPonto", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.

  // Associa este método ao caminho e verbo HTTP indicados.
  @RequestMapping(path = "/api/materiais", method = RequestMethod.GET)
  // Exige JWT válido.
  @Perfis({})
  /** Materiais com os fatores de impacto usados no cálculo do servidor (fonte única para prévias). */
  public ResponseEntity<?> listarMateriaisImpacto(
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
    request.setAttribute("mensagemErro", "Erro ao listar materiais");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Delega a regra ao Service, com o usuário autenticado pelo interceptor.
    return ResponseEntity.status(200)
        .body(
            new ResponseDto(
                service.execute("listarMateriaisImpacto", input, (Usuario) request.getAttribute("usuario"))));
  }
}
