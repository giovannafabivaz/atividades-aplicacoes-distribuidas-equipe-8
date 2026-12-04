// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.dto;

// Importa JsonValue, tipo de apoio utilizado nas operações desta classe.
import com.fasterxml.jackson.annotation.JsonValue;

/** Serializa o contrato original, sem acrescentar um envelope ao JSON. */
/**
 * DTO de saída: entrega seu conteúdo diretamente ao Jackson, preservando o contrato JSON da API.
 */
/**
 * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
 * injeção no construtor.
 */
// Declara o DTO de saída; @JsonValue serializa body diretamente, sem criar um envelope body no
// JSON.
public record ResponseDto(@JsonValue Object body) {}
