/** Hash de senha com bcrypt (custo 12). Só os primeiros 72 bytes contam (a senha é limitada a 72 caracteres). */
import bcrypt from "bcryptjs";

const CUSTO = 12;

export function gerarHash(senha: string): Promise<string> {
  return bcrypt.hash(senha, CUSTO);
}

export async function conferir(senha: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(senha, hash);
  } catch {
    return false;
  }
}
