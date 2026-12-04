import express from "express";
import type { ErrorRequestHandler } from "express";
import { abrirBanco } from "./ConnectionFactory.ts";
import { ErroHttp } from "./rotasCrud.ts";
import { rotasBiblioteca } from "./questao1-biblioteca/rotas.ts";
import { rotasHotel } from "./questao2-hotel/rotas.ts";
import { rotasStreaming } from "./questao3-streaming/rotas.ts";
import { rotasOficina } from "./questao4-oficina/rotas.ts";
import { rotasFestival } from "./questao5-festival/rotas.ts";

const app = express();
const banco = abrirBanco();

app.use(express.json());
app.use("/biblioteca", rotasBiblioteca(banco));
app.use("/hotel", rotasHotel(banco));
app.use("/streaming", rotasStreaming(banco));
app.use("/oficina", rotasOficina(banco));
app.use("/festival", rotasFestival(banco));

app.use((_req, res) => {
  res.status(404).json({ mensagem: "Rota não encontrada." });
});

const tratarErro: ErrorRequestHandler = (erro: unknown, req, res, next) => {
  if (res.headersSent) return next(erro);
  if (erro instanceof ErroHttp) {
    res.status(erro.status).json({ mensagem: erro.message });
    return;
  }
  if (erro instanceof SyntaxError && "status" in erro && erro.status === 400) {
    res.status(400).json({ mensagem: "JSON inválido." });
    return;
  }
  if (erro instanceof Error && "errcode" in erro) {
    if (erro.errcode === 275) {
      res.status(400).json({ mensagem: "A saída deve ser posterior à entrada." });
      return;
    }
    if (erro.errcode === 787 || erro.errcode === 1811 || erro.errcode === 2067) {
      res.status(409).json({ mensagem: "O registro conflita com um vínculo ou valor já cadastrado." });
      return;
    }
  }
  console.error(erro);
  res.status(500).json({ mensagem: "Erro interno do servidor." });
};

app.use(tratarErro);

const porta = Number(process.env.PORT ?? 3000);
export const servidor = app.listen(porta, () => {
  const endereco = servidor.address();
  if (endereco && typeof endereco === "object") {
    console.log(`API disponível em http://localhost:${endereco.port}`);
  }
});
