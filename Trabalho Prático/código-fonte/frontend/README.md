# Front-end EcoLog

## Executar no navegador

Requer Node.js e npm. Na pasta `código-fonte/frontend`:

```sh
npm ci
npm run web
```

O Expo inicia o app em `http://localhost:8081`. No Codespaces, abra a porta
8081 no painel **Ports** do VS Code.

## Conectar ao backend

O app espera a API em `http://localhost:3000/api` no navegador local e no
emulador Android. No navegador do Codespaces, deriva a URL da API da porta
3000 a partir do endereço do app.

Inicie o backend separadamente, com as variáveis de banco e JWT configuradas,
conforme [`../backend/README.md`](../backend/README.md). O app consegue abrir
sem o backend, mas login, cadastro, pontos e agendamentos dependem da API e do
banco disponíveis.
