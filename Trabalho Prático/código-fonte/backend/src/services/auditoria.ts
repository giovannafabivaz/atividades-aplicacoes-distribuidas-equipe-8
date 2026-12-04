/** Registro das ações administrativas e operacionais em historico_atividades. */
import type { Repositorio } from "../db/repositorio";
import type { Registro, Usuario } from "../http/tipos";

export interface EventoAuditoria {
  acao: string;
  entidade: string;
  registroId: unknown;
  descricao: string;
  antes: unknown;
  depois: unknown;
}

/** Busca o responsável no banco e grava o evento. */
export async function registrarAuditoria(db: Repositorio, usuario: Usuario, evento: EventoAuditoria): Promise<void> {
  const [responsavel] = await db.query("auditoria.buscarResponsavel", usuario.id);
  if (!responsavel) throw new Error("Responsável administrativo não encontrado.");
  await registrarComResponsavel(db, usuario, responsavel, evento);
}

/** Grava o evento com um responsável já carregado (evita consulta repetida). */
export async function registrarComResponsavel(
  db: Repositorio,
  usuario: Usuario,
  responsavel: Registro,
  evento: EventoAuditoria,
): Promise<void> {
  if (usuario.perfil !== responsavel.tipo_perfil) throw new Error("Perfil incompatível");
  await db.query(
    "auditoria.inserir",
    usuario.id,
    responsavel.nome,
    usuario.perfil,
    evento.acao,
    evento.entidade,
    String(evento.registroId),
    evento.descricao,
    evento.antes == null ? null : JSON.stringify(evento.antes),
    evento.depois == null ? null : JSON.stringify(evento.depois),
  );
}
