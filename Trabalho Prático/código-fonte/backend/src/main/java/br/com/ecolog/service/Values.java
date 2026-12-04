// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.service;

// Importa ApiException. Exceção esperada da aplicação: associa status HTTP a uma mensagem e a dados
// públicos de erro.
import br.com.ecolog.exception.ApiException;
// Importa tipos de data, hora, fuso e instante.
import java.time.*;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;

/**
 * Auxiliares compartilhados: normalizam entradas e montam respostas, mantendo as validações e tipos
 * dos contratos existentes.
 */
// Declara esta classe; final impede herança e o corpo reúne seus dados e métodos.
public final class Values {
  /**
   * Construtor privado: impede criar instâncias desta classe utilitária, cujos métodos são
   * estáticos.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  private Values() {}

  /**
   * Monta um Map com pares nome/valor; LinkedHashMap preserva a ordem em que os pares são
   * inseridos.
   */
  // Monta um Map com pares nome/valor; LinkedHashMap preserva a ordem em que os pares são
  // inseridos.
  public static Map<String, Object> obj(Object... pairs) {
    // Cria um dicionário de saída que preserva a ordem de inserção dos campos.
    var m = new LinkedHashMap<String, Object>();
    // Percorre argumentos aos pares: posição par é a chave String, posição seguinte é seu valor.
    for (int i = 0; i < pairs.length; i += 2) m.put((String) pairs[i], pairs[i + 1]);
    // Devolve o mapa montado com os campos selecionados ou inseridos.
    return m;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Aceita apenas String; outros tipos viram texto vazio para a validação decidir como responder.
   */
  // Aceita apenas String; outros tipos viram texto vazio para a validação decidir como responder.
  public static String text(Object value) {
    // Pattern matching extrai a String; o operador ternário escolhe texto vazio para outros tipos.
    return value instanceof String s ? s : "";
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Remove espaços das extremidades de uma entrada textual. */
  // Remove espaços das extremidades de uma entrada textual.
  public static String trim(Object value) {
    // Converte para texto aceito e remove espaços do início e do fim.
    return text(value).trim();
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Converte tipos aceitos para double; NaN (Not a Number) representa uma conversão inválida. */
  // Converte tipos aceitos para double; NaN (Not a Number) representa uma conversão inválida.
  public static double number(Object value) {
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
      return value == null
          // Para valor nulo, escolhe zero como padrão numérico previsto pelo auxiliar.
          ? 0
          // Escolhe esta alternativa quando a condição do operador ternário é falsa.
          : value instanceof Number n
              // Converte uma instância Number para o tipo numérico double.
              ? n.doubleValue()
              // Escolhe esta alternativa quando a condição do operador ternário é falsa.
              : value instanceof Boolean b
                  // Converte o booleano true para 1 e false para 0.
                  ? (b ? 1 : 0)
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : Double.parseDouble(value.toString().trim().isEmpty() ? "0" : value.toString());
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (Exception e) {
      // Representa conversão inválida por NaN, depois rejeitado pelas validações de finitude.
      return Double.NaN;
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Exige número finito, inteiro, positivo e dentro da faixa segura do contrato da API. */
  // Exige número finito, inteiro, positivo e dentro da faixa segura do contrato da API.
  public static boolean positiveId(Object value) {
    // Obtém a representação numérica para verificar a validade do identificador.
    double n = number(value);
    // Exige número finito, positivo, sem fração e dentro da faixa segura do contrato.
    return Double.isFinite(n) && n > 0 && n == Math.floor(n) && n <= 9007199254740991d;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Valida o identificador e o converte para long; inválidos geram HTTP 400. */
  // Valida o identificador e o converte para long; inválidos geram HTTP 400.
  public static long id(Object value) {
    // Interrompe com HTTP 400 se o identificador não obedecer às regras.
    if (!positiveId(value)) throw new ApiException(400, "ID inválido");
    // Cast converte o valor já validado em inteiro long de 64 bits.
    return (long) number(value);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Interpreta ausência, falso, texto vazio e zero como valores sem conteúdo para os defaults
   * existentes.
   */
  // Interpreta ausência, falso, texto vazio e zero como valores sem conteúdo para os defaults
  // existentes.
  public static boolean truth(Object value) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return value != null
        // Considera o booleano false como ausência de conteúdo no auxiliar de defaults.
        && !Boolean.FALSE.equals(value)
        // Considera texto vazio como ausência de conteúdo no auxiliar de defaults.
        && !"".equals(value)
        // Para valores numéricos, zero é tratado como ausência; outros tipos seguem as condições
        // anteriores.
        && (!(value instanceof Number) || number(value) != 0);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Retorna o primeiro valor se tiver conteúdo segundo truth; caso contrário utiliza o valor
   * padrão.
   */
  // Retorna o primeiro valor se tiver conteúdo segundo truth; caso contrário utiliza o valor
  // padrão.
  public static Object or(Object a, Object b) {
    // Escolhe a quando tem conteúdo segundo truth; caso contrário usa o padrão b.
    return truth(a) ? a : b;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Obtém a primeira linha; ausência gera a mensagem e o HTTP 404 informados. */
  // Obtém a primeira linha; ausência gera a mensagem e o HTTP 404 informados.
  public static Map<String, Object> first(List<Map<String, Object>> rows, String message) {
    // Lista vazia significa registro não encontrado e gera HTTP 404 com a mensagem informada.
    if (rows.isEmpty()) throw new ApiException(404, message);
    // Devolve o primeiro registro da consulta, que deve existir neste ponto do fluxo.
    return rows.getFirst();
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Monta mensagem e resultado sem acrescentar um campo de registro quando não há linha retornada.
   */
  // Monta mensagem e resultado sem acrescentar um campo de registro quando não há linha retornada.
  public static Map<String, Object> envelope(
      // Recebe mensagem, nome do campo público e linhas para montar o envelope da resposta.
      String message, String key, List<Map<String, Object>> rows) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return rows.isEmpty()
        // Sem linha retornada, mantém somente a mensagem no envelope da resposta.
        ? obj("mensagem", message)
        // Com linha retornada, inclui o registro sob a chave pública informada.
        : obj("mensagem", message, key, rows.getFirst());
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Reconhece instante, ISO com fuso, data UTC ou data/hora local; valores inválidos retornam null.
   */
  // Reconhece instante, ISO com fuso, data UTC ou data/hora local; valores inválidos retornam null.
  public static Instant date(Object value) {
    // Para data informada como número, interpreta o valor como milissegundos da época Unix.
    if (value instanceof Number n) {
      // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
      try {
        // Interpreta o número como milissegundos desde 1970 e cria um instante UTC.
        return Instant.ofEpochMilli(n.longValue());
        // Trata a tentativa malsucedida e segue o fallback previsto neste método, sem propagar esse
        // erro.
      } catch (Exception ignored) {
        // Sinaliza ausência de um resultado válido; o chamador decide o tratamento previsto para
        // essa situação.
        return null;
        // Fecha o bloco ou a lista de argumentos aberta acima.
      }
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Interpreta uma data ISO com offset de fuso e converte para instante UTC.
      return OffsetDateTime.parse(String.valueOf(value)).toInstant();
      // Trata a tentativa malsucedida e segue o fallback previsto neste método, sem propagar esse
      // erro.
    } catch (Exception ignored) {
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Pelo contrato, datas ISO sem hora usam UTC; data/hora sem offset usa o fuso do servidor.
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Interpreta uma data sem hora como meia-noite UTC, conforme o contrato.
      return LocalDate.parse(String.valueOf(value)).atStartOfDay(ZoneOffset.UTC).toInstant();
      // Trata a tentativa malsucedida e segue o fallback previsto neste método, sem propagar esse
      // erro.
    } catch (Exception ignored) {
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Para data/hora sem offset, aplica o fuso configurado no servidor e obtém o instante.
      return LocalDateTime.parse(String.valueOf(value)).atZone(ZoneId.systemDefault()).toInstant();
      // Trata a tentativa malsucedida e segue o fallback previsto neste método, sem propagar esse
      // erro.
    } catch (Exception ignored) {
      // Sinaliza ausência de um resultado válido; o chamador decide o tratamento previsto para essa
      // situação.
      return null;
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Interrompe a regra com ApiException 400 quando a condição exigida não é satisfeita. */
  // Interrompe a regra com ApiException 400 quando a condição exigida não é satisfeita.
  public static void require(boolean valid, String message) {
    // Uma condição falsa interrompe a operação com o erro público de validação HTTP 400.
    if (!valid) throw new ApiException(400, message);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Copia somente os campos existentes da lista permitida; pode restringir a projeção pública de um
   * registro.
   */
  // Copia somente os campos existentes da lista permitida; pode restringir a projeção pública de um
  // registro.
  public static Map<String, Object> select(Map<String, Object> source, String... keys) {
    // Cria um dicionário de saída que preserva a ordem de inserção dos campos.
    var m = new LinkedHashMap<String, Object>();
    // Copia apenas chaves permitidas que realmente existem no registro de origem.
    for (String key : keys) if (source.containsKey(key)) m.put(key, source.get(key));
    // Devolve o mapa montado com os campos selecionados ou inseridos.
    return m;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.

  /**
   * Lê "pagina" (>= 1, padrão 1) e "limite" (1 a 100, padrão 20) da query; valores inválidos
   * geram HTTP 400. Devolve {pagina, limite}.
   */
  public static long[] paginacao(Map<String, ?> query) {
    double pagina = number(or(query.get("pagina"), 1)), limite = number(or(query.get("limite"), 20));
    require(
        pagina >= 1 && pagina <= 1_000_000 && pagina == Math.floor(pagina), "Página inválida.");
    require(
        limite >= 1 && limite <= 100 && limite == Math.floor(limite),
        "O limite deve estar entre 1 e 100.");
    return new long[] {(long) pagina, (long) limite};
  }
}
