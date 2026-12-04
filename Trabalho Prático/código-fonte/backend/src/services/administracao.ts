/**
 * Operações do administrador: homologação, usuários, exclusão de pontos e os catálogos
 * de tipos de entidade e materiais. Toda alteração é auditada.
 */
import { ApiError, type Entrada, type Registro, type Usuario } from "../http/tipos";
import { registrarAuditoria } from "./auditoria";
import type { Contexto } from "./contexto";
import { aparar, EMAIL, exigir, id, ou, primeiro, selecionar, texto } from "./valores";

export type Homologacao = "homologarUsuario" | "homologarPonto" | "reverterRejeicaoUsuario";

/** Homologa/rejeita usuário ou ponto pendente, ou devolve um usuário rejeitado para pendente. */
export async function homologar(ctx: Contexto, r: Entrada, u: Usuario, op: Homologacao): Promise<Registro> {
  const alvo = id(r.params.id);
  const usuario = op !== "homologarPonto";
  const reverter = op === "reverterRejeicaoUsuario";
  const status = texto(r.body.status);
  exigir(reverter || ["HOMOLOGADO", "REJEITADO"].includes(status), "Dados inválidos");
  exigir(reverter || alvo !== u.id || status !== "REJEITADO", "Não é permitido rejeitar o próprio usuário");
  return ctx.db.transacao(async () => {
    const linha = primeiro(
      reverter
        ? await ctx.db.query(`admin.${op}Resultado`, alvo)
        : await ctx.db.query(`admin.${op}Resultado`, status, alvo),
      usuario
        ? reverter ? "Usuário rejeitado não encontrado." : "Usuário pendente não encontrado"
        : "Ponto pendente não encontrado ou gestor não homologado",
    );
    const acao = reverter
      ? "REVERTER_REJEICAO_USUARIO"
      : `${status === "HOMOLOGADO" ? "HOMOLOGAR_" : "REJEITAR_"}${usuario ? "USUARIO" : "PONTO"}`;
    const campo = usuario ? "tipo_perfil" : "gestor_id";
    const antes = { ...selecionar(linha, "nome", campo), status_homologacao: reverter ? "REJEITADO" : "PENDENTE" };
    const depois = { ...selecionar(linha, "nome", campo), status_homologacao: reverter ? "PENDENTE" : status };
    const descricao = reverter
      ? `Rejeição do usuário ${String(linha.nome)} (#${alvo}) desfeita. Usuário voltou para Pendente.`
      : `${usuario ? "Usuário " : "Ponto de coleta "}${String(linha.nome)} (#${alvo}) ${status === "HOMOLOGADO" ? "homologado." : "rejeitado."}`;
    await registrarAuditoria(ctx.db, u, {
      acao,
      entidade: usuario ? "USUARIO" : "PONTO_COLETA",
      registroId: alvo,
      descricao,
      antes,
      depois,
    });
    return {
      mensagem: reverter
        ? "Rejeição revertida com sucesso."
        : usuario ? "Homologação do usuário atualizada" : "Homologação do ponto atualizada",
      [usuario ? "usuario" : "ponto"]: usuario ? linha : selecionar(linha, "id", "nome", "status_homologacao"),
    };
  });
}

export async function editarUsuario(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const alvo = id(r.params.id);
  const nome = aparar(r.body.nome);
  const email = aparar(r.body.email);
  exigir(nome !== "" && email !== "", "Informe o nome e o e-mail do usuário.");
  exigir(EMAIL.test(email), "Informe um e-mail válido.");
  return ctx.db.transacao(async () => {
    const antes = primeiro(
      await ctx.db.query("adminUsuarios.editarUsuarioAdminUsuarioExistente", alvo),
      "Usuário não encontrado.",
    );
    const [linha = {}] = await ctx.db.query("adminUsuarios.editarUsuarioAdminResultado", nome, email, alvo);
    await registrarAuditoria(ctx.db, u, {
      acao: "EDITAR_USUARIO",
      entidade: "USUARIO",
      registroId: alvo,
      descricao: `Usuário ${String(linha.nome)} (#${alvo}) editado.`,
      antes: selecionar(antes, "nome", "email", "tipo_perfil", "status_homologacao"),
      depois: selecionar(linha, "nome", "email", "tipo_perfil", "status_homologacao"),
    });
    return { mensagem: "Usuário atualizado com sucesso.", usuario: linha };
  });
}

export async function excluirUsuario(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const alvo = id(r.params.id);
  if (alvo === u.id) throw new ApiError(403, "Você não pode excluir sua própria conta.");
  return ctx.db.transacao(async () => {
    const linha = primeiro(
      await ctx.db.query("adminUsuarios.excluirUsuarioAdminResultadoUsuario", alvo),
      "Usuário não encontrado.",
    );
    if ((await ctx.db.query("adminUsuarios.excluirUsuarioAdminResultadoPontos", alvo)).length > 0)
      throw new ApiError(409, "Não é possível excluir este usuário porque ele está vinculado a um ponto de coleta.");
    await ctx.db.query("adminUsuarios.excluirUsuarioAdminConsulta3", alvo);
    await registrarAuditoria(ctx.db, u, {
      acao: "EXCLUIR_USUARIO",
      entidade: "USUARIO",
      registroId: alvo,
      descricao: `Usuário ${String(linha.nome)} (#${alvo}) excluído.`,
      antes: selecionar(linha, "nome", "email", "tipo_perfil", "status_homologacao"),
      depois: null,
    });
    return { mensagem: "Usuário excluído com sucesso.", usuario: selecionar(linha, "id", "nome") };
  });
}

export async function excluirPonto(ctx: Contexto, r: Entrada, u: Usuario): Promise<Registro> {
  const alvo = id(r.params.id);
  return ctx.db.transacao(async () => {
    const linha = primeiro(await ctx.db.query("admin.excluirPontoAdminResultado", alvo), "Ponto de coleta não encontrado.");
    const categorias = await ctx.db.query("admin.excluirPontoAdminMateriaisExistentes", alvo);
    await ctx.db.query("admin.excluirPontoAdminConsulta3", alvo);
    await ctx.db.query("admin.excluirPontoAdminConsulta4", alvo);
    await registrarAuditoria(ctx.db, u, {
      acao: "EXCLUIR_PONTO",
      entidade: "PONTO_COLETA",
      registroId: alvo,
      descricao: `Ponto de coleta ${String(linha.nome)} (#${alvo}) excluído.`,
      antes: { ...linha, materiais: categorias.map((c) => c.nome) },
      depois: null,
    });
    return { mensagem: "Ponto de coleta excluído com sucesso.", ponto: selecionar(linha, "id", "nome") };
  });
}

export type Catalogo = "TipoEntidade" | "Material";
export type AcaoCatalogo = "criar" | "editar" | "excluir";

/** CRUD dos catálogos de tipos de entidade e de materiais (categorias). */
export async function alterarCatalogo(
  ctx: Contexto,
  r: Entrada,
  u: Usuario,
  acaoCatalogo: AcaoCatalogo,
  catalogo: Catalogo,
): Promise<Registro> {
  const tipo = catalogo === "TipoEntidade";
  const criar = acaoCatalogo === "criar";
  const editar = acaoCatalogo === "editar";
  const rotulo = tipo ? "Tipo de entidade" : "Material";
  const nome = aparar(r.body.nome);
  const alvo = criar ? 0 : id(r.params.id);
  if (criar || editar) {
    exigir(nome !== "", tipo ? "Informe o nome do tipo de entidade." : "Informe o nome do material.");
    exigir(
      nome.length <= (tipo ? 50 : 80),
      tipo ? "O tipo de entidade deve ter no máximo 50 caracteres." : "O nome do material deve ter no máximo 80 caracteres.",
    );
  }
  const chave = `adminCategorias.${acaoCatalogo}${catalogo}`;
  return ctx.db.transacao(async () => {
    let antes: Registro | null = null;
    if (!criar)
      antes = primeiro(
        await ctx.db.query(`${chave}${editar ? (tipo ? "Atual" : "MaterialExistente") : "Existente"}`, alvo),
        tipo ? "Tipo de entidade não encontrado." : "Material não encontrado.",
      );
    if (criar && !tipo && (await ctx.db.query(`${chave}Existente`, nome)).length > 0)
      throw new ApiError(409, "Esse material já está cadastrado.");
    if (editar && (await ctx.db.query(`${chave}Duplicado`, nome, alvo)).length > 0)
      throw new ApiError(409, tipo ? "Já existe outro tipo de entidade com esse nome." : "Já existe outro material com esse nome.");

    let linha: Registro;
    let pontosAtualizados = 0;
    if (criar) {
      const [criado] = tipo
        ? await ctx.db.query(`${chave}Resultado`, nome)
        : await ctx.db.query(`${chave}Resultado`, nome, ou(aparar(r.body.descricao), null));
      if (!criado)
        throw new ApiError(409, tipo ? "Esse tipo de entidade já está cadastrado." : "Esse material já está cadastrado.");
      linha = criado;
    } else if (editar) {
      const [atualizado = {}] = await ctx.db.query(`${chave}Resultado`, nome, alvo);
      // Pontos guardam o nome do tipo (texto): renomear o tipo atualiza os pontos.
      if (tipo) pontosAtualizados = await ctx.db.updateCount(`${chave}PontosAtualizados`, nome, antes!.nome);
      linha = atualizado;
    } else {
      const vinculados = await ctx.db.query(`${chave}Vinculados`, tipo ? antes!.nome : alvo);
      if (vinculados.length > 0)
        throw new ApiError(
          409,
          `Não é possível excluir este ${tipo ? "tipo de entidade" : "material"} porque ele está sendo utilizado por pontos de coleta.`,
          { pontos_vinculados: vinculados.map((v) => v.nome), quantidade_pontos: vinculados.length },
        );
      await ctx.db.query(`${chave}Consulta3`, alvo);
      linha = antes!;
    }

    const registroId = criar ? linha.id : alvo;
    const descricao = editar
      ? `${rotulo} "${String(antes!.nome)}" renomeado para "${String(linha.nome)}".`
      : `${rotulo} "${String(linha.nome)}" (#${String(registroId)}) ${criar ? "cadastrado." : "excluído."}`;
    let depois: Registro | null = criar || editar ? { ...linha } : null;
    if (tipo && editar) {
      antes = { id: alvo, nome: antes!.nome };
      depois = { id: alvo, nome: linha.nome, pontos_atualizados: pontosAtualizados };
    }
    await registrarAuditoria(ctx.db, u, {
      acao: `${criar ? "CRIAR_" : editar ? "EDITAR_" : "EXCLUIR_"}${tipo ? "TIPO_ENTIDADE" : "MATERIAL"}`,
      entidade: tipo ? "TIPO_ENTIDADE" : "CATEGORIA_MATERIAL",
      registroId,
      descricao,
      antes,
      depois,
    });
    if (!criar && !editar) return { mensagem: `${rotulo} "${String(linha.nome)}" excluído com sucesso.` };
    const resposta: Registro = {
      mensagem: `${rotulo}${criar ? " cadastrado com sucesso." : " atualizado com sucesso."}`,
      [tipo ? "tipo" : "material"]: linha,
    };
    if (tipo && editar) resposta.pontos_atualizados = pontosAtualizados;
    return resposta;
  });
}
