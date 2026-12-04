// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.mapping;

// Importa Registro. Model de projeção SQL: guarda somente as colunas retornadas por uma consulta,
// incluindo JOINs e agregações.
import br.com.ecolog.model.Registro;
// Importa o conversor Jackson que lê e escreve JSON.
import com.fasterxml.jackson.databind.ObjectMapper;
// Importa interfaces JDBC de conexão, comandos, resultados e erros SQL.
import java.sql.*;
// Importa tipos de data, hora, fuso e instante.
import java.time.*;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;

/**
 * Mapping (conversão): transforma tipos JDBC em dados que a API consegue serializar no formato
 * contratado.
 */
// Declara esta classe; final impede herança e o corpo reúne seus dados e métodos.
public final class RegistroMapping {
  // Declara e inicializa JSON (json) construindo o objeto ou coleção indicado.
  private static final ObjectMapper JSON = new ObjectMapper();

  /**
   * Construtor privado: impede criar instâncias desta classe utilitária, cujos métodos são
   * estáticos.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  private RegistroMapping() {}

  /** Lê metadados e colunas do ResultSet e preserva os tipos previstos no contrato JSON. */
  // Lê metadados e colunas do ResultSet e preserva os tipos previstos no contrato JSON.
  public static Registro from(ResultSet rs) throws SQLException {
    // Declara e inicializa campos da projeção SQL construindo o objeto ou coleção indicado.
    var fields = new LinkedHashMap<String, Object>();
    // Declara e inicializa metadados que descrevem tipos e nomes das colunas.
    var meta = rs.getMetaData();
    // Percorre os elementos ou índices indicados, repetindo o bloco para cada um deles.
    for (int i = 1; i <= meta.getColumnCount(); i++) {
      // Declara e inicializa valor em processamento.
      Object value = rs.getObject(i);
      // Detecta decimal JDBC para manter a representação textual definida no contrato.
      if (value instanceof java.math.BigDecimal)
        // Preserva o decimal como texto para não alterar o formato público nem perder sua
        // representação.
        value = value.toString(); // Preserva a representação decimal do contrato da API.
      // Confere outra condição quando a alternativa anterior não foi escolhida.
      else if (value instanceof java.sql.Array array)
        // Extrai o array JDBC e o representa como lista serializável em JSON.
        value = Arrays.asList((Object[]) array.getArray());
      // Confere outra condição quando a alternativa anterior não foi escolhida.
      else if (value instanceof Long && meta.getColumnTypeName(i).equals("int8"))
        // Atualiza valor em processamento com o resultado da expressão à direita.
        value = value.toString();
      // Confere outra condição quando a alternativa anterior não foi escolhida.
      else if (value instanceof Timestamp stamp) value = iso(stamp.toInstant());
      // Confere outra condição quando a alternativa anterior não foi escolhida.
      else if (value instanceof OffsetDateTime date) value = iso(date.toInstant());
      // Confere outra condição quando a alternativa anterior não foi escolhida.
      else if (value != null
          // Reconhece colunas JSONB para convertê-las para objeto serializável.
          && (meta.getColumnTypeName(i).equals("jsonb")
              // Aceita também coluna PostgreSQL JSON como conteúdo estruturado.
              || meta.getColumnTypeName(i).equals("json"))) {
        // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
        try {
          // Atualiza valor em processamento com o resultado da expressão à direita.
          value = JSON.readValue(value.toString(), Object.class);
          // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo
          // método.
        } catch (Exception e) {
          // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
          // rollback.
          throw new SQLException("JSON inválido", e);
          // Fecha o bloco ou a lista de argumentos aberta acima.
        }
        // Fecha o bloco ou a lista de argumentos aberta acima.
      }
      // Usa o nome ou alias SQL da coluna como chave do campo convertido.
      fields.put(meta.getColumnLabel(i), value);
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Cria o Model de projeção com apenas os campos retornados nesta consulta.
    return new Registro(fields);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Formata um instante UTC em ISO 8601 com três casas de milissegundos, conforme o JSON
   * contratado.
   */
  // Formata um instante UTC em ISO 8601 com três casas de milissegundos, conforme o JSON
  // contratado.
  private static String iso(Instant value) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return new java.time.format.DateTimeFormatterBuilder()
        // Configura a precisão de milissegundos da representação ISO do instante.
        .appendInstant(3)
        // Conclui a construção do formatador de datas.
        .toFormatter()
        // Aplica o formatador ao instante selecionado.
        .format(value);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
