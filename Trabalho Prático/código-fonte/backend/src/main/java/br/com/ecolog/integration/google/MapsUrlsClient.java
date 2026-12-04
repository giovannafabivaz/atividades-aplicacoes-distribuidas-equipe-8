// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.integration.google;

// Importa aritmética decimal e arredondamento controlado.
import java.math.BigDecimal;
// Importa codificação de caracteres para parâmetros de URL.
import java.net.URLEncoder;
// Importa codificações de texto explícitas, como UTF-8 e ASCII.
import java.nio.charset.StandardCharsets;
// Importa dicionário com associações entre chave e valor.
import java.util.Map;

/** Apenas monta URLs públicas. Não envia requisições nem utiliza chave de API. */
/**
 * Cliente de links: apenas constrói URLs públicas do Google Maps; não chama uma API externa nem
 * utiliza chave.
 */
// Declara esta classe; final impede herança e o corpo reúne seus dados e métodos.
public final class MapsUrlsClient {
  /**
   * Construtor privado: impede criar instâncias desta classe utilitária, cujos métodos são
   * estáticos.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  private MapsUrlsClient() {}

  /** Gera a forma decimal da coordenada sem zeros finais desnecessários. */
  // Gera a forma decimal da coordenada sem zeros finais desnecessários.
  private static String numero(double n) {
    // Remove zeros decimais finais e evita notação científica ao montar as coordenadas do link.
    return BigDecimal.valueOf(n).stripTrailingZeros().toPlainString();
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Codifica as coordenadas em URLs públicas de mapa, direções e panorama. */
  // Codifica as coordenadas em URLs públicas de mapa, direções e panorama.
  public static Map<String, Object> criarLinks(double latitude, double longitude) {
    // Reserva a variável para receber coordenadas codificadas para a URL.
    String coords =
        // Une latitude e longitude e codifica caracteres para uso seguro no parâmetro da URL.
        URLEncoder.encode(numero(latitude) + "," + numero(longitude), StandardCharsets.UTF_8);
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return Map.of(
        // Define nome do link do mapa.
        "mapa",
        // Cria o link público de busca do mapa nas coordenadas, sem realizar requisição externa.
        "https://www.google.com/maps/search/?api=1&query=" + coords,
        // Define nome do link de navegação.
        "rota",
        // Cria o link de direções; o Google obterá ou solicitará a origem da navegação.
        "https://www.google.com/maps/dir/?api=1&destination=" + coords,
        // Define nome do campo do panorama ou de seus metadados.
        "street_view",
        // Cria o link que solicita panorama próximo; não garante disponibilidade de Street View.
        "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" + coords);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
