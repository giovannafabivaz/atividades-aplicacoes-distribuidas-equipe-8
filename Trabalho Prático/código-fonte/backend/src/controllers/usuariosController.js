const pool = require("../config/database");
const bcrypt = require("bcryptjs");

async function cadastrarUsuario(req, res) {
  try {
    const { nome, email, senha, tipo_perfil } = req.body;

    if (
      typeof nome !== "string" ||
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !nome.trim() ||
      !email.trim() ||
      !senha
    ) {
      return res.status(400).json({
        erro: "Nome, email e senha são obrigatórios"
      });
    }

    const emailNormalizado = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
      return res.status(400).json({ erro: "Email inválido" });
    }

    if (senha.length < 8 || senha.length > 72) {
      return res.status(400).json({
        erro: "A senha deve ter entre 8 e 72 caracteres"
      });
    }

    const perfil = tipo_perfil || "CIDADAO";

    if (!["CIDADAO", "GESTOR"].includes(perfil)) {
      return res.status(400).json({
        erro: "Tipo de perfil não permitido"
      });
    }

    const existente = await pool.query(
      "SELECT id FROM public.usuario WHERE LOWER(email) = $1",
      [emailNormalizado]
    );

    if (existente.rows.length > 0) {
      return res.status(409).json({
        erro: "Email já cadastrado"
      });
    }

    const senhaHash = await bcrypt.hash(senha, 12);

    const resultado = await pool.query(
      `INSERT INTO public.usuario
       (nome, email, senha_hash, tipo_perfil)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nome, email, tipo_perfil,
                 status_homologacao, data_cadastro`,
      [nome.trim(), emailNormalizado, senhaHash, perfil]
    );

    return res.status(201).json({
      mensagem: "Usuário cadastrado com sucesso",
      usuario: resultado.rows[0]
    });

  } catch (erro) {
    console.error("Erro ao cadastrar usuário:", erro.message);
    return res.status(500).json({
      erro: "Erro interno ao cadastrar usuário"
    });
  }
}

module.exports = { cadastrarUsuario };