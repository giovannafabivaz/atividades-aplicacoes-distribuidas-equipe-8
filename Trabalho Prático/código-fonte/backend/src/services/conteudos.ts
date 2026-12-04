/**
 * Conteúdo educativo (tabela conteudo_educativo): leitura pública e cadastro, edição e
 * exclusão pelo administrador. A categoria de material é opcional.
 */
import { ApiError, type Entrada, type Registro } from "../http/tipos";
import type { Contexto } from "./contexto";
import { aparar, exigir, id, idPositivo, primeiro } from "./valores";

interface DadosConteudo {
  titulo: string;
  tipo: string;
  corpo: string;
  categoria: number | null;
}

function lerDados(r: Entrada): DadosConteudo {
  const titulo = aparar(r.body.titulo);
  const tipo = aparar(r.body.tipo);
  const corpo = aparar(r.body.corpo_texto);
  const bruta = r.body.categoria_id;
  const semCategoria = bruta === null || bruta === undefined || bruta === "";
  exigir(titulo.length >= 3 && titulo.length <= 150, "Informe um título com 3 a 150 caracteres.");
  exigir(tipo.length >= 2 && tipo.length <= 50, "Informe o tipo do conteúdo (2 a 50 caracteres).");
  exigir(corpo.length >= 10 && corpo.length <= 10000, "Informe o texto do conteúdo com 10 a 10.000 caracteres.");
  exigir(semCategoria || idPositivo(bruta), "Categoria de material inválida.");
  return { titulo, tipo, corpo, categoria: semCategoria ? null : id(bruta) };
}

async function exigirCategoria(ctx: Contexto, categoria: number | null): Promise<void> {
  if (categoria !== null && (await ctx.db.query("conteudos.categoriaExiste", categoria)).length === 0)
    throw new ApiError(400, "Categoria de material não encontrada.");
}

export async function criarConteudo(ctx: Contexto, r: Entrada): Promise<Registro> {
  const d = lerDados(r);
  await exigirCategoria(ctx, d.categoria);
  const linha = primeiro(
    await ctx.db.query("conteudos.criar", d.titulo, d.tipo, d.corpo, d.categoria),
    "Conteúdo não encontrado",
  );
  return { mensagem: "Conteúdo cadastrado com sucesso.", conteudo: linha };
}

export async function atualizarConteudo(ctx: Contexto, r: Entrada): Promise<Registro> {
  const alvo = id(r.params.id);
  const d = lerDados(r);
  await exigirCategoria(ctx, d.categoria);
  const linha = primeiro(
    await ctx.db.query("conteudos.atualizar", d.titulo, d.tipo, d.corpo, d.categoria, alvo),
    "Conteúdo não encontrado",
  );
  return { mensagem: "Conteúdo atualizado com sucesso.", conteudo: linha };
}

export async function excluirConteudo(ctx: Contexto, r: Entrada): Promise<null> {
  primeiro(await ctx.db.query("conteudos.excluir", id(r.params.id)), "Conteúdo não encontrado");
  return null;
}
