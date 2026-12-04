const express = require("express");
const cors = require("cors");

const pontosRoutes = require("./routes/pontosRoutes");
const usuariosRoutes = require("./routes/usuariosRoutes");
const authRoutes = require("./routes/authRoutes");
const agendamentosRoutes = require("./routes/agendamentosRoutes");
const adminRoutes = require("./routes/adminRoutes");
const conteudosRoutes = require("./routes/conteudosRoutes");
const impactoRoutes = require("./routes/impactoRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const gestorRoutes = require("./routes/gestorRoutes");
const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ mensagem: "API EcoLog funcionando!" });
});

app.use("/api/pontos", pontosRoutes);
app.use("/api/usuarios", usuariosRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/agendamentos", agendamentosRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/conteudos", conteudosRoutes);
app.use("/api/impacto", impactoRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/gestor", gestorRoutes);

if (require.main === module) {
  app.listen(3000, () => {
    console.log("Servidor EcoLog rodando na porta 3000");
  });
}

module.exports = app;