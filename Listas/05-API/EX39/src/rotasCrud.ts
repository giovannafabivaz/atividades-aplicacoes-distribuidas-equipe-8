import { Router } from "express";
import type { CrudDAO } from "./CrudDAO.ts";

export class ErroHttp extends Error {
  readonly status: number;

  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}

export function inteiroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;
}

export function lerId(valor: string) {
  const id = Number(valor);
  if (!/^\d+$/.test(valor) || !inteiroPositivo(id)) {
    throw new ErroHttp(400, "Informe um ID inteiro positivo.");
  }
  return id;
}

export function dataValida(valor: unknown): valor is string {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(valor);
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export const validadores = {
  texto: (valor: unknown) => typeof valor === "string" && valor.trim().length > 0,
  inteiro: inteiroPositivo,
  dinheiro: (valor: unknown) => typeof valor === "number" && Number.isFinite(valor) && valor >= 0,
  data: dataValida,
  horario: (valor: unknown) => typeof valor === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(valor),
};

type Campos = Record<string, keyof typeof validadores>;

export function lerDados(corpo: unknown, campos: Campos, parcial = false) {
  if (typeof corpo !== "object" || corpo === null || Array.isArray(corpo)) {
    throw new ErroHttp(400, "Informe um objeto JSON.");
  }

  const entrada = corpo as Record<string, unknown>;
  for (const campo of Object.keys(entrada)) {
    if (!Object.hasOwn(campos, campo)) throw new ErroHttp(400, `Campo desconhecido: ${campo}.`);
  }

  const dados: Record<string, string | number> = {};
  for (const [campo, tipo] of Object.entries(campos)) {
    if (parcial && !Object.hasOwn(entrada, campo)) continue;
    const valor = entrada[campo];
    if (!validadores[tipo](valor)) throw new ErroHttp(400, `Campo inválido: ${campo}.`);
    dados[campo] = typeof valor === "string" ? valor.trim() : valor as number;
  }

  if (Object.keys(dados).length === 0) throw new ErroHttp(400, "Informe pelo menos um campo.");
  return dados;
}

export function exigirRegistro<T>(registro: T | undefined): T {
  if (registro === undefined) throw new ErroHttp(404, "Registro não encontrado.");
  return registro;
}

export function rotasCrud(dao: CrudDAO, campos: Campos, putParcial = false) {
  const rotas = Router();

  rotas.get("/", (_req, res) => {
    res.json(dao.listar());
  });
  rotas.get("/:id", (req, res) => {
    res.json(exigirRegistro(dao.buscar(lerId(req.params.id))));
  });
  rotas.post("/", (req, res) => {
    res.status(201).json(dao.criar(lerDados(req.body, campos)));
  });
  rotas.put("/:id", (req, res) => {
    const id = lerId(req.params.id);
    res.json(exigirRegistro(dao.atualizar(id, lerDados(req.body, campos, putParcial))));
  });
  rotas.delete("/:id", (req, res) => {
    const id = lerId(req.params.id);
    if (!dao.excluir(id)) throw new ErroHttp(404, "Registro não encontrado.");
    res.status(204).end();
  });

  return rotas;
}
