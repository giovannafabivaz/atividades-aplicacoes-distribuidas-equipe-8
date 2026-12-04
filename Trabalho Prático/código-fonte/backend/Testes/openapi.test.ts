/**
 * Garante que openapi.yaml documenta exatamente as rotas registradas, com o status de
 * sucesso correto. Leitura simples do YAML por indentação (sem dependência extra).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rotas } from "../src/routes";

type Documentado = Map<string, Set<string>>; // "get /agendamentos/{id}" -> códigos

function lerOpenApi(): Documentado {
  const linhas = readFileSync(join(__dirname, "..", "openapi.yaml"), "utf8").split("\n");
  const doc: Documentado = new Map();
  let emPaths = false;
  let caminho = "";
  let operacao = "";
  for (const linha of linhas) {
    if (/^paths:/.test(linha)) {
      emPaths = true;
      continue;
    }
    if (!emPaths) continue;
    const p = /^ {2}(\/\S*):\s*$/.exec(linha);
    if (p) {
      caminho = p[1]!;
      operacao = "";
      continue;
    }
    const m = /^ {4}(get|post|put|patch|delete):\s*$/.exec(linha);
    if (m) {
      operacao = `${m[1]} ${caminho}`;
      doc.set(operacao, new Set());
      continue;
    }
    const s = /^ {8}"(\d{3})":/.exec(linha);
    if (s && operacao) doc.get(operacao)!.add(s[1]!);
  }
  return doc;
}

const doc = lerOpenApi();
const registradas = rotas.map((r) => ({
  chave: `${r.metodo} ${r.caminho.replace(/^\/api/, "").replace(/:(\w+)/g, "{$1}")}`,
  status: String(r.status ?? 200),
}));

describe("openapi.yaml", () => {
  test.each(registradas)("documenta $chave com status $status", ({ chave, status }) => {
    expect(doc.has(chave)).toBe(true);
    expect([...doc.get(chave)!]).toContain(status);
  });

  test("não documenta rotas inexistentes", () => {
    const chaves = new Set(registradas.map((r) => r.chave));
    expect([...doc.keys()].filter((k) => !chaves.has(k))).toEqual([]);
  });
});
