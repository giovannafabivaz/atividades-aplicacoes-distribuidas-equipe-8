/** Validação de CPF (11 dígitos) e CNPJ (14 dígitos) pelos dígitos verificadores. */

export function documentoValido(documento: string): boolean {
  if (!/^[0-9./\-\s]+$/.test(documento.trim())) return false;
  const d = documento.replace(/\D/g, "");
  if (d.length === 11) return cpfValido(d);
  if (d.length === 14) return cnpjValido(d);
  return false;
}

function todosIguais(d: string): boolean {
  return new Set(d).size === 1;
}

function cpfValido(d: string): boolean {
  if (todosIguais(d)) return false;
  for (let n = 9; n <= 10; n++) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const dv = ((soma * 10) % 11) % 10;
    if (dv !== Number(d[n])) return false;
  }
  return true;
}

function cnpjValido(d: string): boolean {
  if (todosIguais(d)) return false;
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (let n = 12; n <= 13; n++) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * pesos[i + 13 - n]!;
    const resto = soma % 11;
    const dv = resto < 2 ? 0 : 11 - resto;
    if (dv !== Number(d[n])) return false;
  }
  return true;
}
