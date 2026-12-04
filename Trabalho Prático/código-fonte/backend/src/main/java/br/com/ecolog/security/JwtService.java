// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.security;

// Importa o conversor Jackson que lê e escreve JSON.
import com.fasterxml.jackson.databind.ObjectMapper;
// Importa codificações de texto explícitas, como UTF-8 e ASCII.
import java.nio.charset.StandardCharsets;
// Importa comparação de assinaturas com MessageDigest.isEqual.
import java.security.MessageDigest;
// Importa instante na linha do tempo UTC.
import java.time.Instant;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;
// Importa cálculo da assinatura HMAC de um conteúdo.
import javax.crypto.Mac;
// Importa representação dos bytes de uma chave HMAC.
import javax.crypto.spec.SecretKeySpec;
// Importa a consulta às propriedades do ambiente Spring.
import org.springframework.core.env.Environment;
// Importa a anotação para registrar um componente gerenciado pelo Spring.
import org.springframework.stereotype.Component;

// Registra um componente reutilizável para injeção de dependências.
@Component
/**
 * Serviço de JWT (JSON Web Token): emite e verifica tokens HS256; assinatura protege integridade,
 * não oculta o conteúdo.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class JwtService {
  // Guarda acesso às configurações do ambiente Spring; final impede trocar a referência após a
  // construção.
  private final Environment env;
  // Guarda conversor Jackson entre objetos e JSON; final impede trocar a referência após a
  // construção.
  private final ObjectMapper mapper;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public JwtService(Environment env, ObjectMapper mapper) {
    // Guarda no objeto acesso às configurações do ambiente Spring recebido pelo construtor.
    this.env = env;
    // Guarda no objeto conversor Jackson entre objetos e JSON recebido pelo construtor.
    this.mapper = mapper;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Calcula HMAC-SHA256: assinatura dos bytes usando JWT_SECRET, sem imprimir ou devolver o
   * segredo.
   */
  // Calcula HMAC-SHA256: assinatura dos bytes usando JWT_SECRET, sem imprimir ou devolver o
  // segredo.
  private byte[] signature(String value) throws Exception {
    // Obtém o segredo de assinatura por configuração, sem valor fixo no código.
    String secret = env.getProperty("JWT_SECRET");
    // Sem segredo configurado, impede a geração de assinatura JWT.
    if (secret == null || secret.isBlank())
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new IllegalStateException("JWT_SECRET não configurado");
    // Seleciona HMAC-SHA256, algoritmo de integridade correspondente ao JWT HS256.
    Mac mac = Mac.getInstance("HmacSHA256");
    // Inicializa o HMAC com os bytes UTF-8 do segredo; não registra essa chave.
    mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
    // Calcula os bytes da assinatura sobre o cabeçalho e conteúdo já codificados em ASCII.
    return mac.doFinal(value.getBytes(StandardCharsets.US_ASCII));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Codifica bytes em Base64 URL-safe, sem padding (=); codificação não é criptografia. */
  // Codifica bytes em Base64 URL-safe, sem padding (=); codificação não é criptografia.
  private String encode(byte[] value) {
    // Gera Base64 próprio para URL sem os caracteres de preenchimento =.
    return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Emite um JWT para o ID informado com data de emissão e expiração de duas horas. */
  // Emite um JWT para o ID informado com data de emissão e expiração de duas horas.
  public String issue(long id, String perfil) {
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Captura a hora atual em segundos desde a época Unix para datas do token.
      long now = Instant.now().getEpochSecond();
      // Declara e inicializa cabeçalho JWT com algoritmo e tipo do token.
      String head = encode("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
      // Reserva o conteúdo JWT codificado, com ID, perfil, emissão e expiração; não é o corpo de
      // uma requisição HTTP.
      String body =
          // Codifica os bytes JSON em Base64 URL-safe antes de compor o token.
          encode(
              // Serializa os campos em JSON para formar o conteúdo que será codificado e assinado.
              mapper.writeValueAsBytes(
                  // Cria um mapa imutável com os pares de campos e valores indicados nesta
                  // expressão.
                  Map.of("id", id, "tipo_perfil", perfil, "iat", now, "exp", now + 7200)));
      // Une cabeçalho e conteúdo com ponto, formando exatamente o trecho que será assinado.
      String value = head + "." + body;
      // Acrescenta a assinatura Base64 para formar as três partes do JWT.
      return value + "." + encode(signature(value));
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (Exception e) {
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new IllegalStateException("Não foi possível emitir token", e);
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Valida estrutura, algoritmo, assinatura e datas do JWT; devolve somente um ID positivo válido.
   */
  // Valida estrutura, algoritmo, assinatura e datas do JWT; devolve somente um ID positivo válido.
  public long verify(String token) {
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Divide o JWT em cabeçalho, conteúdo e assinatura para verificar cada parte.
      String[] parts = token.split("\\.", -1);
      // Rejeita token que não contenha cabeçalho, conteúdo e assinatura.
      if (parts.length != 3) throw new IllegalArgumentException();
      // Decodifica o cabeçalho e interpreta seu JSON antes de conferir o algoritmo.
      var head = mapper.readTree(Base64.getUrlDecoder().decode(parts[0]));
      // Aceita somente HS256, evitando que o token escolha outro algoritmo de verificação.
      if (!"HS256".equals(head.path("alg").asText())) throw new IllegalArgumentException();
      // Verifica se a assinatura recebida diverge da recalculada antes de aceitar os claims.
      if (!MessageDigest.isEqual(
          // Compara assinatura recalculada com a recebida usando MessageDigest.isEqual.
          signature(parts[0] + "." + parts[1]), Base64.getUrlDecoder().decode(parts[2])))
        // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
        // rollback.
        throw new IllegalArgumentException();
      // Lê os claims: campos assinados do token, como ID e expiração.
      var claims = mapper.readTree(Base64.getUrlDecoder().decode(parts[1]));
      // Captura a hora atual em segundos desde a época Unix para datas do token.
      long now = Instant.now().getEpochSecond();
      // Rejeita token sem expiração numérica; as condições seguintes também conferem datas e ID.
      if (!claims.path("exp").isNumber()
          // Rejeita token cuja expiração já passou ou ocorre exatamente agora.
          || claims.path("exp").asLong() <= now
          // Rejeita token com not-before futuro, antes do instante em que ele pode ser utilizado.
          || claims.path("nbf").asLong(0) > now
          // Rejeita ID do usuário com tipo não numérico no conteúdo assinado.
          || !claims.path("id").isNumber()
          // Rejeita ID nulo ou negativo; a captura final converte a falha em HTTP 401.
          || claims.path("id").asLong() <= 0) throw new IllegalArgumentException();
      // Devolve o ID validado; a autorização ainda consulta o perfil atual no banco.
      return claims.path("id").asLong();
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (Exception e) {
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new br.com.ecolog.exception.ApiException(401, "Token inválido ou expirado");
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
