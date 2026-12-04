package br.com.ecolog.service;

/** Validação de CPF e CNPJ pelos dígitos verificadores (S4). */
public final class Documentos {
  private Documentos() {}

  /** Aceita CPF (11 dígitos) ou CNPJ (14 dígitos), com ou sem pontuação. */
  public static boolean valido(String documento) {
    if (documento == null || !documento.trim().matches("[0-9./\\-\\s]+")) return false;
    String d = documento.replaceAll("\\D", "");
    if (d.length() == 11) return cpf(d);
    if (d.length() == 14) return cnpj(d);
    return false;
  }

  /** CPF: dois dígitos verificadores módulo 11; sequências repetidas são inválidas. */
  static boolean cpf(String d) {
    if (d.chars().distinct().count() == 1) return false;
    for (int n = 9; n <= 10; n++) {
      int soma = 0;
      for (int i = 0; i < n; i++) soma += (d.charAt(i) - '0') * (n + 1 - i);
      int dv = (soma * 10) % 11 % 10;
      if (dv != d.charAt(n) - '0') return false;
    }
    return true;
  }

  /** CNPJ: dois dígitos verificadores com pesos 5..2,9..2 e 6..2,9..2. */
  static boolean cnpj(String d) {
    if (d.chars().distinct().count() == 1) return false;
    int[] pesos = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    for (int n = 12; n <= 13; n++) {
      int soma = 0;
      for (int i = 0; i < n; i++) soma += (d.charAt(i) - '0') * pesos[i + 13 - n];
      int resto = soma % 11;
      int dv = resto < 2 ? 0 : 11 - resto;
      if (dv != d.charAt(n) - '0') return false;
    }
    return true;
  }
}
