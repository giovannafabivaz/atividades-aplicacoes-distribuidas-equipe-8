import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { CrudDAO } from "../CrudDAO.ts";
import { ConsultasDAO } from "../ConsultasDAO.ts";
import { exigirRegistro, lerId, rotasCrud } from "../rotasCrud.ts";

export function rotasBiblioteca(banco: DatabaseSync) {
  const rotas = Router();
  const consultas = new ConsultasDAO(banco);
  const autores = new CrudDAO(banco, "autores");

  rotas.get("/autores/:id/livros", (req, res) => {
    const id = lerId(req.params.id);
    exigirRegistro(autores.buscar(id));
    res.json(consultas.livrosPorAutor(id));
  });
  rotas.use("/autores", rotasCrud(autores, { nome: "texto", nacionalidade: "texto" }));
  rotas.use("/livros", rotasCrud(new CrudDAO(banco, "livros"), {
    titulo: "texto", ano_publicacao: "inteiro", id_autor: "inteiro",
  }));

  return rotas;
}
