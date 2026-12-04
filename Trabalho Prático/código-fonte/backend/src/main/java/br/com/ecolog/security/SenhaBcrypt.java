// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.security;

// Importa codificações de texto explícitas, como UTF-8 e ASCII.
import java.nio.charset.StandardCharsets;
// Importa utilitários para arrays e cópia de bytes.
import java.util.Arrays;
// Importa a implementação bcrypt do Spring Security para hash e comparação.
import org.springframework.security.crypto.bcrypt.BCrypt;

/** Bcrypt com custo 12 e limite de 72 bytes, compatível com os hashes existentes e Unicode. */
/**
 * Proteção de senhas: usa hash bcrypt com salt e custo 12, mantendo compatibilidade com os hashes
 * já cadastrados.
 */
// Declara esta classe; final impede herança e o corpo reúne seus dados e métodos.
public final class SenhaBcrypt {
  /**
   * Construtor privado: impede criar instâncias desta classe utilitária, cujos métodos são
   * estáticos.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  private SenhaBcrypt() {}

  /**
   * Converte a senha para UTF-8 e limita a entrada do bcrypt a 72 bytes para manter hashes
   * compatíveis.
   */
  // Converte a senha para UTF-8 e limita a entrada do bcrypt a 72 bytes para manter hashes
  // compatíveis.
  private static byte[] bytes(String senha) {
    // Declara e inicializa bytes (bytes).
    byte[] bytes = senha.getBytes(StandardCharsets.UTF_8);
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return bytes.length > 72 ? Arrays.copyOf(bytes, 72) : bytes;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Gera um salt aleatório e o hash bcrypt de custo 12 para persistir a senha protegida. */
  // Gera um salt aleatório e o hash bcrypt de custo 12 para persistir a senha protegida.
  public static String encode(String senha) {
    // Gera salt aleatório com custo 12 e calcula o hash da senha, sem persistir texto puro.
    return BCrypt.hashpw(bytes(senha), BCrypt.gensalt(12));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Compara a senha informada com o hash bcrypt; nunca precisa recuperar a senha original do banco.
   */
  // Compara a senha informada com o hash bcrypt; nunca precisa recuperar a senha original do banco.
  public static boolean matches(String senha, String hash) {
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Verifica a senha contra o hash existente com a rotina de comparação do bcrypt.
      return BCrypt.checkpw(bytes(senha), hash);
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (IllegalArgumentException e) {
      // Indica que a verificação falhou ou não satisfez a condição deste método.
      return false;
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
