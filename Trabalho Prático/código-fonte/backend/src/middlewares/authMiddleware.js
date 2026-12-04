const jwt = require("jsonwebtoken");
const pool = require("../config/database");

async function autenticar(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        erro: "Token não informado"
      });
    }

    const token = authorization.slice(7);
    const dados = jwt.verify(token, process.env.JWT_SECRET);

    const resultado = await pool.query(
      `SELECT id, nome, email, tipo_perfil, status_homologacao
       FROM public.usuario
       WHERE id = $1`,
      [dados.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(401).json({
        erro: "Usuário não encontrado"
      });
    }

    req.usuario = resultado.rows[0];
    next();

  } catch (erro) {
    return res.status(401).json({
      erro: "Token inválido ou expirado"
    });
  }
}

function permitirPerfis(...perfis) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        erro: "Autenticação necessária"
      });
    }

    if (!perfis.includes(req.usuario.tipo_perfil)) {
      return res.status(403).json({
        erro: "Acesso não permitido para este perfil"
      });
    }

    if (
      req.usuario.tipo_perfil !== "CIDADAO" &&
      req.usuario.status_homologacao !== "HOMOLOGADO"
    ) {
      return res.status(403).json({
        erro: "Usuário ainda não homologado"
      });
    }

    next();
  };
}

module.exports = { autenticar, permitirPerfis };