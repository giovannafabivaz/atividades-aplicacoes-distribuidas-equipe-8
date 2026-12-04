/**
 * Monta a aplicação Express a partir da tabela de rotas. Recebe as dependências por parâmetro
 * para que os testes usem um banco simulado (sem PostgreSQL) e um JWT falso.
 */
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { CORPO_INVALIDO, criarHandler, padraoDoCaminho } from "./http/rota";
import { ApiError } from "./http/tipos";
import { rotas } from "./routes";
import type { Contexto } from "./services/contexto";

export function criarApp(ctx: Contexto): express.Express {
  const app = express();
  app.disable("x-powered-by");

  // CORS antes de tudo, para que respostas de erro (401, 404, 405) também tragam o cabeçalho.
  app.use(
    cors({
      origin: "*",
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      maxAge: 1800,
      optionsSuccessStatus: 200,
    }),
  );

  // JSON inválido não interrompe aqui: a rota primeiro autentica e depois responde 400.
  app.use(express.json({ limit: "1mb" }));
  app.use((erro: unknown, req: Request, _res: Response, next: NextFunction) => {
    if (erro instanceof SyntaxError || (typeof erro === "object" && erro !== null && (erro as { type?: string }).type === "entity.parse.failed")) {
      (req as unknown as Record<symbol, unknown>)[CORPO_INVALIDO] = true;
      req.body = undefined;
      return next();
    }
    next(erro);
  });

  app.get("/", (_req, res) => {
    res.json({ mensagem: "API EcoLog funcionando!" });
  });

  for (const rota of rotas) app[rota.metodo](rota.caminho, criarHandler(ctx, rota));

  // Caminho conhecido com método errado → 405; caminho desconhecido → 404. Sempre em JSON.
  const padroes = [{ padrao: /^\/?$/, metodo: "get" }, ...rotas.map((r) => ({ padrao: padraoDoCaminho(r.caminho), metodo: r.metodo }))];
  app.use((req: Request, res: Response) => {
    const existe = padroes.some((p) => p.padrao.test(req.path));
    if (existe) res.status(405).json({ erro: "Método não permitido" });
    else res.status(404).json({ erro: "Endpoint não encontrado" });
  });

  // Tratamento único de erros: ApiError com seu status; o resto vira 500 sem expor detalhes.
  app.use((erro: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (erro instanceof ApiError) {
      res.status(erro.status).json(erro.payload());
      return;
    }
    const status = (erro as { status?: number })?.status;
    if (status === 413) {
      res.status(413).json({ erro: "Corpo da requisição muito grande" });
      return;
    }
    console.error(erro);
    res.status(500).json({ erro: (res.locals.mensagemErro as string | undefined) ?? "Erro interno" });
  });

  return app;
}
