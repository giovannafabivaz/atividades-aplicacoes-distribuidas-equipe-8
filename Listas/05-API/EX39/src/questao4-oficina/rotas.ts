import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { CrudDAO } from "../CrudDAO.ts";
import { exigirRegistro, lerDados, lerId, rotasCrud } from "../rotasCrud.ts";

export function rotasOficina(banco: DatabaseSync) {
  const rotas = Router();
  const ordens = new CrudDAO(banco, "ordens_servico");

  rotas.use("/clientes", rotasCrud(new CrudDAO(banco, "clientes"), {
    nome: "texto", telefone: "texto",
  }));
  rotas.use("/veiculos", rotasCrud(new CrudDAO(banco, "veiculos"), {
    placa: "texto", modelo: "texto", id_cliente: "inteiro",
  }));
  rotas.patch("/ordens-servico/:id/status", (req, res) => {
    const id = lerId(req.params.id);
    res.json(exigirRegistro(ordens.atualizar(id, lerDados(req.body, { status: "texto" }))));
  });
  rotas.use("/ordens-servico", rotasCrud(ordens, {
    id_veiculo: "inteiro", descricao: "texto", valor: "dinheiro", status: "texto",
  }));

  return rotas;
}
