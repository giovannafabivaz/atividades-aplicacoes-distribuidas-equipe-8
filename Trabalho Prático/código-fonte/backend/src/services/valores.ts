/**
 * Conversões e validações de entrada usadas por todos os serviços.
 * Reproduzem as regras do back-end Java (Values.java) para manter o mesmo contrato:
 * mesmos valores aceitos, mesmas mensagens e mesmos status.
 */
import { ApiError, type Registro } from "../http/tipos";

export const MAX_SAFE_ID = 9007199254740991;

/** Devolve o valor se for string; qualquer outro tipo vira "". */
export function texto(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

/** texto() sem espaços nas pontas. */
export function aparar(valor: unknown): string {
  return texto(valor).trim();
}

const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[dDfF]?$/;

/** Converte para número: null → 0, boolean → 1/0, "" → 0, texto não numérico → NaN. */
export function numero(valor: unknown): number {
  if (valor === null || valor === undefined) return 0;
  if (typeof valor === "number") return valor;
  if (typeof valor === "boolean") return valor ? 1 : 0;
  if (typeof valor !== "string") return NaN;
  const s = valor.trim();
  if (s === "") return 0;
  if (/^[+-]?NaN$/.test(s)) return NaN;
  if (/^[+-]?Infinity$/.test(s)) return s.startsWith("-") ? -Infinity : Infinity;
  return DECIMAL.test(s) ? Number(s.replace(/[dDfF]$/, "")) : NaN;
}

/** Inteiro positivo dentro do limite seguro de IDs. */
export function idPositivo(valor: unknown): boolean {
  const n = numero(valor);
  return Number.isFinite(n) && n > 0 && Number.isInteger(n) && n <= MAX_SAFE_ID;
}

/** Converte para ID ou responde 400 "ID inválido". */
export function id(valor: unknown): number {
  if (!idPositivo(valor)) throw new ApiError(400, "ID inválido");
  return Math.trunc(numero(valor));
}

/** Verdadeiro para valores presentes: não nulo, não false, não "" e não o número 0. */
export function presente(valor: unknown): boolean {
  return (
    valor !== null &&
    valor !== undefined &&
    valor !== false &&
    valor !== "" &&
    !(typeof valor === "number" && valor === 0)
  );
}

/** Primeiro valor presente entre a e b. */
export function ou<T, U>(a: T, b: U): T | U {
  return presente(a) ? a : b;
}

/** Primeira linha ou 404 com a mensagem informada. */
export function primeiro(linhas: Registro[], mensagem: string): Registro {
  const linha = linhas[0];
  if (!linha) throw new ApiError(404, mensagem);
  return linha;
}

/** { mensagem, [chave]: primeira linha } — ou só { mensagem } se não houver linha. */
export function envelope(mensagem: string, chave: string, linhas: Registro[]): Registro {
  return linhas.length === 0 ? { mensagem } : { mensagem, [chave]: linhas[0] };
}

/** Lança 400 com a mensagem quando a condição é falsa. */
export function exigir(condicao: boolean, mensagem: string): asserts condicao {
  if (!condicao) throw new ApiError(400, mensagem);
}

/** Copia apenas as chaves indicadas (na ordem dada) que existirem na origem. */
export function selecionar(origem: Registro, ...chaves: string[]): Registro {
  const resultado: Registro = {};
  for (const chave of chaves) if (chave in origem) resultado[chave] = origem[chave];
  return resultado;
}

/** Página e limite da query string: página ≥ 1 e limite entre 1 e 100 (padrão 20). */
export function paginacao(query: Record<string, string>): { pagina: number; limite: number } {
  const pagina = numero(ou(query.pagina, 1));
  const limite = numero(ou(query.limite, 20));
  exigir(pagina >= 1 && pagina <= 1_000_000 && Number.isInteger(pagina), "Página inválida.");
  exigir(
    limite >= 1 && limite <= 100 && Number.isInteger(limite),
    "O limite deve estar entre 1 e 100.",
  );
  return { pagina, limite };
}

const COM_FUSO =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2}(?::\d{2})?)$/i;
const SEM_FUSO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?$/;
const SO_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

function dataExiste(ano: string, mes: string, dia: string): boolean {
  const d = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  return d.getUTCFullYear() === Number(ano) && d.getUTCMonth() === Number(mes) - 1 && d.getUTCDate() === Number(dia);
}

function horaValida(h: string, m: string, s: string | undefined): boolean {
  return Number(h) <= 23 && Number(m) <= 59 && (s === undefined || Number(s) <= 59);
}

/**
 * Converte para data: número = epoch em ms; ISO com fuso; "AAAA-MM-DD" = meia-noite UTC;
 * ISO sem fuso = horário local do servidor. Devolve null quando inválida.
 */
export function data(valor: unknown): Date | null {
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor;
  if (typeof valor === "number") {
    const d = new Date(Math.trunc(valor));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof valor !== "string") return null;
  let m = COM_FUSO.exec(valor);
  if (m) {
    const [, ano, mes, dia, h, min, s, frac, fuso] = m;
    if (!dataExiste(ano!, mes!, dia!) || !horaValida(h!, min!, s)) return null;
    const ms = frac ? `.${frac.slice(0, 3).padEnd(3, "0")}` : "";
    const zona = fuso!.toUpperCase() === "Z" ? "Z" : fuso!.slice(0, 6);
    const d = new Date(`${ano}-${mes}-${dia}T${h}:${min}:${s ?? "00"}${ms}${zona}`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  m = SO_DATA.exec(valor);
  if (m) {
    const [, ano, mes, dia] = m;
    return dataExiste(ano!, mes!, dia!) ? new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia))) : null;
  }
  m = SEM_FUSO.exec(valor);
  if (m) {
    const [, ano, mes, dia, h, min, s, frac] = m;
    if (!dataExiste(ano!, mes!, dia!) || !horaValida(h!, min!, s)) return null;
    const ms = Number((frac ?? "0").slice(0, 3).padEnd(3, "0"));
    return new Date(Number(ano), Number(mes) - 1, Number(dia), Number(h), Number(min), Number(s ?? 0), ms);
  }
  return null;
}

/** ISO-8601 em UTC sem milissegundos quando eles são zero (ex.: 2030-01-01T10:00:00Z). */
export function isoInstante(d: Date): string {
  const iso = d.toISOString();
  return iso.endsWith(".000Z") ? `${iso.slice(0, -5)}Z` : iso;
}

/** Arredonda "meio para cima" com a quantidade de casas indicada. */
export function arredondar(valor: number, casas: number): number {
  const fator = 10 ** casas;
  const escalado = valor * fator;
  // Corrige erros de representação binária (ex.: 1.005 * 100 = 100.49999...).
  const corrigido = Math.round(Math.abs(escalado) * 1e6) / 1e6;
  return (Math.sign(escalado) * Math.floor(corrigido + 0.5)) / fator;
}

/** Formato básico de e-mail (algo@dominio.tld). */
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
