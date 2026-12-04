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
 * Controller de cadastro e dados de usuário: declara endpoints, recebe dados HTTP e delega regras
 * aos Services.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class UsuariosController {
  // Guarda Service que coordena as operações; final impede trocar a referência após a construção.
  private final OperacaoService service;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public UsuariosController(OperacaoService service) {
    // Guarda no objeto Service que coordena as operações recebido pelo construtor.
    this.service = service;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/usuarios", method = RequestMethod.POST)
  // Declara o método cadastrarUsuario; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> cadastrarUsuario(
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
    request.setAttribute("mensagemErro", "Erro interno ao cadastrar usuário");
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
                    "cadastrarUsuario", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/usuarios/me", method = RequestMethod.GET)
  // Exige JWT válido, sem limitar o perfil nem aplicar a exigência de homologação por perfil.
  @Perfis({})
  // Declara o método consultarMeuUsuario; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> consultarMeuUsuario(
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
    request.setAttribute("mensagemErro", "Erro interno");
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
                    "consultarMeuUsuario", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Associa este método ao caminho e verbo HTTP indicados; PATCH altera somente os campos enviados.
  @RequestMapping(path = "/api/usuarios/me", method = RequestMethod.PATCH)
  // Exige JWT válido; o usuário altera apenas o próprio cadastro, identificado pelo token.
  @Perfis({})
  /** Atualiza nome e telefone do usuário autenticado (D1/D2). */
  public ResponseEntity<?> atualizarMeuUsuario(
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
    request.setAttribute("mensagemErro", "Erro ao atualizar perfil");
    // Cria o DTO de entrada para transportar corpo, caminho e filtros até o Service.
    var input = new RequestDto(body, params, query);
    // Devolve 200 com a mensagem e os dados atualizados do usuário.
    return ResponseEntity.status(200)
        .body(
            new ResponseDto(
                service.execute(
                    "atualizarMeuUsuario", input, (Usuario) request.getAttribute("usuario"))));
  }

  // Associa este método ao caminho e verbo HTTP indicados; verbos diferenciam consulta, criação e
  // alteração.
  @RequestMapping(path = "/api/usuarios/admin/teste", method = RequestMethod.GET)
  // Exige JWT válido e permite os perfis ADMINISTRADOR com homologação para
  // gestores/administradores.
  @Perfis({"ADMINISTRADOR"})
  // Declara o método testarAcessoAdmin; expõe esta operação HTTP e devolve status e conteúdo.
  public ResponseEntity<?> testarAcessoAdmin(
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
    request.setAttribute("mensagemErro", "Erro interno");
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
                    "testarAcessoAdmin", input, (Usuario) request.getAttribute("usuario"))));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
