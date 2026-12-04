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
// Importa JwtService. Serviço de JWT (JSON Web Token): emite e verifica tokens HS256; assinatura
// protege integridade, não oculta o conteúdo.
import br.com.ecolog.security.JwtService;
// Importa SenhaBcrypt. Proteção de senhas: usa hash bcrypt com salt e custo 12, mantendo
// compatibilidade com os hashes já cadastrados.
import br.com.ecolog.security.SenhaBcrypt;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;
// Importa a anotação que registra um Service no Spring.
import org.springframework.stereotype.Service;

// Registra a classe de regras como componente gerenciado e injetável pelo Spring.
@Service
/**
 * Regras de cadastro e autenticação: valida entradas, protege senhas e consulta o perfil atual do
 * usuário.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class AuthService {
  // Guarda Repository que executa a persistência; final impede trocar a referência após a
  // construção.
  private final EcologRepository db;
  // Guarda serviço de emissão e verificação de tokens; final impede trocar a referência após a
  // construção.
  private final JwtService jwt;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public AuthService(EcologRepository db, JwtService jwt) {
    // Guarda no objeto Repository que executa a persistência recebido pelo construtor.
    this.db = db;
    // Guarda no objeto serviço de emissão e verificação de tokens recebido pelo construtor.
    this.jwt = jwt;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Extrai o Bearer token, valida sua assinatura e consulta o usuário e perfil atuais no banco. */
  // Extrai o Bearer token, valida sua assinatura e consulta o usuário e perfil atuais no banco.
  public Usuario authenticate(String authorization) {
    // Rejeita ausência de Authorization ou cabeçalho que não use o esquema Bearer.
    if (authorization == null || !authorization.startsWith("Bearer "))
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new ApiException(401, "Token não informado");
    // Inicia um trecho que pode falhar e será tratado pelos blocos catch correspondentes.
    try {
      // Declara e inicializa identificador do registro alvo.
      long id = jwt.verify(authorization.substring(7));
      // Declara e inicializa linhas retornadas pela consulta obtido pela consulta parametrizada
      // indicada.
      var rows = db.query("usuarios.buscarPorId", id);
      // Rejeita autenticação de um ID que não corresponde mais a um usuário do banco.
      if (rows.isEmpty()) throw new ApiException(401, "Usuário não encontrado");
      // Devolve o resultado desta expressão ao chamador, encerrando o método ou callback atual.
      return Usuario.from(rows.getFirst());
      // Captura uma falha esperada para preservar seu status e mensagem pública.
    } catch (ApiException e) {
      // Propaga a mesma falha, preservando os dados já associados à exceção.
      throw e;
      // Captura a falha desta tentativa para convertê-la no resultado ou erro definido pelo método.
    } catch (Exception e) {
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new ApiException(401, "Token inválido ou expirado");
      // Fecha o bloco ou a lista de argumentos aberta acima.
    }
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /** Confere e-mail e senha; emite token e seleciona somente os campos públicos do usuário. */
  // Confere e-mail e senha; emite token e seleciona somente os campos públicos do usuário.
  public Object login(RequestDto r) {
    // Declara e inicializa endereço de e-mail removendo espaços externos da entrada.
    String email = trim(r.field("email")).toLowerCase(Locale.ROOT), senha = text(r.field("senha"));
    // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP
    // 400.
    require(!email.isEmpty() && !senha.isEmpty(), "Email e senha são obrigatórios");
    // Declara e inicializa linhas retornadas pela consulta obtido pela consulta parametrizada
    // indicada.
    var rows = db.query("usuarios.buscarParaLogin", email);
    // Falha no login se não houver usuário ou se a senha não corresponder ao hash; não revela qual
    // condição ocorreu.
    if (rows.isEmpty() || !SenhaBcrypt.matches(senha, text(rows.getFirst().get("senha_hash"))))
      // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode provocar
      // rollback.
      throw new ApiException(401, "Email ou senha inválidos");
    // Declara e inicializa usuário usado nesta operação.
    var user = rows.getFirst();
    // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
    return obj(
        // Define nome do campo de mensagem pública.
        "mensagem",
        // Fornece o texto, campo ou código literal usado pelo objeto, mensagem ou cenário em
        // construção.
        "Login realizado com sucesso",
        // Define nome do campo que entrega o JWT.
        "token",
        // Emite token para o usuário cuja senha foi conferida; o perfil será reconsultado nas
        // requisições protegidas.
        jwt.issue(((Number) user.get("id")).longValue(), text(user.get("tipo_perfil"))),
        // Define nome do campo com os dados públicos do usuário.
        "usuario",
        // Aplica o auxiliar select aos dados indicados, mantendo as conversões e seleções
        // existentes.
        select(user, "id", "nome", "email", "tipo_perfil", "status_homologacao"));
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Valida cadastro público, normaliza e-mail, verifica duplicidade e grava senha como hash bcrypt.
   */
  // Valida cadastro público, normaliza e-mail, verifica duplicidade e grava senha como hash bcrypt.
  public Object cadastrar(RequestDto r) {
        // Declara e inicializa nome normalizado do cadastro removendo espaços externos da entrada.
        String nome = trim(r.field("nome")),
            // Atualiza endereço de e-mail com o resultado da expressão à direita.
            email = trim(r.field("email")).toLowerCase(Locale.ROOT),
            // Atualiza senha recebida para validação ou proteção por hash com o resultado da expressão à direita.
            senha = text(r.field("senha")),
            // Atualiza perfil de acesso usado na verificação com o resultado da expressão à direita (padrão: CIDADAO).
            perfil = text(or(r.field("tipo_perfil"), "CIDADAO"));

        // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP 400.
        require(
            // Confere que os três campos obrigatórios de cadastro possuem conteúdo.
            !nome.isEmpty() && !email.isEmpty() && !senha.isEmpty(),
            "Nome, email e senha são obrigatórios"
        );

        // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP 400.
        require(email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"), "Email inválido");

        // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP 400.
        require(
            // Confere a faixa de 8 a 72 caracteres e informa a mensagem pública se a exigência falhar.
            senha.length() >= 8 && senha.length() <= 72, 
            "A senha deve ter entre 8 e 72 caracteres"
        );

        // Exige que a condição seja verdadeira; caso contrário, o auxiliar gera erro de validação HTTP 400.
        require(List.of("CIDADAO", "GESTOR").contains(perfil), "Tipo de perfil não permitido");

        // S4: quando informado, o documento precisa ter dígitos verificadores válidos
        // (CPF com 11 dígitos ou CNPJ com 14). O documento é validado, mas não é armazenado.
        if (r.body().containsKey("documento")) {
            Object documento = r.field("documento");
            require(documento instanceof String, "CPF/CNPJ inválido.");
            require(Documentos.valido((String) documento), "CPF/CNPJ inválido.");
        }

        // Consulta se o e-mail normalizado já está cadastrado antes de criar outro usuário.
        if (!db.query("usuarios.emailExiste", email).isEmpty()) {
            // Interrompe o fluxo lançando a exceção indicada (HTTP 409).
            throw new ApiException(409, "Email já cadastrado");
        }

        // Reserva a variável para receber usuário usado nesta operação.
        var user =
            // Executa a consulta nomeada no Repository; valores são vinculados ao SQL, nunca interpolados.
            db.query("usuarios.criar", nome, email, SenhaBcrypt.encode(senha), perfil).getFirst();

        // Monta um objeto de resposta a partir de pares nome/valor, mantendo o contrato JSON.
        return obj(
            "mensagem", "Usuário cadastrado com sucesso",
            "usuario", select(user, "id", "nome", "email", "tipo_perfil", "status_homologacao", "data_cadastro")
        );
    }
  // Fecha o bloco ou a lista de argumentos aberta acima.

  /** Padrão de nome: letras (com acento), espaços, apóstrofo, ponto e hífen; 2 a 100 caracteres. */
  private static final java.util.regex.Pattern NOME =
      java.util.regex.Pattern.compile("^\\p{L}[\\p{L} .'-]{1,99}$");

  /**
   * Atualiza o próprio cadastro (D1/D2). Campos ausentes são preservados; telefone vazio é
   * apagado. O usuário vem do token, nunca do corpo da requisição.
   */
  public Object atualizarPerfil(RequestDto r, Usuario u) {
    // Aceita somente os campos editáveis pelo próprio usuário.
    boolean temNome = r.body().containsKey("nome"), temTelefone = r.body().containsKey("telefone");
    require(temNome || temTelefone, "Informe o nome ou o telefone para atualizar.");
    String nome = null;
    if (temNome) {
      // Normaliza espaços internos antes de validar o nome.
      nome = trim(r.field("nome")).replaceAll("\\s+", " ");
      require(NOME.matcher(nome).matches(), "Informe um nome válido, com 2 a 100 letras.");
    }
    String telefone = null;
    if (temTelefone) {
      Object bruto = r.field("telefone");
      require(bruto == null || bruto instanceof String, "Telefone inválido.");
      String texto = trim(bruto);
      // Aceita formatação comum, como (31) 99999-9999 ou +55 31 99999-9999.
      require(texto.matches("^[0-9()+\\s.-]*$"), "Telefone deve conter apenas números.");
      String digitos = texto.replaceAll("\\D", "");
      if (digitos.length() == 13 && digitos.startsWith("55")) digitos = digitos.substring(2);
      require(
          digitos.isEmpty() || digitos.matches("^[1-9]{2}9?[0-9]{8}$"),
          "Informe o telefone com DDD (10 ou 11 dígitos).");
      telefone = digitos.isEmpty() ? null : digitos;
    }
    var row =
        first(
            db.query("usuarios.atualizarPerfil", nome, temTelefone, telefone, u.id()),
            "Usuário não encontrado");
    return obj("mensagem", "Perfil atualizado com sucesso", "usuario", row);
  }
}
