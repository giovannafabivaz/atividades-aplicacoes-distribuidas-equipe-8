/** Configuração do Jest: executa os testes TypeScript de Testes/ com ts-jest. */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/Testes"],
  testMatch: ["**/*.test.ts"],
};
