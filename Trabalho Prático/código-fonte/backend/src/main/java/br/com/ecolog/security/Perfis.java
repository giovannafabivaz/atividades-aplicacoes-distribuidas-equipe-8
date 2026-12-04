// Define o pacote (namespace) que agrupa esta classe e evita conflito de nomes.
package br.com.ecolog.security;

// Importa metadados para definir anotações Java.
import java.lang.annotation.*;

// Restringe a anotação Perfis a métodos, como os endpoints HTTP.
@Target(ElementType.METHOD)
// Mantém a anotação disponível em execução para leitura pelo interceptor.
@Retention(RetentionPolicy.RUNTIME)
/** Anotação de autorização: informa ao interceptor quais perfis podem executar um método HTTP. */
// Declara a anotação personalizada usada nos métodos para informar as permissões de perfil.
public @interface Perfis {
  // Define os perfis da anotação; lista vazia exige apenas autenticação.
  String[] value() default {};
  // Fecha o bloco ou a lista de argumentos aberta acima.
}
