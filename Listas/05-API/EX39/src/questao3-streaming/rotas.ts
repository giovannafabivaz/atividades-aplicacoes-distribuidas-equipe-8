import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { AssinaturaDAO, CategoriaDAO, FilmeDAO } from "../CrudDAO.ts";
import { exigirRegistro, lerId, rotasCrud } from "../rotasCrud.ts";

export function rotasStreaming(banco: DatabaseSync) {
  const rotas = Router();
  const categorias = new CategoriaDAO(banco);
  const filmes = new FilmeDAO(banco);

  rotas.get("/categorias/:id/filmes", (req, res) => {
    const id = lerId(req.params.id);
    exigirRegistro(categorias.buscar(id));
    res.json(filmes.listarPorCategoria(id));
  });
  rotas.use("/categorias", rotasCrud(categorias, { nome: "texto" }));
  rotas.use("/filmes", rotasCrud(filmes, {
    titulo: "texto", ano_lancamento: "inteiro", id_categoria: "inteiro",
  }));
  rotas.use("/assinaturas", rotasCrud(new AssinaturaDAO(banco), {
    assinante: "texto", plano: "texto", inicio: "data",
  }));

  return rotas;
}
