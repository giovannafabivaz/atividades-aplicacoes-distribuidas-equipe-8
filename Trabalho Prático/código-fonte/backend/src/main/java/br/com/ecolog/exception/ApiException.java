// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.exception;

// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;

/** Exceção esperada da aplicação: associa status HTTP a uma mensagem e a dados públicos de erro. */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class ApiException extends RuntimeException {
  // Guarda status HTTP ou situação de negócio indicada pelo contexto; final impede trocar a
  // referência após a construção.
  private final int status;
  // Guarda corpo público de uma resposta de erro; final impede trocar a referência após a
  // construção.
  private final Map<String, Object> payload;

  /**
   * Constrói uma falha esperada com status HTTP, mensagem e detalhes opcionais; não é um componente
   * Spring.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public ApiException(int status, String message) {
    // Reutiliza o construtor completo fornecendo um mapa vazio de detalhes públicos extras.
    this(status, message, Map.of());
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Constrói uma falha esperada com status HTTP, mensagem e detalhes opcionais; não é um componente
   * Spring.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public ApiException(int status, String message, Map<String, Object> extras) {
    // Inicializa a exceção pai com a mensagem, preservando a causa pública da falha.
    super(message);
    // Guarda no objeto status HTTP ou situação de negócio indicada pelo contexto recebido pelo
    // construtor.
    this.status = status;
    // Atualiza corpo público de uma resposta de erro com o resultado da expressão à direita.
    payload = new LinkedHashMap<>();
    // Coloca a mensagem no campo erro que o cliente da API já espera.
    payload.put("erro", message);
    // Acrescenta detalhes públicos opcionais, como registros que impedem uma exclusão.
    payload.putAll(extras);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Entrega o status HTTP associado à falha esperada, sem executar operações adicionais. */
  // Entrega o status HTTP associado à falha esperada, sem executar operações adicionais.
  public int status() {
    // Devolve o código HTTP guardado nesta exceção.
    return status;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Entrega o corpo público do erro para o ControllerAdvice serializar. */
  // Entrega o corpo público do erro para o ControllerAdvice serializar.
  public Map<String, Object> payload() {
    // Devolve os campos públicos que serão serializados na resposta de erro.
    return payload;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
