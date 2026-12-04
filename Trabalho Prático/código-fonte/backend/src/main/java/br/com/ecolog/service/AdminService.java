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
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;
// Importa a anotação que registra um Service no Spring.
import org.springframework.stereotype.Service;

// Registra a classe de regras como componente gerenciado e injetável pelo Spring.
@Service
/**
 * Regras administrativas: homologa cadastros e mantém usuários, pontos e catálogos com auditoria
 * transacional.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class AdminService {
  // Guarda Repository que executa a persistência; final impede trocar a referência após a
  // construção.
  private final EcologRepository db;
  // Guarda Service de auditoria na transação; final impede trocar a referência após a construção.
  private final AuditoriaService audit;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public AdminService(EcologRepository db, AuditoriaService audit) {
    // Guarda no objeto Repository que executa a persistência recebido pelo construtor.
    this.db = db;
    // Guarda no objeto Service de auditoria na transação recebido pelo construtor.
    this.audit = audit;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Seleciona a operação administrativa de homologação, usuário, ponto ou catálogo. */
  // Seleciona a operação administrativa de homologação, usuário, ponto ou catálogo.
  public Object execute(String op, RequestDto r, Usuario u) {
    // Seleciona o fluxo pelo nome interno da operação; switch retorna o resultado do caso
    // escolhido.
    return switch (op) {
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "homologarUsuario", "homologarPonto", "reverterRejeicaoUsuario" -> homologar(op, r, u);
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "editarUsuarioAdmin" -> editarUsuario(r, u);
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "excluirUsuarioAdmin" -> excluirUsuario(r, u);
      // Trata a operação indicada neste caso e escolhe sua validação, consulta ou Service
      // correspondente.
      case "excluirPontoAdmin" -> excluirPonto(r, u);
      // Define o comportamento para operações sem um caso específico neste switch.
      default -> catalogo(op, r, u);
        // Fecha o bloco ou a lista de argumentos aberta acima.
    };
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Homologa, rejeita ou reverte rejeição, validando alvo e mantendo registro de auditoria. */
  // Homologa, rejeita ou reverte rejeição, validando alvo e mantendo registro de auditoria.
  private Object homologar(String op, RequestDto r, Usuario u) {
    // Declara e inicializa identificador do registro alvo.
    long id = id(r.params().get("id"));
    // Declara e inicializa usuario (usuario).
    boolean usuario = !op.equals("homologarPonto"), reverter = op.equals("reverterRejeicaoUsuario");
    // Declara e inicializa status HTTP ou situação de negócio indicada pelo contexto extraído do
    // corpo recebido no DTO.
    String status = text(r.field("status"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(reverter || List.of("HOMOLOGADO", "REJEITADO").contains(status), "Dados inválidos");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Bloqueia a rejeição da própria conta, mantendo a exceção prevista para o fluxo de
        // reversão.
        reverter || id != u.id() || !status.equals("REJEITADO"),
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Não é permitido rejeitar o próprio usuário");
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Reserva a variável para receber registro retornado pela consulta.
          var row =
              // Obtém a primeira linha ou gera o erro público de registro não encontrado.
              first(
                  // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
                  // interpolados.
                  db.query(
                      // Compõe a chave SQL da homologação ou reversão selecionada internamente.
                      "admin." + op + "Resultado",
                      // Reversão usa apenas ID; homologação ou rejeição recebe o novo status
                      // seguido do ID.
                      reverter ? new Object[] {id} : new Object[] {status, id}),
                  // Fornece usuario como valor desta chamada ou expressão.
                  usuario
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? (reverter
                          // Escolhe este valor quando a condição anterior ao operador ternário ? é
                          // verdadeira.
                          ? "Usuário rejeitado não encontrado."
                          // Escolhe esta alternativa quando a condição do operador ternário é
                          // falsa.
                          : "Usuário pendente não encontrado")
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Ponto pendente não encontrado ou gestor não homologado");
          // Reserva a variável para receber código da ação de auditoria.
          String acao =
              // Fornece indicador de reversão administrativa.
              reverter
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? "REVERTER_REJEICAO_USUARIO"
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : (status.equals("HOMOLOGADO") ? "HOMOLOGAR_" : "REJEITAR_")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + (usuario ? "USUARIO" : "PONTO");
          // Declara e inicializa estado anterior para a auditoria.
          var antes = select(row, "nome", usuario ? "tipo_perfil" : "gestor_id");
          // Inclui ou atualiza o campo indicado no dicionário de resposta ou de auditoria.
          antes.put("status_homologacao", reverter ? "REJEITADO" : "PENDENTE");
          // Declara e inicializa estado novo para a auditoria ou resposta.
          var depois = select(row, "nome", usuario ? "tipo_perfil" : "gestor_id");
          // Inclui ou atualiza o campo indicado no dicionário de resposta ou de auditoria.
          depois.put("status_homologacao", reverter ? "PENDENTE" : status);
          // Reserva a variável para receber descrição legível da atividade.
          String descricao =
              // Fornece indicador de reversão administrativa.
              reverter
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? "Rejeição do usuário "
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + row.get("nome")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + " (#"
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + id
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + ") desfeita. Usuário voltou para Pendente."
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : (usuario ? "Usuário " : "Ponto de coleta ")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + row.get("nome")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + " (#"
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + id
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + ") "
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + (status.equals("HOMOLOGADO") ? "homologado." : "rejeitado.");
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrar(
              // Fornece responsável autenticado, entidade e estados completos ao registro de
              // histórico.
              u, acao, usuario ? "USUARIO" : "PONTO_COLETA", id, descricao, antes, depois);
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          return obj(
              // Define nome do campo de mensagem pública.
              "mensagem",
              // Fornece indicador de reversão administrativa.
              reverter
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? "Rejeição revertida com sucesso."
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : usuario
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? "Homologação do usuário atualizada"
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Homologação do ponto atualizada",
              // Escolhe a chave de resposta conforme o alvo seja um usuário ou ponto de coleta.
              usuario ? "usuario" : "ponto",
              // Retorna o usuário ou restringe os campos públicos do ponto ao formato contratado.
              usuario ? row : select(row, "id", "nome", "status_homologacao"));
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Atualiza somente nome e e-mail e registra os dados anteriores e novos. */
  // Atualiza somente nome e e-mail e registra os dados anteriores e novos.
  private Object editarUsuario(RequestDto r, Usuario u) {
    // Declara e inicializa identificador do registro alvo.
    long id = id(r.params().get("id"));
    // Declara e inicializa nome normalizado do cadastro removendo espaços externos da entrada.
    String nome = trim(r.field("nome")), email = trim(r.field("email"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(!nome.isEmpty() && !email.isEmpty(), "Informe o nome e o e-mail do usuário.");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"), "Informe um e-mail válido.");
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Reserva a variável para receber estado anterior para a auditoria.
          var antes =
              // Obtém a primeira linha ou gera o erro público de registro não encontrado.
              first(
                  // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
                  // interpolados.
                  db.query("adminUsuarios.editarUsuarioAdminUsuarioExistente", id),
                  // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário
                  // em construção.
                  "Usuário não encontrado.");
          // Reserva a variável para receber registro retornado pela consulta.
          var row =
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query("adminUsuarios.editarUsuarioAdminResultado", nome, email, id).getFirst();
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrar(
              // Fornece usuário obtido da autenticação.
              u,
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "EDITAR_USUARIO",
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "USUARIO",
              // Fornece identificador do registro alvo.
              id,
              // Monta o texto com os dados indicados, preservando a descrição ou mensagem do
              // contrato.
              "Usuário " + row.get("nome") + " (#" + id + ") editado.",
              // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
              // existentes.
              select(antes, "nome", "email", "tipo_perfil", "status_homologacao"),
              // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
              // existentes.
              select(row, "nome", "email", "tipo_perfil", "status_homologacao"));
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          return obj("mensagem", "Usuário atualizado com sucesso.", "usuario", row);
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Impede autoexclusão e exclusão com vínculos antes de remover o usuário e registrar a ação. */
  // Impede autoexclusão e exclusão com vínculos antes de remover o usuário e registrar a ação.
  private Object excluirUsuario(RequestDto r, Usuario u) {
    // Declara e inicializa identificador do registro alvo.
    long id = id(r.params().get("id"));
    // Impede que o administrador apague sua própria conta por este endpoint.
    if (id == u.id()) throw new ApiException(403, "Você não pode excluir sua própria conta.");
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Reserva a variável para receber registro retornado pela consulta.
          var row =
              // Obtém a primeira linha ou gera o erro público de registro não encontrado.
              first(
                  // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
                  // interpolados.
                  db.query("adminUsuarios.excluirUsuarioAdminResultadoUsuario", id),
                  // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário
                  // em construção.
                  "Usuário não encontrado.");
          // Verifica pontos vinculados ao usuário antes de permitir exclusão.
          if (!db.query("adminUsuarios.excluirUsuarioAdminResultadoPontos", id).isEmpty())
            // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
            // provocar rollback.
            throw new ApiException(
                // Fornece 409 como valor desta chamada ou expressão.
                409,
                // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário
                // em construção.
                "Não é possível excluir este usuário porque ele está vinculado a um ponto de"
                    // Acrescenta esta parte à expressão anterior; em textos, + realiza
                    // concatenação.
                    + " coleta.");
          // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
          // interpolados.
          db.query("adminUsuarios.excluirUsuarioAdminConsulta3", id);
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrar(
              // Fornece usuário obtido da autenticação.
              u,
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "EXCLUIR_USUARIO",
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "USUARIO",
              // Fornece identificador do registro alvo.
              id,
              // Monta o texto com os dados indicados, preservando a descrição ou mensagem do
              // contrato.
              "Usuário " + row.get("nome") + " (#" + id + ") excluído.",
              // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
              // existentes.
              select(row, "nome", "email", "tipo_perfil", "status_homologacao"),
              // Fornece null como valor desta chamada ou expressão.
              null);
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          return obj(
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "mensagem", "Usuário excluído com sucesso.", "usuario", select(row, "id", "nome"));
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Obtém estado e materiais, remove os registros previstos e registra a exclusão na transação. */
  // Obtém estado e materiais, remove os registros previstos e registra a exclusão na transação.
  private Object excluirPonto(RequestDto r, Usuario u) {
    // Declara e inicializa identificador do registro alvo.
    long id = id(r.params().get("id"));
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Reserva a variável para receber registro retornado pela consulta.
          var row =
              // Obtém a primeira linha ou gera o erro público de registro não encontrado.
              first(
                  // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
                  // interpolados.
                  db.query("admin.excluirPontoAdminResultado", id),
                  // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário
                  // em construção.
                  "Ponto de coleta não encontrado.");
          // Declara e inicializa cats (cats) obtido pela consulta parametrizada indicada.
          var cats = db.query("admin.excluirPontoAdminMateriaisExistentes", id);
          // Declara e inicializa estado anterior para a auditoria construindo o objeto ou coleção
          // indicado.
          var antes = new LinkedHashMap<>(row);
          // Inclui ou atualiza o campo indicado no dicionário de resposta ou de auditoria.
          antes.put("materiais", cats.stream().map(c -> c.get("nome")).toList());
          // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
          // interpolados.
          db.query("admin.excluirPontoAdminConsulta3", id);
          // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
          // interpolados.
          db.query("admin.excluirPontoAdminConsulta4", id);
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrar(
              // Fornece usuário obtido da autenticação.
              u,
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "EXCLUIR_PONTO",
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "PONTO_COLETA",
              // Fornece identificador do registro alvo.
              id,
              // Monta o texto com os dados indicados, preservando a descrição ou mensagem do
              // contrato.
              "Ponto de coleta " + row.get("nome") + " (#" + id + ") excluído.",
              // Fornece estado anterior para a auditoria.
              antes,
              // Fornece null como valor desta chamada ou expressão.
              null);
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          return obj(
              // Define nome do campo de mensagem pública.
              "mensagem",
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "Ponto de coleta excluído com sucesso.",
              // Define nome do campo com o ponto retornado.
              "ponto",
              // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
              // existentes.
              select(row, "id", "nome"));
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Mantém tipos de entidade e materiais com validação de duplicidade, vínculos e auditoria. */
  // Mantém tipos de entidade e materiais com validação de duplicidade, vínculos e auditoria.
  private Object catalogo(String op, RequestDto r, Usuario u) {
    // Identifica se o catálogo é de tipos de entidade e se a ação cria, edita ou exclui um
    // registro.
    boolean tipo = op.endsWith("TipoEntidade"),
        // Atualiza o valor de criar com o resultado da expressão à direita.
        criar = op.startsWith("criar"),
        // Atualiza o valor de editar com o resultado da expressão à direita.
        editar = op.startsWith("editar");
    // Declara e inicializa nome lógico do tipo de registro auditado.
    String entidade = tipo ? "TIPO_ENTIDADE" : "CATEGORIA_MATERIAL",
        // Atualiza o valor de campo com o resultado da expressão à direita.
        campo = tipo ? "tipo" : "material",
        // Atualiza nome normalizado do cadastro com o resultado da expressão à direita.
        nome = trim(r.field("nome"));
    // Declara e inicializa identificador do registro alvo.
    long id = criar ? 0 : id(r.params().get("id"));
    // Aplica validações de nome às operações que recebem nome novo.
    if (criar || editar) {
      // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação
      // HTTP 400.
      require(
          // Exige nome não vazio para cadastrar ou renomear a entrada do catálogo.
          !nome.isEmpty(),
          // Escolhe a mensagem de nome obrigatório conforme o catálogo de tipos ou materiais.
          tipo ? "Informe o nome do tipo de entidade." : "Informe o nome do material.");
      // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação
      // HTTP 400.
      require(
          // Limita nomes a 50 caracteres para tipo de entidade ou 80 para material.
          nome.length() <= (tipo ? 50 : 80),
          // Fornece tipo de operação ou entidade escolhido pelo fluxo.
          tipo
              // Escolhe este valor quando a condição anterior ao operador ternário ? é verdadeira.
              ? "O tipo de entidade deve ter no máximo 50 caracteres."
              // Escolhe esta alternativa quando a condição do operador ternário é falsa.
              : "O nome do material deve ter no máximo 80 caracteres.");
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Declara e inicializa nome da consulta ou campo selecionado.
          String key = "adminCategorias." + op;
          // Declara e inicializa estado anterior para a auditoria.
          Map<String, Object> antes = null, row;
          // Antes de editar ou excluir, consulta o estado existente para validar e auditar.
          if (!criar)
            // Atualiza estado anterior para a auditoria com o resultado da expressão à direita.
            antes =
                // Obtém a primeira linha ou gera o erro público de registro não encontrado.
                first(
                    // Executa a consulta nomeada no Repository; valores são vinculados ao SQL,
                    // nunca interpolados.
                    db.query(
                        // Seleciona e consulta o registro de catálogo atual antes de alterá-lo ou
                        // removê-lo.
                        key + (editar ? (tipo ? "Atual" : "MaterialExistente") : "Existente"), id),
                    // Escolhe a mensagem HTTP 404 para o tipo de registro de catálogo que não foi
                    // encontrado.
                    tipo ? "Tipo de entidade não encontrado." : "Material não encontrado.");
          // No cadastro de material, bloqueia nome que já tenha um registro correspondente.
          if (criar && !tipo && !db.query(key + "Existente", nome).isEmpty())
            // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
            // provocar rollback.
            throw new ApiException(409, "Esse material já está cadastrado.");
          // Na edição de catálogo, verifica duplicidade excluindo o próprio registro da busca.
          if (editar && !db.query(key + "Duplicado", nome, id).isEmpty())
            // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
            // provocar rollback.
            throw new ApiException(
                // Fornece 409 como valor desta chamada ou expressão.
                409,
                // Fornece tipo de operação ou entidade escolhido pelo fluxo.
                tipo
                    // Escolhe este valor quando a condição anterior ao operador ternário ? é
                    // verdadeira.
                    ? "Já existe outro tipo de entidade com esse nome."
                    // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                    : "Já existe outro material com esse nome.");
          // Declara e inicializa quantidade de pontos que acompanharam a renomeação do tipo.
          int pontosAtualizados = 0;
          // Segue o ramo de inserção de uma entrada nova no catálogo.
          if (criar) {
            // Reserva a variável para receber linhas retornadas pela consulta.
            var rows =
                // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
                // interpolados.
                db.query(
                    // Indica a consulta principal de persistência da operação de catálogo
                    // escolhida.
                    key + "Resultado",
                    // Fornece tipo de operação ou entidade escolhido pelo fluxo.
                    tipo
                        // Escolhe este valor quando a condição anterior ao operador ternário ? é
                        // verdadeira.
                        ? new Object[] {nome}
                        // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                        : new Object[] {nome, or(trim(r.field("descricao")), null)});
            // Avalia esta condição antes de executar o próximo comando ou bloco; ! nega o resultado
            // lógico.
            if (rows.isEmpty())
              // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
              // provocar rollback.
              throw new ApiException(
                  // Fornece 409 como valor desta chamada ou expressão.
                  409,
                  // Fornece tipo de operação ou entidade escolhido pelo fluxo.
                  tipo
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? "Esse tipo de entidade já está cadastrado."
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Esse material já está cadastrado.");
            // Atualiza registro retornado pela consulta com o resultado da expressão à direita.
            row = rows.getFirst();
            // Testa a próxima alternativa quando o ramo anterior não foi executado.
          } else if (editar) {
            // Declara e inicializa resultado (resultado) obtido pela consulta parametrizada
            // indicada.
            var resultado = db.query(key + "Resultado", nome, id);
            // Para tipo de entidade, propaga a renomeação aos pontos que guardam seu nome.
            if (tipo)
              // Atualiza quantidade de pontos que acompanharam a renomeação do tipo com o resultado
              // da expressão à direita.
              pontosAtualizados =
                  // Renomeia a referência do tipo nos pontos e captura a quantidade de registros
                  // alterados.
                  db.updateCount(key + "PontosAtualizados", nome, antes.get("nome"));
            // Atualiza registro retornado pela consulta com o resultado da expressão à direita.
            row = resultado.getFirst();
            // Executa esta alternativa quando a condição anterior é falsa.
          } else {
            // Declara e inicializa pontos que ainda utilizam o item de catálogo obtido pela
            // consulta parametrizada indicada.
            var vinculados = db.query(key + "Vinculados", tipo ? antes.get("nome") : id);
            // Encontrando pontos que utilizam o item de catálogo, bloqueia sua exclusão.
            if (!vinculados.isEmpty())
              // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
              // provocar rollback.
              throw new ApiException(
                  // Fornece 409 como valor desta chamada ou expressão.
                  409,
                  // Fornece tipo de operação ou entidade escolhido pelo fluxo.
                  tipo
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? "Não é possível excluir este tipo de entidade porque ele está sendo"
                          // Acrescenta esta parte à expressão anterior; em textos, + realiza
                          // concatenação.
                          + " utilizado por pontos de coleta."
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Não é possível excluir este material porque ele está sendo utilizado por"
                          // Acrescenta esta parte à expressão anterior; em textos, + realiza
                          // concatenação.
                          + " pontos de coleta.",
                  // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato
                  // JSON.
                  obj(
                      // Define nome do campo dos pontos que impedem a exclusão.
                      "pontos_vinculados",
                      // Converte os elementos selecionados pelo stream em lista para resposta,
                      // vínculo ou auditoria.
                      vinculados.stream().map(v -> v.get("nome")).toList(),
                      // Define nome do campo da quantidade de vínculos.
                      "quantidade_pontos",
                      // Informa a quantidade de pontos que impedem a exclusão do item de catálogo.
                      vinculados.size()));
            // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
            // interpolados.
            db.query(key + "Consulta3", id);
            // Atualiza registro retornado pela consulta com o resultado da expressão à direita.
            row = antes;
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Declara e inicializa registroId (registro id).
          Object registroId = criar ? row.get("id") : id;
          // Reserva a variável para receber descrição legível da atividade.
          String descricao =
              // Escolhe o nome legível da entidade para compor a descrição ou mensagem pública.
              (tipo ? "Tipo de entidade" : "Material")
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + " \""
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + (editar ? antes : row).get("nome")
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + "\""
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + (editar
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? " renomeado para \"" + row.get("nome") + "\"."
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : " (#" + registroId + ") " + (criar ? "cadastrado." : "excluído."));
          // Declara e inicializa estado novo para a auditoria ou resposta construindo o objeto ou
          // coleção indicado.
          Map<String, Object> depois = criar || editar ? new LinkedHashMap<>(row) : null;
          // Inclui no histórico da renomeação do tipo a quantidade de pontos alterados.
          if (tipo && editar) {
            // Atualiza estado anterior para a auditoria com o resultado da expressão à direita.
            antes = obj("id", id, "nome", antes.get("nome"));
            // Atualiza estado novo para a auditoria ou resposta com o resultado da expressão à
            // direita.
            depois =
                // Guarda o novo nome e a quantidade de pontos atualizados para o histórico dessa
                // renomeação.
                obj("id", id, "nome", row.get("nome"), "pontos_atualizados", pontosAtualizados);
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrar(
              // Fornece usuário obtido da autenticação.
              u,
              // Escolhe o prefixo do código de auditoria conforme a operação de manutenção do
              // catálogo.
              (criar ? "CRIAR_" : editar ? "EDITAR_" : "EXCLUIR_")
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + (tipo ? "TIPO_ENTIDADE" : "MATERIAL"),
              // Fornece nome lógico do tipo de registro auditado.
              entidade,
              // Fornece registroId como valor desta chamada ou expressão.
              registroId,
              // Fornece descrição legível da atividade.
              descricao,
              // Fornece estado anterior para a auditoria.
              antes,
              // Fornece estado novo para a auditoria ou resposta.
              depois);
          // Após exclusão do catálogo, retorna apenas a mensagem prevista para essa operação.
          if (!criar && !editar)
            // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
            return obj(
                // Define nome do campo de mensagem pública.
                "mensagem",
                // Escolhe o nome legível da entidade para compor a descrição ou mensagem pública.
                (tipo ? "Tipo de entidade" : "Material")
                    // Acrescenta esta parte à expressão anterior; em textos, + realiza
                    // concatenação.
                    + " \""
                    // Acrescenta esta parte à expressão anterior; em textos, + realiza
                    // concatenação.
                    + row.get("nome")
                    // Acrescenta esta parte à expressão anterior; em textos, + realiza
                    // concatenação.
                    + "\" excluído com sucesso.");
          // Reserva a variável para receber response (response).
          var response =
              // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
              obj(
                  // Define nome do campo de mensagem pública.
                  "mensagem",
                  // Escolhe o nome legível da entidade para compor a descrição ou mensagem pública.
                  (tipo ? "Tipo de entidade" : "Material")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + (criar ? " cadastrado com sucesso." : " atualizado com sucesso."),
                  // Fornece campo como valor desta chamada ou expressão.
                  campo,
                  // Fornece registro retornado pela consulta.
                  row);
          // Acrescenta à resposta de renomeação do tipo o número de pontos que acompanharam a
          // mudança.
          if (tipo && editar) response.put("pontos_atualizados", pontosAtualizados);
          // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
          return response;
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
