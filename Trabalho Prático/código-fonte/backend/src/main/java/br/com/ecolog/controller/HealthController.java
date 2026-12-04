// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.controller;

// Importa dicionário com associações entre chave e valor.
import java.util.Map;
// Importa anotações Spring MVC que declaram rotas, entradas e tratamento de erros.
import org.springframework.web.bind.annotation.*;

// Registra um Controller HTTP; os resultados são serializados como JSON pelo Spring/Jackson.
@RestController
/**
 * Endpoint de disponibilidade HTTP: confirma que o servidor responde, sem testar a conexão com o
 * banco.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class HealthController {
  // Declara a rota pública GET / que confirma apenas a disponibilidade HTTP.
  @GetMapping("/")
  // Declara o método health; expõe esta operação HTTP e devolve status e conteúdo.
  public Map<String, String> health() {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return Map.of("mensagem", "API EcoLog funcionando!");
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
