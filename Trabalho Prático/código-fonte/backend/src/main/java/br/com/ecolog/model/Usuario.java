// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.model;

// Importa dicionário com associações entre chave e valor.
import java.util.Map;

/**
 * Model do contexto autenticado: representa os dados do usuário consultado, sem criar ou alterar
 * tabelas.
 */
/**
 * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
 * injeção no construtor.
 */
// Declara o construtor e os parâmetros necessários para criar esta instância.
public record Usuario(
    // Define os componentes do usuário; record gera acessores como id() e perfil(), sem escrever
    // getters manuais.
    long id, String nome, String perfil, String homologacao, Map<String, Object> dados) {
  /** Extrai ID, nome, perfil e homologação da linha SQL para formar o contexto autenticado. */
  // Extrai ID, nome, perfil e homologação da linha SQL para formar o contexto autenticado.
  public static Usuario from(Map<String, Object> row) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return new Usuario(
        // Converte o ID numérico da linha consultada para long no Model Usuario.
        ((Number) row.get("id")).longValue(),
        // Converte o nome da linha para o componente textual do usuário.
        (String) row.get("nome"),
        // Extrai o perfil efetivo do banco para o contexto autenticado.
        (String) row.get("tipo_perfil"),
        // Extrai a homologação atual que será usada na autorização.
        (String) row.get("status_homologacao"),
        // Fornece registro retornado pela consulta.
        row);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
