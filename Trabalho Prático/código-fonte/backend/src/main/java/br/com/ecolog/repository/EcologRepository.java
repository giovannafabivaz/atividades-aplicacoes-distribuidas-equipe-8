// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.repository;

// Importa RegistroMapping. Mapping (conversão): transforma tipos JDBC em dados que a API consegue
// serializar no formato contratado.
import br.com.ecolog.mapping.RegistroMapping;
// Importa a descrição de tipos genéricos necessária à conversão de JSON.
import com.fasterxml.jackson.core.type.TypeReference;
// Importa o conversor Jackson que lê e escreve JSON.
import com.fasterxml.jackson.databind.ObjectMapper;
// Importa interfaces JDBC de conexão, comandos, resultados e erros SQL.
import java.sql.*;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;
// Importa função que não recebe argumentos e devolve um resultado.
import java.util.function.Supplier;
// Importa expressões regulares compiladas para localizar parâmetros.
import java.util.regex.Pattern;
// Importa fonte de conexões JDBC; em testes ela pode ser simulada.
import javax.sql.DataSource;
// Importa o acesso à conexão associada à transação atual.
import org.springframework.jdbc.datasource.DataSourceUtils;
// Importa a anotação que registra persistência no Spring.
import org.springframework.stereotype.Repository;
// Importa o controle programático de transações do Spring.
import org.springframework.transaction.support.TransactionTemplate;

// Registra o componente responsável por acesso e persistência de dados.
@Repository
/**
 * Repository (persistência): centraliza SQL parametrizado, conversão de resultados e transações
 * JDBC.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class EcologRepository {
  // Guarda fonte de conexões JDBC administrada pelo Spring; final impede trocar a referência após a
  // construção.
  private final DataSource datasource;
  // Guarda gerenciador explícito de transações; final impede trocar a referência após a construção.
  private final TransactionTemplate transactions;
  // Guarda mapa dos nomes internos para as consultas SQL; final impede trocar a referência após a
  // construção.
  private final Map<String, String> catalog;
  // Declara e inicializa PARAM (param).
  private static final Pattern PARAM = Pattern.compile("\\$(\\d+)");

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public EcologRepository(
      // Recebe conexões, controle transacional e Jackson por injeção de dependências do Spring.
      DataSource datasource, TransactionTemplate transactions, ObjectMapper mapper)
      // Declara que a inicialização ou o teste pode propagar a exceção indicada ao chamador.
      throws Exception {
    // Guarda no objeto fonte de conexões JDBC administrada pelo Spring recebido pelo construtor.
    this.datasource = datasource;
    // Guarda no objeto gerenciador explícito de transações recebido pelo construtor.
    this.transactions = transactions;
    // Abre recurso com try-with-resources: seu close será chamado automaticamente ao sair do bloco.
    try (var input = getClass().getResourceAsStream("/sql/catalogo.json")) {
      // Completa um TypeReference anônimo, preservando o tipo genérico de Map/List para a conversão
      // JSON do teste.
      catalog = mapper.readValue(input, new TypeReference<>() {});
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Executa um Supplier (função sem argumentos) em transação; sucesso confirma e exceção provoca
   * rollback.
   */
  // Executa um Supplier (função sem argumentos) em transação; sucesso confirma e exceção provoca
  // rollback.
  public <T> T transaction(Supplier<T> operation) {
    // O TransactionTemplate executa o callback e confirma ou desfaz a transação conforme seu
    // resultado.
    return transactions.execute(status -> operation.get());
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Localiza uma consulta do catálogo e executa com os valores recebidos separados do texto SQL.
   */
  // Localiza uma consulta do catálogo e executa com os valores recebidos separados do texto SQL.
  public List<Map<String, Object>> query(String key, Object... args) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return sql(Objects.requireNonNull(catalog.get(key), "SQL não cadastrado: " + key), args);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Executa a consulta e devolve a quantidade de linhas afetadas, inclusive quando não há
   * RETURNING.
   */
  // Executa a consulta e devolve a quantidade de linhas afetadas, inclusive quando não há
  // RETURNING.
  public int updateCount(String key, Object... args) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return execute(catalog.get(key), args).count();
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Declara o método Result; define o cenário de teste ou a operação indicada pelo nome.
  private record Result(List<Map<String, Object>> rows, int count) {}

  /** Executa SQL com parâmetros vinculados e devolve as linhas convertidas pelo Mapping. */
  // Executa SQL com parâmetros vinculados e devolve as linhas convertidas pelo Mapping.
  public List<Map<String, Object>> sql(String sql, Object... args) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return execute(sql, args).rows();
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Prepara o SQL, vincula parâmetros e converte o resultado; libera a conexão sem quebrar a
   * transação ativa.
   */
  // Prepara o SQL, vincula parâmetros e converte o resultado; libera a conexão sem quebrar a
  // transação ativa.
  private Result execute(String sql, Object... args) {
    // Declara e inicializa buscador dos parâmetros $n na consulta SQL.
    var matcher = PARAM.matcher(sql);
    // Declara e inicializa valores ordenados que serão vinculados aos parâmetros JDBC construindo o
    // objeto ou coleção indicado.
    var bindings = new ArrayList<Object>();
    // Para cada $n, coleta args[n-1]; repetições do mesmo parâmetro geram novos vínculos JDBC.
    while (matcher.find()) bindings.add(args[Integer.parseInt(matcher.group(1)) - 1]);
    // Obtém a conexão vinculada à transação ativa ou uma conexão para esta consulta.
    var connection = DataSourceUtils.getConnection(datasource);
    // Abre recurso com try-with-resources: seu close será chamado automaticamente ao sair do bloco.
    try (var statement = connection.prepareStatement(PARAM.matcher(sql).replaceAll("?"))) {
      // Percorre os elementos ou índices indicados, repetindo o bloco para cada um deles.
      for (int i = 0; i < bindings.size(); i++) {
        // Recupera o valor que será vinculado à posição JDBC atual.
        Object value = bindings.get(i);
        // Detecta uma lista de parâmetros que precisa ser enviada ao PostgreSQL como array SQL.
        if (value instanceof List<?> list)
          // Converte a lista em array SQL varchar e o vincula; posições JDBC começam em 1.
          statement.setArray(i + 1, connection.createArrayOf("varchar", list.toArray()));
        // Confere outra condição quando a alternativa anterior não foi escolhida.
        else if (value instanceof java.time.Instant date)
          // Converte o instante para Timestamp JDBC e vincula sem concatenar ao SQL.
          statement.setTimestamp(i + 1, Timestamp.from(date));
        // Vincula os demais tipos pelo driver PostgreSQL, incluindo valores nulos.
        else statement.setObject(i + 1, value);
        // Fecha o bloco ou a lista de argumentos aberta acima.
      }
      // Declara e inicializa resultado acumulado da operação construindo o objeto ou coleção
      // indicado.
      var result = new ArrayList<Map<String, Object>>();
      // Executa o comando e informa se ele retornou ResultSet, como SELECT ou RETURNING.
      boolean hasRows = statement.execute();
      // Quando o comando produziu ResultSet, percorre suas linhas em vez de usar apenas a contagem
      // de atualização.
      if (hasRows)
        // Abre recurso com try-with-resources: seu close será chamado automaticamente ao sair do
        // bloco.
        try (var rows = statement.getResultSet()) {
          // Avança por cada linha e utiliza o Mapping antes de acumular seus dados.
          while (rows.next()) result.add(RegistroMapping.from(rows).dados());
          // Fecha o bloco ou a lista de argumentos aberta acima.
        }
      // Guarda linhas e contagem; sem ResultSet usa a quantidade de linhas afetadas pelo comando.
      return new Result(result, hasRows ? result.size() : statement.getUpdateCount());
      // Captura o erro JDBC e o encaminha à tradução de falhas de persistência.
    } catch (SQLException e) {
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new DatabaseException(e);
      // Executa a limpeza mesmo quando a operação retorna ou lança uma exceção.
    } finally {
      // Libera o uso da conexão; se houver transação ativa, o Spring a mantém até commit/rollback.
      DataSourceUtils.releaseConnection(connection, datasource);
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // Declara uma exceção interna estática; ela guarda a causa JDBC e o SQLSTATE para o Service
  // traduzir o conflito.
  public static class DatabaseException extends RuntimeException {
    // Guarda o componente code; final impede trocar a referência após a construção.
    public final String code;

    /**
     * Encapsula SQLException e preserva SQLSTATE para tratar vínculos e duplicidades sem expor SQL
     * ao cliente.
     */
    // Encapsula SQLException e preserva SQLSTATE para tratar vínculos e duplicidades sem expor SQL
    // ao cliente.
    public DatabaseException(SQLException cause) {
      // Mantém a SQLException como causa interna, com mensagem genérica para a exceção
      // encapsuladora.
      super("Falha no banco de dados", cause);
      // Preserva SQLSTATE: código PostgreSQL usado para reconhecer duplicidades e vínculos.
      code = cause.getSQLState();
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
