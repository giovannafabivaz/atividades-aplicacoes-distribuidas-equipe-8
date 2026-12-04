// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.service;

// Importa auxiliares de validação, conversão e montagem de respostas.
import static br.com.ecolog.service.Values.*;

// Importa RequestDto. DTO (Data Transfer Object) de entrada: transporta corpo JSON, parâmetros do
// caminho e filtros sem depender de HTTP no Service.
import br.com.ecolog.dto.RequestDto;
// Importa Usuario. Model do contexto autenticado: representa os dados do usuário consultado, sem
// criar ou alterar tabelas.
import br.com.ecolog.model.Usuario;
// Importa EcologRepository. Repository (persistência): centraliza SQL parametrizado, conversão de
// resultados e transações JDBC.
import br.com.ecolog.repository.EcologRepository;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;
// Importa a anotação que registra um Service no Spring.
import org.springframework.stereotype.Service;

// Registra a classe de regras como componente gerenciado e injetável pelo Spring.
@Service
/**
 * Regras de consulta: atende listagens, feedback, histórico, indicadores, dados de mapas e
 * consultas de impacto.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class ConsultaService {
  // Guarda Repository que executa a persistência; final impede trocar a referência após a
  // construção.
  private final EcologRepository db;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public ConsultaService(EcologRepository db) {
    // Guarda no objeto Repository que executa a persistência recebido pelo construtor.
    this.db = db;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Seleciona a consulta solicitada pelo Controller, usando parâmetros e contexto autenticado. */
  // Seleciona a consulta solicitada pelo Controller, usando parâmetros e contexto autenticado.
  public Object execute(String op, RequestDto r, Usuario user) {
    // Seleciona o fluxo pelo nome interno da operação; switch retorna o resultado do caso
    // escolhido.
    return switch (op) {
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarPontos" ->
          // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
          // interpolados.
          db.query(
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "pontos.listarPontosResultado",
              // Aplica o auxiliar or aos dados indicados, mantendo as conversões e seleções
              // existentes.
              or(r.query().get("busca"), null),
              // Aplica o auxiliar or aos dados indicados, mantendo as conversões e seleções
              // existentes.
              or(r.query().get("categoria"), null));
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarConteudos" -> db.query("conteudos.listar", or(r.query().get("categoria"), null));
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "buscarConteudo" ->
          // Obtém a primeira linha ou gera o erro público de registro não encontrado.
          first(
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query("conteudos.buscarPorId", id(r.params().get("id"))),
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "Conteúdo não encontrado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "dashboardGeral" -> db.query("dashboard.dashboardGeralResultado").getFirst();
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "dashboardAgendamentos" -> db.query("dashboard.dashboardAgendamentosResultado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "consultarMeuImpacto" ->
          // Monta mensagem e registro opcionais conforme as linhas efetivamente retornadas.
          envelope(
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "Impacto ecológico consultado com sucesso",
              // Define nome do campo com os indicadores de impacto.
              "impacto",
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query(
                  "impacto.consultarMeuImpactoResultado",
                  user.id(),
                  ImpactoCalculoService.PONTOS_POR_KG));
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarHistoricoImpacto" ->
          // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
          // interpolados.
          db.query("impacto.listarHistoricoImpactoResultado", user.id());
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarMeusPontos" -> db.query("gestor.listarMeusPontosResultado", user.id());
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarTiposEntidadeGestor" -> db.query("gestor.listarTiposEntidadeGestorResultado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarMateriaisGestor" -> db.query("gestor.listarMateriaisGestorResultado");
      // Fatores de impacto por material, usados nas prévias do front (mesma fonte do cálculo).
      case "listarMateriaisImpacto" -> db.query("materiais.listarComFatores");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarPendentes" ->
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          obj(
              // Define nome do campo da lista de usuários.
              "usuarios",
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query("admin.listarPendentesUsuarios"),
              // Define nome do campo da lista de pontos.
              "pontos",
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query("admin.listarPendentesPontos"));
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarTodosPontos" -> db.query("admin.listarTodosPontosResultado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarGestoresHomologados" -> db.query("admin.listarGestoresHomologadosResultado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      // P7: com "pagina" na query, pagina e filtra no servidor; sem ela, mantém a lista completa.
      case "listarTodosUsuarios" ->
          r.query().containsKey("pagina")
              ? usuariosPaginados(r)
              : db.query("admin.listarTodosUsuariosResultado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarTiposEntidade" -> db.query("adminCategorias.listarTiposEntidadeResultado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarMateriais" -> db.query("adminCategorias.listarMateriaisResultado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarMeusFeedbacks" -> db.query("feedback.listarPorUsuario", user.id());
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "consultarMeuUsuario" ->
          // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
          // existentes.
          first(db.query("usuarios.buscarPerfil", user.id()), "Usuário não encontrado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "testarAcessoAdmin" -> obj("mensagem", "Acesso de administrador autorizado");
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "consultarMapa" -> mapa(r);
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "listarHistorico" -> historico(r);
      // Define o comportamento para operações sem um caso específico neste switch.
      default -> throw new IllegalArgumentException("Consulta desconhecida: " + op);
        // Fecha o bloco ou a lista de argumentos aberta acima.
    };
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** P7: usuários paginados com busca (nome, e-mail ou ID), perfil e status no servidor. */
  private Object usuariosPaginados(RequestDto r) {
    long[] pag = paginacao(r.query());
    String busca = trim(r.query().get("busca"));
    String perfil = trim(r.query().get("perfil")).toUpperCase(Locale.ROOT);
    String status = trim(r.query().get("status")).toUpperCase(Locale.ROOT);
    require(busca.length() <= 200, "A pesquisa deve ter no máximo 200 caracteres.");
    require(
        perfil.isEmpty()
            || perfil.equals("TODOS")
            || List.of("CIDADAO", "GESTOR", "ADMINISTRADOR").contains(perfil),
        "Perfil inválido.");
    require(
        status.isEmpty()
            || status.equals("TODOS")
            || List.of("PENDENTE", "HOMOLOGADO", "REJEITADO").contains(status),
        "Status inválido.");
    Object termo = busca.isEmpty() ? null : "%" + busca + "%";
    Object pf = perfil.isEmpty() || perfil.equals("TODOS") ? null : perfil;
    Object st = status.isEmpty() || status.equals("TODOS") ? null : status;
    long total =
        ((Number) db.query("admin.usuarios.total", termo, busca, pf, st).getFirst().get("total"))
            .longValue();
    var itens =
        db.query("admin.usuarios.pagina", termo, busca, pf, st, pag[1], (pag[0] - 1) * pag[1]);
    return obj(
        "usuarios", itens,
        "pagina", pag[0],
        "limite", pag[1],
        "total", total,
        "total_paginas", (long) Math.ceil(total / (double) pag[1]),
        "resumo", db.query("admin.usuarios.resumo").getFirst());
  }

  /** Valida ponto e tamanho do motivo e grava o autor autenticado em public.denuncia. */
  // Valida ponto e tamanho do motivo e grava o autor autenticado em public.denuncia.
  public Object feedback(RequestDto r, Usuario user) {
    // Declara e inicializa texto do feedback removendo espaços externos da entrada.
    String motivo = trim(r.field("motivo"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Aplica o auxiliar positiveId aos dados indicados, mantendo as conversões e seleções
        // existentes.
        positiveId(r.field("ponto_id")) && motivo.length() >= 10 && motivo.length() <= 2000,
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Informe um ponto válido e um feedback entre 10 e 2000 caracteres");
    // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
    return obj(
        // Define nome do campo de mensagem pública.
        "mensagem",
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Feedback enviado com sucesso",
        // Define nome do campo com o feedback gravado.
        "feedback",
        // Obtém a primeira linha ou gera o erro público de registro não encontrado.
        first(
            // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
            // interpolados.
            db.query("feedback.criar", user.id(), id(r.field("ponto_id")), motivo),
            // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
            // construção.
            "Ponto de coleta não encontrado"));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Busca um ponto público, valida suas coordenadas e constrói links; não verifica cobertura de
   * imagens.
   */
  // Busca um ponto público, valida suas coordenadas e constrói links; não verifica cobertura de
  // imagens.
  private Object mapa(RequestDto r) {
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(positiveId(r.params().get("id")), "ID do ponto inválido");
    // Reserva a variável para receber dados do ponto consultado ou alterado.
    var p =
        // Cria uma instância de LinkedHashMap com os argumentos seguintes.
        new LinkedHashMap<>(
            // Obtém a primeira linha ou gera o erro público de registro não encontrado.
            first(
                // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
                // interpolados.
                db.query("mapas.buscarPontoPublico", id(r.params().get("id"))),
                // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário
                // em construção.
                "Ponto de coleta não encontrado"));
    // Exige latitude e longitude dentro de seus intervalos antes de construir os links públicos.
    if (!coordenada(p.get("latitude"), 90) || !coordenada(p.get("longitude"), 180))
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new br.com.ecolog.exception.ApiException(
          // Devolve 422: o ponto existe, mas suas coordenadas não permitem gerar os links.
          422, "Ponto de coleta sem coordenadas válidas");
    // Declara e inicializa latitude (latitude) convertendo a entrada para número.
    double latitude = number(p.get("latitude")), longitude = number(p.get("longitude"));
    // Inclui ou atualiza o campo indicado no dicionário de resposta ou de auditoria.
    p.put("latitude", latitude);
    // Inclui ou atualiza o campo indicado no dicionário de resposta ou de auditoria.
    p.put("longitude", longitude);
    // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
    return obj(
        // Define nome do campo com o ponto retornado.
        "ponto",
        // Fornece dados do ponto consultado ou alterado.
        p,
        // Define nome do campo com as URLs públicas.
        "links",
        // Delega somente a construção das URLs ao cliente separado das regras de negócio.
        br.com.ecolog.integration.google.MapsUrlsClient.criarLinks(latitude, longitude),
        // Define nome do campo do panorama ou de seus metadados.
        "street_view",
        // Informa explicitamente que o servidor não consultou a existência de imagens no local.
        obj("disponibilidade", "NAO_VERIFICADA"));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Aceita valor numérico finito dentro do intervalo permitido para latitude ou longitude. */
  // Aceita valor numérico finito dentro do intervalo permitido para latitude ou longitude.
  private boolean coordenada(Object valor, double limite) {
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return (valor instanceof Number || valor instanceof String)
        // Rejeita coordenada informada somente como espaços.
        && !valor.toString().trim().isEmpty()
        // Exige que a coordenada convertida seja um número finito.
        && Double.isFinite(number(valor))
        // Confere o módulo da coordenada contra o limite: 90 para latitude ou 180 para longitude.
        && Math.abs(number(valor)) <= limite;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Valida perfil, pesquisa e paginação e consulta total e atividades administrativas. */
  // Valida perfil, pesquisa e paginação e consulta total e atividades administrativas.
  private Object historico(RequestDto r) {
    // Declara e inicializa perfil de acesso usado na verificação removendo espaços externos da
    // entrada.
    String perfil = trim(r.query().get("perfil")).toUpperCase(),
        // Atualiza texto da pesquisa com o resultado da expressão à direita.
        busca = trim(r.query().get("busca"));
    // Declara e inicializa número da página solicitado convertendo a entrada para número.
    double pagina = number(or(r.query().get("pagina"), 1)),
        // Atualiza quantidade máxima de registros por página com o resultado da expressão à
        // direita.
        limite = number(or(r.query().get("limite"), 20));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Restringe a pesquisa do histórico aos perfis administrativo e gestor.
        List.of("ADMINISTRADOR", "GESTOR").contains(perfil),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Informe o perfil ADMINISTRADOR ou GESTOR.");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Exige página inteira, positiva e dentro da faixa numérica segura do contrato.
        pagina >= 1 && pagina <= 9007199254740991d && pagina == Math.floor(pagina),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Página inválida.");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Exige tamanho de página inteiro entre 1 e 100 registros.
        limite >= 1 && limite <= 100 && limite == Math.floor(limite),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "O limite deve estar entre 1 e 100.");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(busca.length() <= 200, "A pesquisa deve ter no máximo 200 caracteres.");
    // Declara e inicializa variante da consulta com ou sem busca.
    String filtro = busca.isEmpty() ? "semBusca" : "comBusca";
    // Declara e inicializa parâmetros posicionais da consulta ou do caminho indicado pelo contexto
    // construindo o objeto ou coleção indicado.
    var params = new ArrayList<Object>();
    // Acrescenta os valores à coleção mantendo a ordem requerida pelo fluxo.
    params.add(perfil);
    // Usa curingas de pesquisa SQL no valor vinculado; o texto continua separado da instrução SQL.
    if (!busca.isEmpty()) params.add("%" + busca + "%");
    // Reserva a variável para receber quantidade total usada na paginação.
    long total =
        // Consulta a contagem do histórico com os mesmos filtros da página e obtém o campo total.
        ((Number) db.query("historico.total." + filtro, params.toArray()).getFirst().get("total"))
            // Converte a contagem ou identificador para inteiro long.
            .longValue();
    // Acrescenta os valores à coleção mantendo a ordem requerida pelo fluxo.
    params.add((int) limite);
    // Acrescenta os valores à coleção mantendo a ordem requerida pelo fluxo.
    params.add((long) ((pagina - 1) * limite));
    // Declara e inicializa linhas retornadas pela consulta obtido pela consulta parametrizada
    // indicada.
    var rows = db.query("historico.listar." + filtro, params.toArray());
    // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
    return obj(
        // Define nome do campo do perfil consultado.
        "perfil",
        // Fornece perfil de acesso usado na verificação.
        perfil,
        // Define nome do campo da página atual.
        "pagina",
        // Converte a página validada para inteiro no contrato da resposta.
        (long) pagina,
        // Define nome do campo da quantidade por página.
        "limite",
        // Converte o tamanho validado da página para inteiro na resposta.
        (long) limite,
        // Define nome do campo do total de registros.
        "total",
        // Fornece quantidade total usada na paginação.
        total,
        // Define nome do campo da quantidade de páginas.
        "total_paginas",
        // Calcula o número de páginas arredondando a divisão para cima; cast produz um inteiro
        // long.
        (long) Math.ceil(total / limite),
        // Define nome do campo da lista de atividades.
        "atividades",
        // Fornece linhas retornadas pela consulta.
        rows);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
