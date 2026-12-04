// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog;

// Importa o inicializador do servidor e do contexto Spring.
import org.springframework.boot.SpringApplication;
// Importa a anotação de descoberta e configuração automática da aplicação.
import org.springframework.boot.autoconfigure.SpringBootApplication;

// Ativa configuração automática e descoberta de componentes a partir deste pacote.
@SpringBootApplication
/**
 * Ponto de entrada: inicia o servidor Spring Boot e fornece a configuração local como valores
 * padrão.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class EcologApplication {
  /** Inicia a aplicação Java; args são os argumentos fornecidos pela linha de comando. */
  // Inicia a aplicação Java; args são os argumentos fornecidos pela linha de comando.
  public static void main(String[] args) {
    // Declara e inicializa app (app) construindo o objeto ou coleção indicado.
    var app = new SpringApplication(EcologApplication.class);
    // Fornece propriedades locais como defaults; variáveis de ambiente e argumentos Spring têm
    // maior prioridade.
    app.setDefaultProperties(br.com.ecolog.config.LocalEnvironment.load());
    // Inicializa o contexto Spring, injeta dependências e inicia o servidor HTTP.
    app.run(args);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
