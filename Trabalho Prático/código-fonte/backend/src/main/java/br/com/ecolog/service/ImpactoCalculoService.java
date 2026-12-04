// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.service;

// Importa auxiliares de validação, conversão e montagem de respostas.
import static br.com.ecolog.service.Values.*;

// Importa EcologRepository. Repository (persistência): centraliza SQL parametrizado, conversão de
// resultados e transações JDBC.
import br.com.ecolog.repository.EcologRepository;
// Importa aritmética decimal e arredondamento controlado.
import java.math.BigDecimal;
// Importa políticas de arredondamento decimal.
import java.math.RoundingMode;
// Importa dicionário com associações entre chave e valor.
import java.util.Map;
// Importa a anotação que registra um Service no Spring.
import org.springframework.stereotype.Service;

/** Tradução das regras RF06 existentes. Não adiciona fatores nem integra APIs externas. */
// Registra a classe de regras como componente gerenciado e injetável pelo Spring.
@Service
/**
 * Regras RF06 existentes: calcula água e CO₂ com fatores do banco, sem inventar fatores ou integrar
 * APIs externas.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class ImpactoCalculoService {
  // Guarda Repository que executa a persistência; final impede trocar a referência após a
  // construção.
  private final EcologRepository db;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  /** Pontos EcoLog creditados por kg de agendamento concluído (regra única do sistema). */
  public static final int PONTOS_POR_KG = 15;

  public ImpactoCalculoService(EcologRepository db) {
    // Guarda no objeto Repository que executa a persistência recebido pelo construtor.
    this.db = db;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Rejeita valores vazios, tipos indevidos e números infinitos antes do cálculo RF06. */
  // Rejeita valores vazios, tipos indevidos e números infinitos antes do cálculo RF06.
  private static boolean numeroValido(Object v) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return (v instanceof Number || v instanceof String)
        // Rejeita fator ou peso informado somente como espaços.
        && !v.toString().trim().isEmpty()
        // Exige que o peso ou fator convertido seja um número finito.
        && Double.isFinite(number(v));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  // O valor binário do double mantém o arredondamento previsto nas referências RF06.
  /**
   * Usa o valor binário do double e HALF_UP para preservar os arredondamentos das referências RF06.
   */
  // Usa o valor binário do double e HALF_UP para preservar os arredondamentos das referências RF06.
  public static double arredondar(double valor, int casas) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return new BigDecimal(valor).setScale(casas, RoundingMode.HALF_UP).doubleValue();
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Multiplica peso pelos fatores válidos; água tem duas casas e CO₂ três; inválidos retornam null.
   */
  // Multiplica peso pelos fatores válidos; água tem duas casas e CO₂ três; inválidos retornam null.
  public static Map<String, Object> calcularValores(Object pesoKg, Map<String, Object> fatores) {
    // Sem peso positivo e fatores informados, não produz resultado ecológico.
    if (!numeroValido(pesoKg) || number(pesoKg) <= 0 || fatores == null) return null;
    // Declara e inicializa agua (agua).
    Object agua = fatores.get("agua_l_por_kg"), co2 = fatores.get("co2_kg_por_kg");
    // Exige fatores de água e CO₂ válidos e não negativos antes de multiplicar pelo peso.
    if (!numeroValido(agua) || !numeroValido(co2) || number(agua) < 0 || number(co2) < 0)
      // Sinaliza ausência de um resultado válido; o chamador decide o tratamento previsto para essa
      // situação.
      return null;
    // Declara e inicializa água preservada calculada em litros convertendo a entrada para número.
    double litros = number(pesoKg) * number(agua), emissoes = number(pesoKg) * number(co2);
    // Recusa multiplicações que gerem infinito ou NaN em vez de gravar indicadores inválidos.
    if (!Double.isFinite(litros) || !Double.isFinite(emissoes)) return null;
    // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
    // Energia é opcional: sem fator cadastrado (NULL), o indicador fica nulo, sem inventar valor.
    Object energia = fatores.get("energia_kwh_por_kg");
    Double kwh =
        numeroValido(energia) && number(energia) >= 0
            ? arredondar(number(pesoKg) * number(energia), 3)
            : null;
    // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
    return obj(
        // Produz os indicadores RF06 com duas casas para água e três para CO₂, preservando a regra
        // existente.
        "agua_preservada_l", arredondar(litros, 2),
        "co2_evitado_kg", arredondar(emissoes, 3),
        "energia_economizada_kwh", kwh);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Busca o agendamento concluído, calcula com fatores existentes e insere impacto quando os dados
   * são válidos.
   */
  // Busca o agendamento concluído, calcula com fatores existentes e insere impacto quando os dados
  // são válidos.
  public void registrar(long id) {
    // Declara e inicializa linhas retornadas pela consulta obtido pela consulta parametrizada
    // indicada.
    var rows = db.query("impactoCalculo.buscarAgendamento", id);
    // Avalia esta condição antes de executar o próximo comando ou bloco; ! nega o resultado lógico.
    if (rows.isEmpty()) return;
    // Declara e inicializa agendamento consultado para a operação.
    var ag = rows.getFirst();
    // Não calcula impacto para agendamento não concluído ou sem peso persistido.
    if (!"CONCLUIDO".equals(ag.get("status")) || ag.get("peso_kg") == null) return;
    // Declara e inicializa indicadores de impacto calculados com os fatores existentes.
    var valores = calcularValores(ag.get("peso_kg"), ag);
    // Sem fatores ou valores válidos, encerra sem inserir impacto; não inventa conversões.
    if (valores == null) return;
    // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca interpolados.
    db.query(
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "impactoCalculo.inserir",
        // Associa o impacto ao cidadão do agendamento consultado, sem receber autor externo.
        ag.get("cidadao_id"),
        // Associa o impacto ao agendamento concluído, permitindo rastrear e impedir duplicação.
        ag.get("id"),
        // Fornece a quantidade de água calculada em litros para persistência.
        valores.get("agua_preservada_l"),
        // Fornece o CO₂ evitado em kg calculado pela regra RF06.
        valores.get("co2_evitado_kg"),
        // Fornece a energia economizada em kWh (nula quando a categoria não tem fator).
        valores.get("energia_economizada_kwh"));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Remove somente o impacto associado ao agendamento que teve a conclusão revertida. */
  // Remove somente o impacto associado ao agendamento que teve a conclusão revertida.
  public void remover(long id) {
    // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca interpolados.
    db.query("impactoCalculo.remover", id);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
