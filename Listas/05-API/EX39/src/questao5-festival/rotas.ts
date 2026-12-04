import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import { CrudDAO } from "../CrudDAO.ts";
import { ConsultasDAO } from "../ConsultasDAO.ts";
import { dataValida, ErroHttp, rotasCrud } from "../rotasCrud.ts";

export function rotasFestival(banco: DatabaseSync) {
  const rotas = Router();
  const consultas = new ConsultasDAO(banco);

  rotas.use("/palcos", rotasCrud(new CrudDAO(banco, "palcos"), {
    nome: "texto", capacidade: "inteiro",
  }));
  rotas.use("/artistas", rotasCrud(new CrudDAO(banco, "artistas"), {
    nome: "texto", genero_musical: "texto",
  }));
  rotas.use("/apresentacoes", rotasCrud(new CrudDAO(banco, "apresentacoes"), {
    id_palco: "inteiro", id_artista: "inteiro", data_apresentacao: "data", horario: "horario", duracao: "inteiro",
  }));
  rotas.get("/programacao/:data", (req, res) => {
    const { data } = req.params;
    if (!dataValida(data)) throw new ErroHttp(400, "Informe uma data válida no formato AAAA-MM-DD.");
    res.json(consultas.programacao(data));
  });

  return rotas;
}
