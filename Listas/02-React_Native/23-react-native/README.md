# Atividade 12 - React Native (Expo Router com Grupos de Rotas)

Este pacote contém os dois exercícios da atividade:

| Pasta | Aplicativo |
|-------|------------|
| `exercicio-1-clinica-medica/` | Clínica médica: especialidades → profissionais → agenda (agendar consulta) |
| `exercicio-2-motos-usadas/`   | Venda de motos usadas: motos → vendedores → mensagens para o vendedor |

Os dois usam **Grupos de Rotas**:

- `app/(public)/` → telas **sem cabeçalho** (`login` e `cadastro`)
- `app/(private)/` → telas **com cabeçalho colorido** compartilhado (telas do app)
- Os nomes entre parênteses não aparecem na URL: `/login`, `/cadastro`, `/` (index), etc.
- A passagem de dados entre telas é feita com `<Link href={{ pathname, params }}>` e lida com `useLocalSearchParams()`.

Cada pasta de exercício contém **apenas o código-fonte** (`app/`, `context/` e `data/`).
O projeto Expo em si é criado por você no passo a passo abaixo.

---

## 1. Requisitos

- **Node.js** (https://nodejs.org/) — confira com `node -v`
- **npm** — confira com `npm -v`
- **VS Code** (ou outro editor)
- **App Expo Go** no celular (Android/iOS), caso queira testar no aparelho

No Linux / Codespaces:

```bash
sudo apt update
sudo apt install -y nodejs
node -v
npm -v
```

## 2. Criar o projeto Expo (faça isso para CADA exercício)

```bash
npm install expo
npx create-expo-app@latest meu-app --template tabs@sdk-57
```

- Se aparecer `Ok to proceed? (y)`, digite **y**.
- Se aparecer a pergunta sobre repositório Git existente, digite **Y** (se já estiver em um repositório Git) ou **n** (caso contrário).

Entre na pasta do projeto:

```bash
cd meu-app
```

## 3. Limpar o template

Dentro de `meu-app/app/`:

- **Exclua** a pasta `(tabs)`
- **Exclua** o arquivo `modal.tsx`
- **Exclua** também o arquivo `+not-found.tsx` e o `_layout.tsx` original, caso existam (eles serão substituídos).

Em Linux/macOS:

```bash
rm -rf "app/(tabs)" app/modal.tsx app/+not-found.tsx app/_layout.tsx
```

## 4. Copiar o código do exercício

Copie as pastas **`app`**, **`context`** e **`data`** do exercício escolhido para dentro de `meu-app`,
mesclando com o que já existe (a pasta `context` e a pasta `data` ficam na **raiz** do projeto,
ao lado de `app`):

```
meu-app/
├── app/
│   ├── _layout.tsx
│   ├── (public)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── cadastro.tsx
│   └── (private)/
│       ├── _layout.tsx
│       ├── index.tsx
│       └── ... (demais telas do exercício)
├── context/
│   └── AppContext.tsx
└── data/
    └── ... (dados do exercício)
```

Exemplo (Linux/macOS), estando dentro de `meu-app` e com o zip extraído em `~/atividade12`:

```bash
cp -r ~/atividade12/exercicio-1-clinica-medica/app/. app/
cp -r ~/atividade12/exercicio-1-clinica-medica/context .
cp -r ~/atividade12/exercicio-1-clinica-medica/data .
```

> Para o exercício 2, troque `exercicio-1-clinica-medica` por `exercicio-2-motos-usadas`.
> Use um projeto `meu-app` diferente para cada exercício (por exemplo `clinica-app` e `motos-app`).

## 5. Executar

```bash
npx expo start
```

Para limpar o cache e executar novamente (útil depois de apagar/copiar arquivos):

```bash
npx expo start --clear
```

Se aparecer `Need to install the following packages ... Ok to proceed? (y)`, digite **y**.

- Pressione **`w`** no terminal para abrir o app no navegador.
- No celular: abra o **Expo Go** e leia o QR Code exibido no terminal (celular e computador na mesma rede Wi-Fi).
- Depois de alterar os arquivos, atualize a aba do navegador.

## 6. Como usar o app

1. A primeira tela exibida é o **Login** (quem não está logado é redirecionado para `/login`).
2. Entre com o usuário de teste: **demo@demo.com** / **123456**
   — ou clique em **Criar uma conta**, preencha o cadastro (senha com 6+ caracteres) e você já entra logado.
3. **Exercício 1 (clínica):** escolha uma especialidade → escolha um profissional → selecione um horário
   e clique em **Agendar consulta**. O horário agendado fica marcado como ocupado.
4. **Exercício 2 (motos):** escolha uma moto → escolha um vendedor → digite uma mensagem e clique em **Enviar**.
5. Use **Sair** no cabeçalho para voltar ao login.

> Os dados (usuários, agendamentos e mensagens) ficam apenas **em memória**: ao recarregar o app, eles são reiniciados.

## 7. Problemas comuns

| Problema | Solução |
|----------|---------|
| Tela mostra o template antigo ou erro de rota | Confirme que `app/(tabs)` e `modal.tsx` foram excluídos e rode `npx expo start --clear` |
| `Unable to resolve "../../context/AppContext"` | A pasta `context` deve ficar na **raiz** do projeto (ao lado de `app`), não dentro de `app` |
| `Unable to resolve "../../data/..."` | A pasta `data` deve ficar na **raiz** do projeto (ao lado de `app`) |
| Aviso de rotas duplicadas / "conflict" | Não deixe dois arquivos com o mesmo nome em grupos diferentes (ex.: `index.tsx` em `(public)` e em `(private)`) |
| Celular não conecta | Verifique se estão na mesma rede Wi-Fi ou use `npx expo start --tunnel` |
