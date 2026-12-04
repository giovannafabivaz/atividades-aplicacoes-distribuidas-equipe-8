const pool = require("../config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

async function login(req, res) {
  try {
    const { email, senha } = req.body || {};

    if (typeof email !== "string" || typeof senha !== "string") {
      return res.status(400).json({
        erro: "Email e senha são obrigatórios"
      });
    }

    const emailNormalizado = email.trim().toLowerCase();

    if (!emailNormalizado || !senha) {
      return res.status(400).json({
        erro: "Email e senha são obrigatórios"
      });
    }

    const resultado = await pool.query(
      `SELECT id, nome, email, senha_hash,
              tipo_perfil, status_homologacao
       FROM public.usuario
       WHERE LOWER(email) = $1`,
      [emailNormalizado]
    );

    const usuario = resultado.rows[0];

    if (!usuario) {
      return res.status(401).json({
        erro: "Email ou senha inválidos"
      });
    }

    const senhaCorreta = await bcrypt.compare(
      senha,
      usuario.senha_hash
    );

    if (!senhaCorreta) {
      return res.status(401).json({
        erro: "Email ou senha inválidos"
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET não configurado");
    }

    const token = jwt.sign(
      {
        id: usuario.id,
        tipo_perfil: usuario.tipo_perfil
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    return res.json({
      mensagem: "Login realizado com sucesso",
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        tipo_perfil: usuario.tipo_perfil,
        status_homologacao: usuario.status_homologacao
      }
    });

  } catch (erro) {
    console.error("Erro no login:", erro.message);

    return res.status(500).json({
      erro: "Erro interno ao realizar login"
    });
  }
}

module.exports = { login };