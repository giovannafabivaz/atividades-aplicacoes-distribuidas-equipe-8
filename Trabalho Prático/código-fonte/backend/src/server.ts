/** Ponto de entrada: conecta ao PostgreSQL e sobe a API na porta configurada. */
import { criarApp } from "./app";
import { configuracaoBanco, impactoAutomatico, porta, segredoJwt } from "./config/ambiente";
import { PgRepositorio } from "./db/repositorio";
import { jwtHs256 } from "./security/jwt";

const db = new PgRepositorio(configuracaoBanco());
const app = criarApp({ db, jwt: jwtHs256, impactoAutomatico: impactoAutomatico() });

if (!segredoJwt()) console.warn("Aviso: JWT_SECRET não configurado; login e rotas protegidas não funcionarão.");

const servidor = app.listen(porta(), () => {
  console.log(`API EcoLog rodando na porta ${porta()}`);
});

function encerrar(): void {
  servidor.close(() => {
    void db.encerrar().finally(() => process.exit(0));
  });
}
process.on("SIGTERM", encerrar);
process.on("SIGINT", encerrar);
