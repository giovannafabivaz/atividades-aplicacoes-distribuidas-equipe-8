// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.controller;

// Importa ApiException. Exceção esperada da aplicação: associa status HTTP a uma mensagem e a dados
// públicos de erro.
import br.com.ecolog.exception.ApiException;
// Importa o contexto HTTP com atributos preenchidos pela autenticação.
import jakarta.servlet.http.HttpServletRequest;
// Importa dicionário com associações entre chave e valor.
import java.util.Map;
// Importa o tipo que permite definir status, cabeçalhos e corpo HTTP.
import org.springframework.http.ResponseEntity;
// Importa anotações Spring MVC que declaram rotas, entradas e tratamento de erros.
import org.springframework.web.bind.annotation.*;

// Registra tratamento de exceções compartilhado entre os Controllers.
@RestControllerAdvice
/**
 * Tratamento HTTP de exceções: converte falhas em status e mensagens públicas, sem expor detalhes
 * do banco.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class ApiErrors {
  // Seleciona o tipo de exceção que este método transforma em resposta HTTP.
  @ExceptionHandler(ApiException.class)
  /** Transforma ApiException em resposta HTTP usando seu status e payload público. */
  // Transforma ApiException em resposta HTTP usando seu status e payload público.
  public ResponseEntity<?> expected(ApiException e) {
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(e.status()).body(e.payload());
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Seleciona o tipo de exceção que este método transforma em resposta HTTP.
  @ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
  /** Devolve 400 quando o corpo não pode ser interpretado como JSON válido. */
  // Devolve 400 quando o corpo não pode ser interpretado como JSON válido.
  public ResponseEntity<?> invalidBody() {
    // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
    return ResponseEntity.badRequest().body(Map.of("erro", "JSON inválido"));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Seleciona o tipo de exceção que este método transforma em resposta HTTP.
  @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
  /** Devolve 404 para um endereço sem endpoint ou recurso correspondente. */
  // Devolve 404 para um endereço sem endpoint ou recurso correspondente.
  public ResponseEntity<?> notFound() {
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(404).body(Map.of("erro", "Endpoint não encontrado"));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Seleciona o tipo de exceção que este método transforma em resposta HTTP.
  @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
  /** Devolve 405 quando o caminho existe, mas o método HTTP não é aceito. */
  // Devolve 405 quando o caminho existe, mas o método HTTP não é aceito.
  public ResponseEntity<?> invalidMethod() {
    // Prepara a resposta com o status HTTP indicado; o corpo será definido pela chamada encadeada.
    return ResponseEntity.status(405).body(Map.of("erro", "Método não permitido"));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Seleciona o tipo de exceção que este método transforma em resposta HTTP.
  @ExceptionHandler(Exception.class)
  /** Devolve 500 com a mensagem pública do Controller, sem enviar a exceção interna ao cliente. */
  // Devolve 500 com a mensagem pública do Controller, sem enviar a exceção interna ao cliente.
  public ResponseEntity<?> unexpected(Exception e, HttpServletRequest request) {
    // Declara e inicializa mensagem pública da operação.
    Object message = request.getAttribute("mensagemErro");
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return ResponseEntity.internalServerError()
        // Define o conteúdo serializado da resposta HTTP, mantendo o DTO ou o payload recebido.
        .body(Map.of("erro", message == null ? "Erro interno" : message));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
