// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.dto;

// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;

/** Contrato de entrada sem dependência do Servlet ou Spring MVC. */
/**
 * DTO (Data Transfer Object) de entrada: transporta corpo JSON, parâmetros do caminho e filtros sem
 * depender de HTTP no Service.
 */
/**
 * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
 * injeção no construtor.
 */
// Declara o construtor e os parâmetros necessários para criar esta instância.
public record RequestDto(
    // Define corpo flexível, parâmetros textuais do caminho e filtros de tipos variáveis no DTO.
    Map<String, Object> body, Map<String, String> params, Map<String, ?> query) {
  // Define o construtor compacto do record para substituir mapas nulos antes de guardar seus
  // componentes.
  public RequestDto {
    // Atualiza corpo JSON da entrada com o resultado da expressão à direita.
    body = body == null ? new LinkedHashMap<>() : body;
    // Atualiza parâmetros posicionais da consulta ou do caminho indicado pelo contexto com o
    // resultado da expressão à direita.
    params = params == null ? Map.of() : params;
    // Atualiza filtros da URL com o resultado da expressão à direita.
    query = query == null ? Map.of() : query;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Lê um campo do corpo da entrada; a validação do conteúdo continua sendo responsabilidade do
   * Service.
   */
  // Lê um campo do corpo da entrada; a validação do conteúdo continua sendo responsabilidade do
  // Service.
  public Object field(String name) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return body.get(name);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
