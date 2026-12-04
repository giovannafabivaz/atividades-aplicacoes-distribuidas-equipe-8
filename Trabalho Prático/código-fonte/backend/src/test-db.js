const pool = require("./config/database");

async function testarConexao() {
  try {
    const resultado = await pool.query(
      "SELECT NOW() AS horario"
    );

    console.log("Banco conectado com sucesso!");
    console.log(resultado.rows[0]);
  } catch (erro) {
    console.error("Erro na conexão:", erro.message);
  } finally {
    await pool.end();
  }
}

testarConexao();