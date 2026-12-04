// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.config;

// Importa codificações de texto explícitas, como UTF-8 e ASCII.
import java.nio.charset.StandardCharsets;
// Importa operações de leitura de arquivos locais.
import java.nio.file.*;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;

/** Lido apenas ao iniciar o servidor. Nunca registra valores de configuração. */
/**
 * Leitor de configuração local: interpreta o arquivo de ambiente na inicialização, sem registrar
 * seus valores.
 */
// Declara esta classe; final impede herança e o corpo reúne seus dados e métodos.
public final class LocalEnvironment {
  /**
   * Construtor privado: impede criar instâncias desta classe utilitária, cujos métodos são
   * estáticos.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  private LocalEnvironment() {}

  /**
   * Lê a configuração local somente quando chamado na inicialização e devolve propriedades padrão
   * ao Spring.
   */
  // Lê a configuração local somente quando chamado na inicialização e devolve propriedades padrão
  // ao Spring.
  public static Map<String, Object> load() {
    // Declara e inicializa propriedades locais retornadas à inicialização Spring construindo o
    // objeto ou coleção indicado.
    var props = new LinkedHashMap<String, Object>();
    // Aponta para o arquivo local da pasta de execução; esta linha não lê nem imprime seu conteúdo.
    var file = Path.of(".env");
    // Sem arquivo local, devolve os padrões vazios e permite usar configurações do ambiente.
    if (!Files.isRegularFile(file)) return props;
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Na inicialização, percorre as linhas do arquivo usando UTF-8 para preservar caracteres.
      for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
        // Remove espaços externos para interpretar cada linha da configuração.
        String value = line.trim();
        // Ignora linhas vazias e comentários iniciados por #.
        if (value.isEmpty() || value.startsWith("#")) continue;
        // Aceita o prefixo opcional export, retirando-o antes de separar chave e valor.
        if (value.startsWith("export ")) value = value.substring(7).trim();
        // Localiza o primeiro sinal de igual que separa o nome da configuração do seu valor.
        int eq = value.indexOf('=');
        // Ignora uma linha sem separador ou sem nome de configuração antes dele.
        if (eq < 1) continue;
        // Extrai e limpa o nome da configuração à esquerda do sinal de igual.
        String key = value.substring(0, eq).trim();
        // Extrai o valor à direita, preservando outros sinais de igual existentes nele.
        value = value.substring(eq + 1).trim();
        // Exige ao menos dois caracteres para reconhecer um par de aspas externas na configuração.
        if (value.length() >= 2
            // Reconhece valores de configuração delimitados por aspas duplas.
            && ((value.startsWith("\"") && value.endsWith("\""))
                // Aceita também valores delimitados por aspas simples.
                || (value.startsWith("'") && value.endsWith("'"))))
          // Retira o par de aspas externas de um valor delimitado.
          value = value.substring(1, value.length() - 1);
        // Inicia o caminho alternativo à condição anterior.
        else {
          // Procura um comentário ao final de um valor sem aspas.
          int comment = value.indexOf('#');
          // Remove o comentário de um valor não delimitado por aspas.
          if (comment >= 0) value = value.substring(0, comment).trim();
          // Fecha o bloco ou a lista de argumentos aberta acima.
        }
        // Avalia esta condição antes de executar o próximo comando ou bloco; ! nega o resultado
        // lógico.
        if (key.matches("[A-Za-z_][A-Za-z0-9_]*")) props.put(key, value);
        // Fecha o bloco ou a lista de argumentos aberta acima.
      }
      // Entrega as propriedades locais como defaults; fontes de configuração de maior prioridade
      // podem substituí-las.
      return props;
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (java.io.IOException e) {
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new IllegalStateException("Não foi possível carregar a configuração local", e);
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
