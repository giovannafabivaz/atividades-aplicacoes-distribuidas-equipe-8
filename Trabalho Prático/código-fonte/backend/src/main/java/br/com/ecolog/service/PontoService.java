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
 * Regras dos pontos: coordena cadastro, edição, materiais aceitos, ativação e histórico em
 * transação.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class PontoService {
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
  public PontoService(EcologRepository db, AuditoriaService audit) {
    // Guarda no objeto Repository que executa a persistência recebido pelo construtor.
    this.db = db;
    // Guarda no objeto Service de auditoria na transação recebido pelo construtor.
    this.audit = audit;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Seleciona cadastro público, cadastro/edição administrativa ou do gestor e coordena materiais e
   * histórico.
   */
  // Seleciona cadastro público, cadastro/edição administrativa ou do gestor e coordena materiais e
  // histórico.
  public Object execute(String op, RequestDto r, Usuario u) {
    // Trata a ativação do ponto por um método próprio antes dos fluxos de cadastro e edição.
    if (op.equals("alterarStatusAtivoMeuPonto")) return ativo(r, u);
    // Distingue o fluxo administrativo, a edição e o cadastro público antes de escolher validações
    // e consultas.
    boolean admin = op.endsWith("Admin"),
        // Atualiza o valor de editar com o resultado da expressão à direita.
        editar = op.startsWith("editar"),
        // Atualiza indicador do fluxo de cadastro público de ponto com o resultado da expressão à
        // direita.
        publico = op.equals("cadastrarPonto");
    // Declara e inicializa prefix (prefix).
    String prefix = publico ? "pontos." : admin ? "admin." : "gestor.";
    // Declara e inicializa nome normalizado do cadastro removendo espaços externos da entrada.
    String nome = trim(r.field("nome")),
        // Atualiza tipo de operação ou entidade escolhido pelo fluxo com o resultado da expressão à
        // direita.
        tipo = trim(r.field("tipo_entidade")),
        // Atualiza o valor de endereco com o resultado da expressão à direita.
        endereco = trim(r.field("endereco"));
    // Declara e inicializa latitude validada do ponto convertendo a entrada para número.
    double lat = number(r.field("latitude")),
        // Atualiza longitude validada do ponto com o resultado da expressão à direita.
        lon = number(r.field("longitude")),
        // Atualiza capacidade inteira de recebimento com o resultado da expressão à direita.
        cap = number(r.field("capacidade_recebimento"));
    // Reserva a variável para receber mensagem pública de validação específica deste fluxo.
    String invalido =
        // Fornece indicador do fluxo de cadastro público de ponto.
        publico
            // Escolhe este valor quando a condição anterior ao operador ternário ? é verdadeira.
            ? "Dados do ponto de coleta inválidos"
            // Escolhe esta alternativa quando a condição do operador ternário é falsa.
            : admin
                // Escolhe este valor quando a condição anterior ao operador ternário ? é
                // verdadeira.
                ? (editar
                    // Escolhe este valor quando a condição anterior ao operador ternário ? é
                    // verdadeira.
                    ? "Preencha corretamente os dados do ponto de coleta."
                    // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                    : "Preencha todos os campos e selecione os materiais aceitos.")
                // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                : (editar
                    // Escolhe este valor quando a condição anterior ao operador ternário ? é
                    // verdadeira.
                    ? "Preencha corretamente os dados e materiais aceitos."
                    // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                    : "Preencha todos os campos e selecione ao menos um material aceito.");
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Exige ID válido quando a operação edita um ponto; cadastro ainda não possui esse ID.
        (!editar || positiveId(r.params().get("id")))
            // Exige nome com conteúdo após remover espaços externos.
            && !nome.isEmpty()
            // Exige tipo de entidade com conteúdo textual.
            && !tipo.isEmpty()
            // Exige endereço textual não vazio para o ponto.
            && !endereco.isEmpty()
            // Exige a presença de latitude na entrada do ponto.
            && r.field("latitude") != null
            // Exige a presença de longitude na entrada do ponto.
            && r.field("longitude") != null
            // Rejeita latitude infinita ou NaN antes de gravar geolocalização.
            && Double.isFinite(lat)
            // Limita latitude ao intervalo geográfico de -90 a 90 graus.
            && Math.abs(lat) <= 90
            // Rejeita longitude infinita ou NaN antes de gravar geolocalização.
            && Double.isFinite(lon)
            // Limita longitude ao intervalo geográfico de -180 a 180 graus.
            && Math.abs(lon) <= 180
            // Rejeita capacidade infinita ou NaN (conversão numérica inválida).
            && Double.isFinite(cap)
            // Impede capacidade negativa de recebimento.
            && cap >= 0
            // Exige capacidade sem parte fracionária; floor devolve o inteiro inferior.
            && cap == Math.floor(cap),
        // Fornece mensagem pública de validação específica deste fluxo.
        invalido);
    // Trata o cadastro público de ponto pelo gestor conforme o contrato desse endpoint.
    if (publico)
      // Monta mensagem e registro opcionais conforme as linhas efetivamente retornadas.
      return envelope(
          // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
          // construção.
          "Ponto cadastrado e aguardando homologação",
          // Define nome do campo com o ponto retornado.
          "ponto",
          // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
          // interpolados.
          db.query("pontos.cadastrarPontoResultado", u.id(), nome, tipo, endereco, lon, lat, cap));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(
        // Exige gestor_id válido nas operações administrativas; gestor comum usa sua própria
        // identidade autenticada.
        (!admin || positiveId(r.field("gestor_id")))
            // Rejeita latitude fornecida como texto vazio neste fluxo de ponto.
            && !"".equals(r.field("latitude"))
            // Rejeita longitude fornecida como texto vazio neste fluxo de ponto.
            && !"".equals(r.field("longitude"))
            // Exige que a capacidade tenha sido fornecida no cadastro ou edição do ponto.
            && r.field("capacidade_recebimento") != null
            // Rejeita capacidade fornecida como texto vazio.
            && !"".equals(r.field("capacidade_recebimento"))
            // Respeita o limite de 50 caracteres do tipo de entidade.
            && tipo.length() <= 50
            // Confere que materiais é uma lista; pattern matching dá o nome list ao valor validado.
            && r.field("materiais") instanceof List<?> list
            // Exige ao menos um material na lista de aceitação do ponto.
            && !list.isEmpty()
            // Exige nome textual não vazio em todos os materiais recebidos, não apenas em um deles.
            && list.stream().allMatch(v -> !trim(v).isEmpty()),
        // Fornece mensagem pública de validação específica deste fluxo.
        invalido);
    // Documenta uma conversão genérica cujo tipo já foi conferido pela validação anterior.
    @SuppressWarnings("unchecked")
    // Reserva a variável para receber lista de nomes de materiais aceitos pelo ponto.
    var materiais =
        // Cria uma instância de ArrayList com os argumentos seguintes.
        new ArrayList<>(
            // Cria uma instância de LinkedHashSet com os argumentos seguintes.
            new LinkedHashSet<>(
                // Faz o cast da lista cuja existência e conteúdo já foram conferidos na validação.
                ((List<Object>) r.field("materiais"))
                        // Normaliza os materiais conforme o fluxo existente antes de eliminar nomes
                        // repetidos.
                        .stream()
                        .map(v -> admin ? text(v) : trim(v))
                        .toList()));
    // Declara e inicializa identificador do gestor responsável extraído do corpo recebido no DTO.
    long gestor = admin ? id(r.field("gestor_id")) : u.id(),
        // Atualiza identificador do registro alvo com o resultado da expressão à direita.
        id = editar ? id(r.params().get("id")) : 0;
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Declara e inicializa estado anterior para a auditoria.
          Map<String, Object> antes = null;
          // Declara e inicializa antigos (antigos).
          List<Map<String, Object>> antigos = List.of();
          // Acrescenta verificações ou parâmetros específicos da edição de um registro já
          // existente.
          if (editar) {
            // Atualiza estado anterior para a auditoria com o resultado da expressão à direita.
            antes =
                // Obtém a primeira linha ou gera o erro público de registro não encontrado.
                first(
                    // Executa a consulta nomeada no Repository; valores são vinculados ao SQL,
                    // nunca interpolados.
                    db.query(
                        // Seleciona a consulta de leitura do ponto apropriada ao fluxo
                        // administrativo ou do gestor.
                        prefix + op + (admin ? "PontoExistente" : "Existente"),
                        // Administrador consulta pelo ID; o gestor também informa seu próprio ID
                        // para restringir a propriedade.
                        admin ? new Object[] {id} : new Object[] {id, u.id()}),
                    // Fornece Service administrativo.
                    admin
                        // Escolhe este valor quando a condição anterior ao operador ternário ? é
                        // verdadeira.
                        ? "Ponto de coleta não encontrado."
                        // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                        : "Ponto não encontrado entre seus pontos vinculados.");
            // Atualiza o valor de antigos com o resultado da expressão à direita.
            antigos = db.query(prefix + op + "MateriaisAnteriores", id);
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Verifica o gestor selecionado nas ações administrativas e no cadastro de ponto pelo
          // gestor.
          if (admin || !editar) {
            // Exige que o gestor responsável seja localizado como gestor elegível na consulta SQL.
            if (db.query(prefix + op + "Gestor", gestor).isEmpty())
              // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
              // provocar rollback.
              throw new ApiException(
                  // Usa 400 para seleção administrativa inválida ou 403 para falta de autorização
                  // do gestor.
                  admin ? 400 : 403,
                  // Fornece Service administrativo.
                  admin
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? "Selecione um gestor homologado válido."
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Somente gestores homologados podem cadastrar pontos.");
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Exige catálogo de tipo no fluxo do gestor e na edição administrativa, conforme a regra
          // existente.
          if (!admin || editar)
            // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de
            // validação HTTP 400.
            require(
                // Confirma que o tipo de entidade selecionado existe no catálogo usado por esse
                // fluxo.
                !db.query(prefix + op + (admin ? "TipoCadastrado" : "Tipo"), tipo).isEmpty(),
                // Fornece Service administrativo.
                admin
                    // Escolhe este valor quando a condição anterior ao operador ternário ? é
                    // verdadeira.
                    ? "O tipo de entidade selecionado não existe."
                    // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                    : editar
                        // Escolhe este valor quando a condição anterior ao operador ternário ? é
                        // verdadeira.
                        ? "Tipo de entidade não cadastrado."
                        // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                        : "O tipo de entidade selecionado não está cadastrado.");
          // Declara e inicializa categorias encontradas para os materiais selecionados obtido pela
          // consulta parametrizada indicada.
          var categorias = db.query(prefix + op + "Categorias", materiais);
          // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação
          // HTTP 400.
          require(
              // Exige que cada nome de material selecionado tenha uma categoria correspondente no
              // banco.
              categorias.size() == materiais.size(),
              // Fornece Service administrativo.
              admin
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? (editar
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? "Um ou mais materiais selecionados não existem."
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Uma ou mais categorias de material não existem no banco.")
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : (editar
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? "Um ou mais materiais não estão cadastrados."
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Um ou mais materiais selecionados não existem no catálogo."));
          // Declara e inicializa parâmetros posicionais da consulta ou do caminho indicado pelo
          // contexto construindo o objeto ou coleção indicado.
          var params = new ArrayList<Object>();
          // Inclui gestor no início dos parâmetros nos fluxos de cadastro ou manutenção
          // administrativa.
          if (!editar || admin) params.add(gestor);
          // Acrescenta os valores à coleção mantendo a ordem requerida pelo fluxo.
          params.addAll(Arrays.asList(nome, tipo, endereco, lon, lat, cap));
          // Acrescenta verificações ou parâmetros específicos da edição de um registro já
          // existente.
          if (editar) {
            // Acrescenta os valores à coleção mantendo a ordem requerida pelo fluxo.
            params.add(id);
            // Vincula o ID autenticado do gestor para impedir a edição de um ponto alheio.
            if (!admin) params.add(u.id());
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Reserva a variável para receber resultado (resultado).
          var resultado =
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query(
                  // Seleciona a consulta de inserção ou atualização, respeitando o catálogo de cada
                  // perfil.
                  prefix + op + (editar ? (admin ? "Atualizacao" : "Atualizado") : "Insercao"),
                  // Converte a lista de parâmetros para array, preservando a ordem esperada pela
                  // consulta.
                  params.toArray());
          // Declara e inicializa identificador do ponto usado nas associações e auditoria.
          long pontoId = editar ? id : ((Number) resultado.getFirst().get("id")).longValue();
          // Na edição do ponto, remove as associações antigas de materiais antes de cadastrar as
          // novas.
          if (editar) db.query(prefix + op + (admin ? "Consulta7" : "Consulta6"), pontoId);
          // Percorre os elementos ou índices indicados, repetindo o bloco para cada um deles.
          for (var cat : categorias)
            // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
            // interpolados.
            db.query(
                // Fornece prefix como valor desta chamada ou expressão.
                prefix
                    // Acrescenta esta parte à expressão anterior; em textos, + realiza
                    // concatenação.
                    + op
                    // Acrescenta esta parte à expressão anterior; em textos, + realiza
                    // concatenação.
                    + (editar
                        // Escolhe este valor quando a condição anterior ao operador ternário ? é
                        // verdadeira.
                        ? (admin ? "Consulta8" : "Consulta7")
                        // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                        : (admin ? "Consulta4" : "Consulta5")),
                // Fornece identificador do ponto usado nas associações e auditoria.
                pontoId,
                // Fornece o ID da categoria já consultada para associá-la ao ponto.
                cat.get("id"));
          // Declara e inicializa dados do ponto consultado ou alterado.
          var p = resultado.getFirst();
          // Declara e inicializa estado novo para a auditoria ou resposta construindo o objeto ou
          // coleção indicado.
          var depois = new LinkedHashMap<>(p);
          // Inclui ou atualiza o campo indicado no dicionário de resposta ou de auditoria.
          depois.put("materiais", categorias.stream().map(c -> c.get("nome")).toList());
          // Quando houve estado anterior, copia e complementa seus materiais para a auditoria.
          if (antes != null) {
            // Atualiza estado anterior para a auditoria com o resultado da expressão à direita.
            antes = new LinkedHashMap<>(antes);
            // Inclui ou atualiza o campo indicado no dicionário de resposta ou de auditoria.
            antes.put("materiais", antigos.stream().map(c -> c.get("nome")).toList());
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Reserva a variável para receber descrição legível da atividade.
          String descricao =
              // Fornece Service administrativo.
              admin
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? "Ponto de coleta "
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + p.get("nome")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + " (#"
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + pontoId
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + ") "
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + (editar ? "editado." : "cadastrado.")
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : "Gestor "
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + (editar ? "editou" : "cadastrou")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + " o ponto de coleta \""
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + p.get("nome")
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + "\" (#"
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + pontoId
                      // Acrescenta esta parte à expressão anterior; em textos, + realiza
                      // concatenação.
                      + ").";
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrar(
              // Fornece usuário obtido da autenticação.
              u,
              // Seleciona o código de auditoria de edição ou cadastro do ponto.
              editar ? "EDITAR_PONTO" : "CADASTRAR_PONTO",
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "PONTO_COLETA",
              // Fornece identificador do ponto usado nas associações e auditoria.
              pontoId,
              // Fornece descrição legível da atividade.
              descricao,
              // Fornece estado anterior para a auditoria.
              antes,
              // Fornece estado novo para a auditoria ou resposta.
              depois);
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          return obj(
              // Define nome do campo de mensagem pública.
              "mensagem",
              // Fornece editar como valor desta chamada ou expressão.
              editar
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? (admin
                      // Escolhe este valor quando a condição anterior ao operador ternário ? é
                      // verdadeira.
                      ? "Ponto de coleta atualizado com sucesso."
                      // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                      : "Ponto atualizado com sucesso.")
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : "Ponto cadastrado e enviado para homologação.",
              // Define nome do campo com o ponto retornado.
              "ponto",
              // Fornece estado novo para a auditoria ou resposta.
              depois);
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Ativa ou desativa um ponto homologado pertencente ao gestor, preservando seu histórico. */
  // Ativa ou desativa um ponto homologado pertencente ao gestor, preservando seu histórico.
  private Object ativo(RequestDto r, Usuario u) {
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(positiveId(r.params().get("id")), "Identificador do ponto inválido.");
    // Declara e inicializa identificador do registro alvo.
    long id = id(r.params().get("id"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(r.field("ativo") instanceof Boolean, "Informe ativo como true ou false.");
    // Inicia uma transação para que persistência e auditoria sejam confirmadas ou desfeitas juntas.
    return db.transaction(
        // Inicia uma lambda (função anônima) que será executada pelo callback da transação ou do
        // teste.
        () -> {
          // Declara e inicializa linhas com o estado do ponto antes da alteração obtido pela
          // consulta parametrizada indicada.
          var rowsAntes = db.query("gestor.alterarStatusAtivoMeuPontoExistente", id, u.id());
          // Avalia esta condição antes de executar o próximo comando ou bloco; ! nega o resultado
          // lógico.
          if (rowsAntes.isEmpty())
            // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
            // provocar rollback.
            throw new ApiException(
                // Retorna proibição de alteração quando o ponto não está elegível para esse gestor.
                403, "Ponto não encontrado, não homologado ou sem permissão para alteração.");
          // Declara e inicializa estado anterior para a auditoria.
          var antes = rowsAntes.getFirst();
          // Reserva a variável para receber linhas retornadas pela consulta.
          var rows =
              // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca
              // interpolados.
              db.query("gestor.alterarStatusAtivoMeuPontoResultado", r.field("ativo"), id, u.id());
          // Avalia esta condição antes de executar o próximo comando ou bloco; ! nega o resultado
          // lógico.
          if (rows.isEmpty())
            // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
            // provocar rollback.
            throw new ApiException(
                // Retorna proibição de alteração quando o ponto não está elegível para esse gestor.
                403, "Ponto não encontrado, não homologado ou sem permissão para alteração.");
          // Declara e inicializa dados do ponto consultado ou alterado.
          var p = rows.getFirst();
          // Registra a ação e seus estados usando a mesma transação da operação de negócio.
          audit.registrar(
              // Fornece usuário obtido da autenticação.
              u,
              // Define o evento de ativação ou desativação a partir do booleano já validado.
              Boolean.TRUE.equals(r.field("ativo")) ? "ATIVAR_PONTO" : "DESATIVAR_PONTO",
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "PONTO_COLETA",
              // Fornece identificador do registro alvo.
              id,
              // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
              // construção.
              "Gestor "
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + (Boolean.TRUE.equals(r.field("ativo")) ? "ativou" : "desativou")
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + " o ponto de coleta \""
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + p.get("nome")
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + "\" (#"
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + id
                  // Acrescenta esta parte à expressão anterior; em textos, + realiza concatenação.
                  + ").",
              // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
              // existentes.
              select(antes, "nome", "gestor_id", "status_homologacao", "ativo"),
              // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
              // existentes.
              select(p, "nome", "gestor_id", "status_homologacao", "ativo"));
          // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
          return obj(
              // Define nome do campo de mensagem pública.
              "mensagem",
              // Testa true sem risco de NullPointerException para escolher a mensagem de
              // disponibilidade.
              Boolean.TRUE.equals(r.field("ativo"))
                  // Escolhe este valor quando a condição anterior ao operador ternário ? é
                  // verdadeira.
                  ? "Ponto de coleta ativado com sucesso."
                  // Escolhe esta alternativa quando a condição do operador ternário é falsa.
                  : "Ponto de coleta desativado com sucesso.",
              // Define nome do campo com o ponto retornado.
              "ponto",
              // Fornece dados do ponto consultado ou alterado.
              p);
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
