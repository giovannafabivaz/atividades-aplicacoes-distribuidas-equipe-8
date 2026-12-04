import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { CrudDAO } from "../CrudDAO.ts";
import { rotasCrud } from "../rotasCrud.ts";

export function rotasHotel(banco: DatabaseSync) {
  const rotas = Router();

  rotas.use("/quartos", rotasCrud(new CrudDAO(banco, "quartos"), {
    numero: "texto", tipo: "texto", diaria: "dinheiro",
  }));
  rotas.use("/hospedes", rotasCrud(new CrudDAO(banco, "hospedes"), {
    nome: "texto", documento: "texto",
  }));
  rotas.use("/reservas", rotasCrud(new CrudDAO(banco, "reservas"), {
    id_quarto: "inteiro", id_hospede: "inteiro", entrada: "data", saida: "data", total: "dinheiro",
  }, true));

  return rotas;
}
