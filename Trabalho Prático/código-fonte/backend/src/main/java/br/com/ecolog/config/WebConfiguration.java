// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.config;

// Importa ApiException. Exceção esperada da aplicação: associa status HTTP a uma mensagem e a dados
// públicos de erro.
import br.com.ecolog.exception.ApiException;
// Importa Perfis. Anotação de autorização: informa ao interceptor quais perfis podem executar um
// método HTTP.
import br.com.ecolog.security.Perfis;
// Importa AuthService. Regras de cadastro e autenticação: valida entradas, protege senhas e
// consulta o perfil atual do usuário.
import br.com.ecolog.service.AuthService;
// Importa contexto HTTP usado pelo interceptor.
import jakarta.servlet.http.*;
// Importa coleções como Map/List/Set, utilitários e estruturas de dados.
import java.util.*;
// Importa a anotação para classes de configuração Spring.
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;
// Importa a descrição do método do Controller selecionado para a requisição.
import org.springframework.web.method.HandlerMethod;
// Importa o contrato de verificação anterior ao método HTTP.
import org.springframework.web.servlet.HandlerInterceptor;
// Importa pontos de configuração de CORS e interceptors do Spring MVC.
import org.springframework.web.servlet.config.annotation.*;

// Declara uma classe que configura o comportamento da aplicação Spring.
@Configuration
/**
 * Configuração HTTP: registra CORS e verifica token, perfil e homologação antes dos Controllers.
 */
// Declara esta classe; o corpo reúne seus dados e métodos.
public class WebConfiguration implements WebMvcConfigurer {
  // Guarda Service de autenticação; final impede trocar a referência após a construção.
  private final AuthService auth;

  /**
   * Recebe e guarda as dependências da classe; o Spring fornece os componentes gerenciados por
   * injeção no construtor.
   */
  // Declara o construtor e os parâmetros necessários para criar esta instância.
  public WebConfiguration(AuthService auth) {
    // Guarda no objeto Service de autenticação recebido pelo construtor.
    this.auth = auth;
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }

  /**
   * Permite chamadas HTTP de outras origens; CORS não substitui a autenticação por JWT. Usa um
   * filtro de servlet com precedência máxima para que também as respostas de erro (401, 403, 404,
   * 405), geradas antes ou fora do Controller, levem os cabeçalhos CORS (D1).
   */
  @Bean
  public FilterRegistrationBean<CorsFilter> corsFilter() {
    // Mantém a política anterior: qualquer origem, métodos da API e cabeçalhos solicitados.
    var config = new CorsConfiguration();
    config.addAllowedOrigin("*");
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    config.addAllowedHeader("*");
    config.setMaxAge(1800L);
    var source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", config);
    var bean = new FilterRegistrationBean<>(new CorsFilter(source));
    // Executa antes de qualquer outro filtro ou do DispatcherServlet.
    bean.setOrder(Ordered.HIGHEST_PRECEDENCE);
    return bean;
  }

  // Indica que este método implementa ou substitui um método do tipo pai.
  @Override
  /** Registra a verificação que roda antes dos métodos dos Controllers. */
  // Registra a verificação que roda antes dos métodos dos Controllers.
  public void addInterceptors(InterceptorRegistry registry) {
    // Registra no Spring a verificação que será executada antes do método do Controller.
    registry.addInterceptor(
        // Cria uma instância de HandlerInterceptor com os argumentos seguintes.
        new HandlerInterceptor() {
          // Indica que este método implementa ou substitui um método do tipo pai.
          @Override
          /**
           * Autentica e autoriza o usuário quando o endpoint possui @Perfis; true permite
           * prosseguir.
           */
          // Autentica e autoriza o usuário quando o endpoint possui @Perfis; true permite
          // prosseguir.
          public boolean preHandle(
              // Recebe requisição, resposta e handler (destino selecionado pelo Spring) antes do
              // Controller.
              HttpServletRequest request, HttpServletResponse response, Object handler) {
            // Deixa handlers que não são métodos de Controller seguirem; a regra de @Perfis
            // pertence aos endpoints.
            if (!(handler instanceof HandlerMethod method)) return true;
            // Lê os perfis exigidos na anotação do endpoint que o Spring selecionou.
            Perfis rule = method.getMethodAnnotation(Perfis.class);
            // Endpoint sem @Perfis é público e segue sem autenticação nesta configuração.
            if (rule == null) return true;
            // Declara e inicializa usuário usado nesta operação.
            var user = auth.authenticate(request.getHeader("Authorization"));
            // Disponibiliza o usuário consultado aos Controllers desta requisição.
            request.setAttribute("usuario", user);
            // Quando existem perfis explícitos, aplica a autorização e a exigência de homologação
            // correspondente.
            if (rule.value().length > 0) {
              // Verifica se o perfil atual do banco pertence à lista autorizada na anotação do
              // endpoint.
              if (!Arrays.asList(rule.value()).contains(user.perfil()))
                // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
                // provocar rollback.
                throw new ApiException(403, "Acesso não permitido para este perfil");
              // Para perfis diferentes de cidadão, bloqueia a rota restrita se a homologação não
              // estiver aprovada.
              if (!"CIDADAO".equals(user.perfil()) && !"HOMOLOGADO".equals(user.homologacao()))
                // Interrompe o fluxo lançando a exceção indicada; em transação, essa falha pode
                // provocar rollback.
                throw new ApiException(403, "Usuário ainda não homologado");
              // Fecha o bloco ou a lista de argumentos aberta acima.
            }
            // Permite continuar o fluxo após a verificação feita por este método.
            return true;
            // Fecha o bloco ou a lista de argumentos aberta acima.
          }
          // Fecha a lambda e a chamada que a recebeu.
        });
    // Fecha o bloco ou a lista de argumentos aberta acima.
  }
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
