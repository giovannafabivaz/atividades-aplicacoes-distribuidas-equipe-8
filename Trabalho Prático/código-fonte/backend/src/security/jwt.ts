/**
 * JWT HS256 sem estado: claims id, tipo_perfil, iat e exp (2 horas).
 * Compatível com os tokens emitidos pelo back-end Java (mesmo algoritmo e mesmas claims).
 */
import jwt from "jsonwebtoken";
import { segredoJwt } from "../config/ambiente";
import { ApiError } from "../http/tipos";

const VALIDADE_SEGUNDOS = 7200;

export interface ServicoJwt {
  emitir(id: number, perfil: string): string;
  /** Devolve o id do usuário ou lança 401 "Token inválido ou expirado". */
  verificar(token: string): number;
}

export const jwtHs256: ServicoJwt = {
  emitir(id, perfil) {
    const segredo = segredoJwt();
    if (!segredo) throw new Error("JWT_SECRET não configurado");
    return jwt.sign({ id, tipo_perfil: perfil }, segredo, {
      algorithm: "HS256",
      expiresIn: VALIDADE_SEGUNDOS,
    });
  },

  verificar(token) {
    try {
      const segredo = segredoJwt();
      if (!segredo) throw new Error("JWT_SECRET não configurado");
      const claims = jwt.verify(token, segredo, { algorithms: ["HS256"] });
      if (
        typeof claims !== "object" ||
        typeof claims.exp !== "number" ||
        typeof claims.id !== "number" ||
        !Number.isInteger(claims.id) ||
        claims.id <= 0
      )
        throw new Error("Claims inválidas");
      return claims.id;
    } catch {
      throw new ApiError(401, "Token inválido ou expirado");
    }
  },
};
