// Validação de CPF e CNPJ pelos dígitos verificadores (S4). Mesma regra de
// br.com.ecolog.service.Documentos no back-end.

export function cpfValido(valor: string): boolean {
  const d = (valor || '').replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (let n = 9; n <= 10; n++) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[n])) return false;
  }
  return true;
}

export function cnpjValido(valor: string): boolean {
  const d = (valor || '').replace(/\D/g, '');
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (let n = 12; n <= 13; n++) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * pesos[i + 13 - n];
    const resto = soma % 11;
    if ((resto < 2 ? 0 : 11 - resto) !== Number(d[n])) return false;
  }
  return true;
}
