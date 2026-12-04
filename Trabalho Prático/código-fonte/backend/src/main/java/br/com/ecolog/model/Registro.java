// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.model;

// Importa dicionário com associações entre chave e valor.
import java.util.Map;

/** Projeção parcial de uma entidade existente; não cria ou modifica tabelas. */
/**
 * Model de projeção SQL: guarda somente as colunas retornadas por uma consulta, incluindo JOINs e
 * agregações.
 */
/**
 * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
 * injeção no construtor.
 */
// Declara a projeção do resultado SQL; dados guarda nomes de colunas e valores, sem gerar tabelas.
public record Registro(Map<String, Object> dados) {}
