// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.service;

// Importa auxiliares de validação, conversão e montagem de respostas.
import static br.com.ecolog.service.Values.*;

// Importa RequestDto. DTO (Data Transfer Object) de entrada: transporta corpo JSON, parâmetros do
// caminho e filtros sem depender de HTTP no Service.
import br.com.ecolog.dto.RequestDto;
// Importa ApiException. Exceção esperada da aplicação: associa status HTTP a uma mensagem e a dados
// públicos de erro.
import br.com.ecolog.exception.ApiException;
// Importa Usuario. Model do contexto autenticado: representa os dados do usuário consultado, sem
// criar ou alterar tabelas.
import br.com.ecolog.model.Usuario;
// Importa EcologRepository. Repository (persistência): centraliza SQL parametrizado, conversão de
// resultados e transações JDBC.
import br.com.ecolog.repository.EcologRepository;
// Importa tipos de data, hora, fuso e instante.
import java.time.*;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;
// Importa a consulta às propriedades do ambiente Spring.
import org.springframework.core.env.Environment;
// Importa a anotação que registra um Service no Spring.
import org.springframework.stereotype.Service;

// Registra a classe de regras como componente gerenciado e injetável pelo Spring.
@Service
/**
 * Regras de agendamento: controla datas, propriedade, transições de status, auditoria e integração
 * do RF06 existente.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class AgendamentoService {
  // Guarda Repository que executa a persistência; final impede trocar a referência após a
  // construção.
  private final EcologRepository db;
  // Guarda Service de auditoria na transação; final impede trocar a referência após a construção.
  private final AuditoriaService audit;
  // Guarda acesso às configurações do ambiente Spring; final impede trocar a referência após a
  // construção.
  private final Environment env;
  // Guarda Service do cálculo RF06 existente; final impede trocar a referência após a construção.
  private final ImpactoCalculoService calculo;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public AgendamentoService(
      // Recebe persistência, auditoria, configuração e RF06 para compor a operação sem acoplá-la ao
      // HTTP.
      EcologRepository db, AuditoriaService audit, Environment env, ImpactoCalculoService calculo) {
    // Guarda no objeto Repository que executa a persistência recebido pelo construtor.
    this.db = db;
    // Guarda no objeto Service de auditoria na transação recebido pelo construtor.
    this.audit = audit;
    // Guarda no objeto acesso às configurações do ambiente Spring recebido pelo construtor.
    this.env = env;
    // Guarda no objeto Service do cálculo RF06 existente recebido pelo construtor.
    this.calculo = calculo;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Seleciona a operação de agendamento e respeita o perfil do usuário autenticado. */
  // Seleciona a operação de agendamento e respeita o perfil do usuário autenticado.
  public Object execute(String op, RequestDto r, Usuario u) {
    // Seleciona o fluxo pelo nome interno da operação; switch retorna o resultado do caso
    // escolhido.
    return switch (op) {
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      // P6: o administrador pode pedir a listagem paginada com ?pagina=.
      case "listarMeusAgendamentos" ->
          u.perfil().equals("ADMINISTRADOR") && r.query().containsKey("pagina")
              ? listarPaginado(r)
              :
          // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
          // interpolados.
          db.query(
              // Seleciona a listagem SQL compatível com as permissões do perfil autenticado.
              "agendamentos.listar." + u.perfil(),
              // Administrador consulta todos sem filtro de autor; demais perfis vinculam seu ID
              // autenticado.
              u.perfil().equals("ADMINISTRADOR") ? new Object[] {} : new Object[] {u.id()});
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "criarAgendamento" -> criar(r, u);
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "editarAgendamento" -> editar(r, u);
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "cancelarAgendamento", "excluirAgendamento" -> remover(op, r, u);
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "atualizarStatusAgendamento" -> status(r, u);
      // Recusa pelo gestor do ponto, com justificativa gravada na auditoria (AG10/G2).
      case "recusarAgendamento" -> recusar(r, u);
      // Sugestão de nova data pelo gestor e resposta do cidadão (AG9).
      case "sugerirReagendamento" -> sugerir(r, u);
      case "aceitarSugestaoReagendamento" -> responderSugestao(r, u, true);
      case "recusarSugestaoReagendamento" -> responderSugestao(r, u, false);
      // Define o comportamento para operações sem um caso específico neste switch.
      default -> throw new IllegalArgumentException(op);
        // Fecha o bloco ou a lista de argumentos aberta acima.
    };
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Valida e cria um agendamento futuro para um ponto e categoria permitidos. */
  // Valida e cria um agendamento futuro para um ponto e categoria permitidos.
  private Object criar(RequestDto r, Usuario u) {
    // Declara e inicializa data/hora do agendamento extraído do corpo recebido no DTO.
    var data = date(r.field("data_hora"));
    // Declara e inicializa tipo de operação ou entidade escolhido pelo fluxo extraído do corpo
    // recebido no DTO.
    String tipo = text(r.field("tipo"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Aplica o auxiliar positiveId aos dados indicados, mantendo as conversões e seleções
        // existentes.
        positiveId(r.field("ponto_id"))
            // Exige um ID de categoria numérico, inteiro e positivo.
            && positiveId(r.field("categoria_id"))
            // Exige que o conversor tenha reconhecido uma data/hora válida.
            && data != null
            // Exige agendamento futuro em relação ao instante atual do servidor.
            && data.isAfter(Instant.now())
            // Aceita somente os dois tipos de agendamento previstos pelo contrato.
            && List.of("ENTREGA", "RECOLHIMENTO").contains(tipo),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Dados do agendamento inválidos");
    // Extrai os IDs positivos do ponto e da categoria para validar a associação antes de agendar.
    long ponto = id(r.field("ponto_id")), cat = id(r.field("categoria_id"));
    return db.transaction(
        () -> {
          // Trava a linha do ponto (FOR UPDATE): pedidos simultâneos para o mesmo horário ficam
          // em fila e o segundo encontra o conflito (AG15).
          first(
              db.query("agendamentos.criarAgendamentoPonto", ponto),
              "Ponto de coleta não encontrado ou não homologado");
          // Rejeita categoria que o ponto não recebe.
          require(
              !db.query("agendamentos.criarAgendamentoCategoria", ponto, cat).isEmpty(),
              "Esse ponto não recebe a categoria informada");
          // Rejeita horário já reservado por outro agendamento ativo.
          exigirHorarioLivre(ponto, data, 0);
          return envelope(
              "Agendamento criado com sucesso",
              "agendamento",
              db.query(
                  "agendamentos.criarAgendamentoResultado", u.id(), ponto, cat, data, tipo));
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Valida propriedade e situação do agendamento antes de atualizar os campos permitidos. */
  // Valida propriedade e situação do agendamento antes de atualizar os campos permitidos.
  private Object editar(RequestDto r, Usuario u) {
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(positiveId(r.params().get("id")), "ID de agendamento inválido.");
    // Declara e inicializa identificador do registro alvo.
    long id = id(r.params().get("id"));
    // Reserva a variável para receber agendamento consultado para a operação.
    var ag =
        // Obtém a primeira linha ou gera o erro público de registro não encontrado.
        first(
            // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
            // interpolados.
            db.query("agendamentos.editarAgendamentoAgendamentoExistente", id, u.id()),
            // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
            // construção.
            "Agendamento não encontrado ou não pertence a você.");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Impede edição de agendamento concluído ou cancelado.
        !List.of("CONCLUIDO", "CANCELADO").contains(ag.get("status")),
        // Monta o texto com os dados indicados, preservando a descrição ou mensagem do contrato.
        "Não é possível editar um agendamento com status " + ag.get("status") + ".");
    // Declara e inicializa data/hora do agendamento extraído do corpo recebido no DTO.
    var data = truth(r.field("data_hora")) ? date(r.field("data_hora")) : date(ag.get("data_hora"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Quando uma nova data foi fornecida, exige uma data válida e posterior ao instante atual.
        !truth(r.field("data_hora")) || (data != null && data.isAfter(Instant.now())),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "A nova data/hora deve ser futura e válida.");
    // Reserva a variável para receber linhas retornadas pela consulta.
    // Ao trocar a data, o novo horário também não pode estar reservado (AG15).
    if (truth(r.field("data_hora"))) exigirHorarioLivre(id(ag.get("ponto_id")), data, id);
    var rows =
        // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
        // interpolados.
        db.query(
            // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
            // construção.
            "agendamentos.editarAgendamentoResultado",
            // Fornece data/hora do agendamento.
            data,
            // Aplica o auxiliar or aos dados indicados, mantendo as conversões e seleções
            // existentes.
            or(r.field("tipo"), ag.get("tipo")),
            // Aplica o auxiliar or aos dados indicados, mantendo as conversões e seleções
            // existentes.
            or(r.field("categoria_id"), ag.get("categoria_id")),
            // Fornece identificador do registro alvo.
            id,
            // Fornece o ID do usuário autenticado para restringir autor ou proprietário da
            // operação.
            u.id());
    // Monta mensagem e registro opcionais conforme as linhas efetivamente retornadas.
    return envelope("Agendamento atualizado com sucesso!", "agendamento", rows);
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Cancela ou exclui somente o agendamento pertencente ao cidadão autenticado. */
  // Cancela ou exclui somente o agendamento pertencente ao cidadão autenticado.
  private Object remover(String op, RequestDto r, Usuario u) {
    // Declara e inicializa indicador que distingue cancelamento de exclusão.
    boolean cancelar = op.equals("cancelarAgendamento");
    // Declara e inicializa linhas retornadas pela consulta obtido pela consulta parametrizada
    // indicada.
    var rows = db.query("agendamentos." + op + "Resultado", id(r.params().get("id")), u.id());
    // Obtém a primeira linha ou gera o erro público de registro não encontrado.
    first(
        // Fornece linhas retornadas pela consulta.
        rows,
        // Fornece indicador que distingue cancelamento de exclusão.
        cancelar
            // Escolhe este valor quando a condição anterior ao operador ternário ? é verdadeira.
            ? "Agendamento não encontrado ou não pode ser cancelado"
            // Escolhe esta alternativa quando a condição do operador ternário é falsa.
            : "Agendamento não encontrado ou permissão negada.");
    // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
    return cancelar
        // Escolhe este valor quando a condição anterior ao operador ternário ? é verdadeira.
        ? obj("mensagem", "Agendamento cancelado com sucesso", "agendamento", rows.getFirst())
        // Escolhe esta alternativa quando a condição do operador ternário é falsa.
        : obj("mensagem", "Agendamento excluído com sucesso.");
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Valida a transição de status e coordena atualização, histórico e impacto na mesma transação.
   */
  // Valida a transição de status e coordena atualização, histórico e impacto na mesma transação.
  private Object status(RequestDto r, Usuario u) {
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(positiveId(r.params().get("id")), "ID de agendamento inválido.");
    // Declara e inicializa identificador do registro alvo.
    long id = id(r.params().get("id"));
    // Declara e inicializa status solicitado para o agendamento extraído do corpo recebido no DTO.
    String novo = text(r.field("status"));
    // Declara e inicializa indicador de reversão administrativa extraído do corpo recebido no DTO.
    boolean reverter = Boolean.TRUE.equals(r.field("reverter"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Restringe o status solicitado às situações previstas para esse fluxo de aprovação e
        // conclusão.
        List.of("PENDENTE", "APROVADO", "CONCLUIDO").contains(novo)
            // Permite omitir reverter; se a chave existir no corpo, exige booleano
            // verdadeiro/falso, não texto.
            && (!r.body().containsKey("reverter") || r.field("reverter") instanceof Boolean),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Dados inválidos.");
    // Restringe reversões de status ao administrador autenticado.
    if (reverter && !u.perfil().equals("ADMINISTRADOR"))
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new ApiException(403, "Somente o administrador pode reverter uma doação.");
    // Reserva a variável para receber status exigido antes da transição.
    String anterior =
        // Fornece indicador de reversão administrativa.
        reverter
            // Escolhe este valor quando a condição anterior ao operador ternário ? é verdadeira.
            ? (novo.equals("PENDENTE") ? "APROVADO" : novo.equals("APROVADO") ? "CONCLUIDO" : "")
            // Escolhe esta alternativa quando a condição do operador ternário é falsa.
            : (novo.equals("APROVADO") ? "PENDENTE" : novo.equals("CONCLUIDO") ? "APROVADO" : "");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Exige que a combinação de status e reversão tenha produzido uma transição permitida.
        !anterior.isEmpty(),
        // Diferencia a mensagem de reversão inválida da mensagem de avanço de status inválido.
        reverter ? "Reversão de status não permitida." : "Transição de status não permitida.");
    // Declara e inicializa indicador de ativação do cálculo automático.
    boolean impacto = env.getProperty("IMPACTO_AUTOMATICO_ENABLED", "false").equals("true");
    // Reserva o peso opcional; Double aceita null quando essa transição não exige o RF06.
    Double peso =
        // Só lê peso para uma conclusão com RF06 habilitado; demais transições usam null.
        impacto && !reverter && novo.equals("CONCLUIDO") ? number(r.field("peso_kg")) : null;
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Quando o peso não é exigido nesta transição, permite seguir sem validar um valor de
        // conclusão.
        peso == null
            // Se peso foi exigido, aceita somente Number ou String antes das verificações de faixa.
            || ((r.field("peso_kg") instanceof Number || r.field("peso_kg") instanceof String)
                // Rejeita peso infinito ou NaN na conclusão de uma doação.
                && Double.isFinite(peso)
                // Impede conclusão com peso zero ou negativo quando o RF06 está ativo.
                && peso > 0
                // Mantém o limite superior de 100000 kg estabelecido para concluir o agendamento.
                && peso <= 100000
                // Evita peso que se tornaria zero após o arredondamento RF06 a três casas.
                && ImpactoCalculoService.arredondar(peso, 3) > 0),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Informe o peso do material em kg (maior que zero) para concluir");
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Reserva a variável para receber linhas da consulta do responsável na transação.
          var responsaveis =
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query("agendamentos.atualizarStatusAgendamentoUsuarioResultado", u.id());
          // Detecta que o responsável não foi localizado na consulta transacional.
          if (responsaveis.isEmpty())
            // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
            // provocar rollback.
            throw new ApiException(403, "Usuário responsável não encontrado.");
          // Declara e inicializa dados do responsável consultado no banco.
          var responsavel = responsaveis.getFirst();
          // Confere novamente na transação se o perfil do responsável coincide com o contexto
          // autenticado.
          if (!u.perfil().equals(responsavel.get("tipo_perfil")))
            // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
            // provocar rollback.
            throw new ApiException(403, "Perfil do usuário incompatível.");
          // Declara e inicializa parâmetros posicionais da consulta ou do caminho indicado pelo
          // contexto construindo o objeto ou coleção indicado.
          var params = new ArrayList<Object>(Arrays.asList(novo, id, anterior, u.perfil(), u.id()));
          // Somente com RF06 ativo acrescenta o parâmetro de peso, arredondado a três casas quando
          // exigido.
          if (impacto) params.add(peso == null ? null : ImpactoCalculoService.arredondar(peso, 3));
          // Reserva a variável para receber agendamento consultado para a operação.
          var ag =
              // Obtém a primeira linha ou gera o erro público de registro não encontrado.
              first(
                  // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
                  // interpolados.
                  db.query(
                      // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou
                      // cenário em construção.
                      "agendamentos.atualizarStatusAgendamentoResultado."
                          // Acrescenta esta parte à expressão anterior; em textos, + realiza
                          // concatenação.
                          + (impacto ? "comPeso" : "semPeso"),
                      // Converte os parâmetros ordenados em argumentos variáveis da consulta de
                      // atualização de status.
                      params.toArray()),
                  // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário
                  // em construção.
                  "Agendamento não encontrado, sem permissão ou status incompatível");
          // Reserva a variável para receber código da ação de auditoria.
          String acao =
              // Fornece indicador de reversão administrativa.
              reverter
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? (novo.equals("PENDENTE") ? "REVERTER_APROVACAO" : "REVERTER_CONCLUSAO")
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : (novo.equals("APROVADO") ? "APROVAR_DOACAO" : "CONCLUIR_DOACAO");
          // Reserva a variável para receber descrição legível da atividade.
          String descricao =
              // Fornece indicador de reversão administrativa.
              reverter
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? (novo.equals("PENDENTE") ? "Aprovação" : "Conclusão")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + " da doação #"
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + id
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + " desfeita."
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : "Doação #" + id + (novo.equals("APROVADO") ? " aprovada." : " concluída.");
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrarComResponsavel(
              // Fornece usuário obtido da autenticação.
              u,
              // Fornece dados do responsável consultado no banco.
              responsavel,
              // Fornece código da ação de auditoria.
              acao,
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "AGENDAMENTO",
              // Fornece identificador do registro alvo.
              id,
              // Fornece descrição legível da atividade.
              descricao,
              // Registra no histórico o status anterior e o ponto associado ao agendamento.
              obj("status", anterior, "ponto_id", ag.get("ponto_id")),
              // Registra no histórico o status posterior à transição para o mesmo ponto.
              obj("status", novo, "ponto_id", ag.get("ponto_id")));
          // Executa gravação ou remoção de impacto somente quando a configuração RF06 está
          // habilitada.
          if (impacto) {
            // Ao desfazer uma conclusão com RF06 ativo, remove o impacto exclusivamente desse
            // agendamento.
            if (reverter && anterior.equals("CONCLUIDO")) calculo.remover(id);
            // Confere outra condição quando a alternativa anterior não foi escolhida.
            else if (novo.equals("CONCLUIDO")) calculo.registrar(id);
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          return obj(
              // Define nome do campo de mensagem pública.
              "mensagem",
              // Escolhe a mensagem pública de sucesso conforme o fluxo tenha revertido ou avançado
              // o status.
              reverter ? "Status revertido com sucesso" : "Status atualizado com sucesso",
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "agendamento",
              // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
              // existentes.
              select(ag, "id", "status"));
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.

  /**
   * AG15: impede dois agendamentos ativos (PENDENTE ou APROVADO) no mesmo ponto e horário. O
   * agendamento informado em "ignorar" (edição/reagendamento) não conta como conflito.
   */
  private void exigirHorarioLivre(long ponto, Instant data, long ignorar) {
    if (!db.query("agendamentos.conflitoHorario", ponto, data, ignorar).isEmpty())
      throw new ApiException(
          409, "Este horário já está reservado neste ponto de coleta. Escolha outro horário.");
  }

  /**
   * P6: listagem paginada de doações para o administrador, com filtros no servidor. Sem o
   * parâmetro "pagina" a rota mantém o formato antigo (lista completa).
   */
  private Object listarPaginado(RequestDto r) {
    long[] pag = paginacao(r.query());
    String status = trim(r.query().get("status")).toUpperCase(Locale.ROOT);
    require(
        status.isEmpty()
            || status.equals("TODOS")
            || List.of("PENDENTE", "APROVADO", "CONCLUIDO", "CANCELADO").contains(status),
        "Status inválido.");
    String busca = trim(r.query().get("busca"));
    require(busca.length() <= 200, "A pesquisa deve ter no máximo 200 caracteres.");
    Object st = status.isEmpty() || status.equals("TODOS") ? null : status;
    Object termo = busca.isEmpty() ? null : "%" + busca + "%";
    long total =
        ((Number) db.query("agendamentos.admin.total", st, termo, busca).getFirst().get("total"))
            .longValue();
    var itens =
        db.query("agendamentos.admin.pagina", st, termo, busca, pag[1], (pag[0] - 1) * pag[1]);
    return obj(
        "agendamentos", itens,
        "pagina", pag[0],
        "limite", pag[1],
        "total", total,
        "total_paginas", (long) Math.ceil(total / (double) pag[1]),
        "totais", db.query("agendamentos.admin.totais").getFirst());
  }

  /** Ações de auditoria que guardam o estado da sugestão de nova data e da recusa. */
  static final List<String> ACOES_REAGENDAMENTO =
      List.of("SUGERIR_REAGENDAMENTO", "ACEITAR_SUGESTAO", "RECUSAR_SUGESTAO", "RECUSAR_DOACAO");

  /**
   * Busca e trava o agendamento de um ponto administrado pelo usuário (o administrador acessa
   * todos). Agendamento de outro gestor gera 404, sem revelar que ele existe.
   */
  private Map<String, Object> agendamentoDoGestor(RequestDto r, Usuario u) {
    require(positiveId(r.params().get("id")), "ID de agendamento inválido.");
    return first(
        db.query(
            "agendamentos.buscarDoGestor", id(r.params().get("id")), u.perfil(), u.id()),
        "Agendamento não encontrado ou não pertence aos seus pontos de coleta.");
  }

  /** Lê e valida um texto obrigatório de 10 a 500 caracteres (justificativa ou motivo). */
  private static String justificativa(Object valor, String rotulo) {
    String texto = trim(valor);
    require(
        texto.length() >= 10 && texto.length() <= 500,
        "Informe " + rotulo + " com 10 a 500 caracteres.");
    return texto;
  }

  /** Recusa: PENDENTE ou APROVADO passa a CANCELADO, com justificativa obrigatória. */
  private Object recusar(RequestDto r, Usuario u) {
    String motivo = justificativa(or(r.field("justificativa"), r.field("motivo")), "a justificativa");
    return db.transaction(
        () -> {
          var ag = agendamentoDoGestor(r, u);
          long id = ((Number) ag.get("id")).longValue();
          String anterior = text(ag.get("status"));
          if (!List.of("PENDENTE", "APROVADO").contains(anterior))
            throw new ApiException(
                409, "Só é possível recusar agendamentos pendentes ou aprovados.");
          var rows = db.query("agendamentos.recusarResultado", id);
          first(rows, "Agendamento não encontrado.");
          audit.registrar(
              u,
              "RECUSAR_DOACAO",
              "AGENDAMENTO",
              id,
              "Doação #" + id + " recusada.",
              obj("status", anterior, "ponto_id", ag.get("ponto_id")),
              obj("status", "CANCELADO", "ponto_id", ag.get("ponto_id"), "justificativa", motivo));
          return obj(
              "mensagem",
              "Agendamento recusado e justificativa registrada.",
              "agendamento",
              obj("id", id, "status", "CANCELADO", "motivo_recusa", motivo));
        });
  }

  /** Sugestão de nova data: não altera o agendamento até o cidadão aceitar. */
  private Object sugerir(RequestDto r, Usuario u) {
    Instant data = date(r.field("data_hora_sugerida"));
    require(
        data != null && data.isAfter(Instant.now()),
        "Informe uma nova data e hora futuras e válidas.");
    String motivo = justificativa(r.field("motivo"), "o motivo da alteração");
    return db.transaction(
        () -> {
          var ag = agendamentoDoGestor(r, u);
          long id = ((Number) ag.get("id")).longValue();
          if (!List.of("PENDENTE", "APROVADO").contains(text(ag.get("status"))))
            throw new ApiException(
                409, "Só é possível sugerir nova data para agendamentos pendentes ou aprovados.");
          exigirHorarioLivre(id(ag.get("ponto_id")), data, id);
          String sugerida = data.toString();
          audit.registrar(
              u,
              "SUGERIR_REAGENDAMENTO",
              "AGENDAMENTO",
              id,
              "Nova data sugerida para a doação #" + id + ".",
              obj("data_hora", ag.get("data_hora")),
              obj("data_hora_sugerida", sugerida, "motivo", motivo));
          return obj(
              "mensagem",
              "Sugestão de nova data enviada ao doador.",
              "agendamento",
              obj("id", id, "status", ag.get("status"), "data_hora_sugerida", sugerida));
        });
  }

  /**
   * Resposta do cidadão à sugestão em aberto. Aceitar troca a data pela sugerida (lida da
   * auditoria, não do corpo); recusar mantém a data original. As duas ações ficam registradas.
   */
  private Object responderSugestao(RequestDto r, Usuario u, boolean aceitar) {
    require(positiveId(r.params().get("id")), "ID de agendamento inválido.");
    long id = id(r.params().get("id"));
    return db.transaction(
        () -> {
          var ag =
              first(
                  db.query("agendamentos.editarAgendamentoAgendamentoExistente", id, u.id()),
                  "Agendamento não encontrado ou não pertence a você.");
          var ultima = db.query("agendamentos.ultimaAcaoReagendamento", String.valueOf(id));
          @SuppressWarnings("unchecked")
          Map<String, Object> dados =
              ultima.isEmpty() || !(ultima.getFirst().get("dados_novos") instanceof Map<?, ?> m)
                  ? Map.of()
                  : (Map<String, Object>) m;
          boolean aberta =
              !ultima.isEmpty()
                  && "SUGERIR_REAGENDAMENTO".equals(ultima.getFirst().get("acao"))
                  && List.of("PENDENTE", "APROVADO").contains(text(ag.get("status")));
          if (!aberta)
            throw new ApiException(409, "Não há sugestão de nova data pendente para este agendamento.");
          Instant sugerida = date(dados.get("data_hora_sugerida"));
          Map<String, Object> resultado;
          if (aceitar) {
            if (sugerida == null || !sugerida.isAfter(Instant.now()))
              throw new ApiException(
                  409, "A data sugerida já passou. Peça uma nova data ao ponto de coleta.");
            exigirHorarioLivre(id(ag.get("ponto_id")), sugerida, id);
            var rows = db.query("agendamentos.aceitarSugestaoResultado", sugerida, id, u.id());
            resultado = first(rows, "Agendamento não encontrado.");
          } else {
            resultado = obj("id", id, "status", ag.get("status"), "data_hora", ag.get("data_hora"));
          }
          audit.registrar(
              u,
              aceitar ? "ACEITAR_SUGESTAO" : "RECUSAR_SUGESTAO",
              "AGENDAMENTO",
              id,
              "Nova data da doação #" + id + (aceitar ? " aceita." : " recusada."),
              obj("data_hora", ag.get("data_hora")),
              aceitar ? obj("data_hora", sugerida.toString()) : obj("data_hora", ag.get("data_hora")));
          return obj(
              "mensagem",
              aceitar ? "Nova data confirmada." : "Sugestão recusada; a data original foi mantida.",
              "agendamento",
              resultado);
        });
  }
}
