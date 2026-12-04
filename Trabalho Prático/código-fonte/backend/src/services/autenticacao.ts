/** Login, cadastro, autenticação por token e edição do próprio perfil. */
import { ApiError, type Entrada, type Registro, type Usuario } from "../http/tipos";
import { conferir, gerarHash } from "../security/senha";
import type { Contexto } from "./contexto";
import { documentoValido } from "./documentos";
import { aparar, EMAIL, exigir, ou, primeiro, selecionar, texto } from "./valores";

function paraUsuario(linha: Registro): Usuario {
  return {
    id: Number(linha.id),
    nome: String(linha.nome ?? ""),
    perfil: String(linha.tipo_perfil ?? ""),
    homologacao: String(linha.status_homologacao ?? ""),
    dados: linha,
  };
}

/** Valida "Authorization: Bearer <token>" e recarrega o usuário do banco. */
export async function autenticar(ctx: Contexto, authorization: string | undefined): Promise<Usuario> {
  if (!authorization || !authorization.startsWith("Bearer ")) throw new ApiError(401, "Token não informado");
  try {
    const id = ctx.jwt.verificar(authorization.slice(7));
    const [linha] = await ctx.db.query("usuarios.buscarPorId", id);
    if (!linha) throw new ApiError(401, "Usuário não encontrado");
    return paraUsuario(linha);
  } catch (erro) {
    if (erro instanceof ApiError) throw erro;
    throw new ApiError(401, "Token inválido ou expirado");
  }
}

export async function login(ctx: Contexto, r: Entrada): Promise<Registro> {
  const email = aparar(r.body.email).toLowerCase();
  const senha = texto(r.body.senha);
  exigir(email !== "" && senha !== "", "Email e senha são obrigatórios");
  const [usuario] = await ctx.db.query("usuarios.buscarParaLogin", email);
  if (!usuario || !(await conferir(senha, texto(usuario.senha_hash))))
    throw new ApiError(401, "Email ou senha inválidos");
  return {
    mensagem: "Login realizado com sucesso",
    token: ctx.jwt.emitir(Number(usuario.id), texto(usuario.tipo_perfil)),
    usuario: selecionar(usuario, "id", "nome", "email", "tipo_perfil", "status_homologacao"),
  };
}

export async function cadastrar(ctx: Contexto, r: Entrada): Promise<Registro> {
  const nome = aparar(r.body.nome);
  const email = aparar(r.body.email).toLowerCase();
  const senha = texto(r.body.senha);
  const perfil = texto(ou(r.body.tipo_perfil, "CIDADAO"));
  exigir(nome !== "" && email !== "" && senha !== "", "Nome, email e senha são obrigatórios");
  exigir(EMAIL.test(email), "Email inválido");
  exigir(senha.length >= 8 && senha.length <= 72, "A senha deve ter entre 8 e 72 caracteres");
  exigir(["CIDADAO", "GESTOR"].includes(perfil), "Tipo de perfil não permitido");
  if ("documento" in r.body) {
    const documento = r.body.documento;
    exigir(typeof documento === "string" && documentoValido(documento), "CPF/CNPJ inválido.");
  }
  if ((await ctx.db.query("usuarios.emailExiste", email)).length > 0) throw new ApiError(409, "Email já cadastrado");
  const [usuario] = await ctx.db.query("usuarios.criar", nome, email, await gerarHash(senha), perfil);
  return {
    mensagem: "Usuário cadastrado com sucesso",
    usuario: selecionar(usuario ?? {}, "id", "nome", "email", "tipo_perfil", "status_homologacao", "data_cadastro"),
  };
}

const NOME = /^\p{L}[\p{L} .'-]{1,99}$/u;

/** PATCH /usuarios/me: nome e/ou telefone (só dígitos, com DDD; vazio apaga). */
export async function atualizarPerfil(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const temNome = "nome" in r.body;
  const temTelefone = "telefone" in r.body;
  exigir(temNome || temTelefone, "Informe o nome ou o telefone para atualizar.");
  let nome: string | null = null;
  if (temNome) {
    nome = aparar(r.body.nome).replace(/\s+/g, " ");
    exigir(NOME.test(nome), "Informe um nome válido, com 2 a 100 letras.");
  }
  let telefone: string | null = null;
  if (temTelefone) {
    const bruto = r.body.telefone;
    exigir(bruto === null || typeof bruto === "string", "Telefone inválido.");
    const valor = aparar(bruto);
    exigir(/^[0-9()+\s.-]*$/.test(valor), "Telefone deve conter apenas números.");
    let digitos = valor.replace(/\D/g, "");
    if (digitos.length === 13 && digitos.startsWith("55")) digitos = digitos.slice(2);
    exigir(digitos === "" || /^[1-9]{2}9?[0-9]{8}$/.test(digitos), "Informe o telefone com DDD (10 ou 11 dígitos).");
    telefone = digitos === "" ? null : digitos;
  }
  const linha = primeiro(
    await ctx.db.query("usuarios.atualizarPerfil", nome, temTelefone, telefone, u.id),
    "Usuário não encontrado",
  );
  return { mensagem: "Perfil atualizado com sucesso", usuario: linha };
}
