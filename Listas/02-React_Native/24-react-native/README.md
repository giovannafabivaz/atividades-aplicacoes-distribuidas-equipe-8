# Atividade 13 - React Native (Navegação em Abas / CRUD)

Este pacote contém os três exercícios da atividade. Cada um é um **CRUD completo**
(Create, Read, Update, Delete) com navegação em **abas (tabs)** usando o Expo Router:

| Pasta | Aplicativo |
|-------|------------|
| `exercicio-1-doacao-de-livros/`         | 📚 Doação de livros |
| `exercicio-2-bazar-de-antiguidades/`    | 🏺 Bazar de antiguidades |
| `exercicio-3-reciclagem-de-embalagens/` | ♻️ Reciclagem de embalagens |

## Como o CRUD funciona (nos três apps)

| Aba | O que faz | Operação |
|-----|-----------|----------|
| **Lista** (`app/(tabs)/index.tsx`)    | Lista os registros, com busca. Cada card tem os botões **Editar** e **Excluir** (com confirmação) | **R**ead / **D**elete |
| **Cadastro** (`app/(tabs)/cadastro.tsx`) | Formulário para cadastrar um novo registro. Ao clicar em **Editar**, o formulário abre preenchido para alteração | **C**reate / **U**pdate |
| **Resumo** (`app/(tabs)/resumo.tsx`)  | Total de registros, contagem por categoria, restaurar exemplos e apagar tudo | — |

- O nome da pasta `(tabs)` é um **Grupo de Rotas**: não aparece na URL (`/cadastro`, `/resumo`, `/` é a lista).
- Os ícones das abas usam `Ionicons` (`@expo/vector-icons`).
- Os dados ficam em **memória** (Context API em `context/CrudContext.tsx`): ao recarregar o app, voltam aos dados de exemplo.
- Cada app define seus campos em `data/config.ts` (nome do app, cor, campos do formulário e dados de exemplo).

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

Entre na pasta do projeto e instale a biblioteca de ícones (https://icons.expo.fyi/):

```bash
cd meu-app
npx expo install @expo/vector-icons
```

> Dica: use um nome de projeto diferente para cada exercício (por exemplo `livros-app`, `bazar-app` e `reciclagem-app`).

## 3. Limpar o template

Apague os arquivos de exemplo que serão substituídos:

- `app/modal.tsx`
- `app/_layout.tsx`
- `app/(tabs)/two.tsx` (ou `app/(tabs)/explore.tsx`, conforme a versão do template)
- `app/(tabs)/index.tsx` e `app/(tabs)/_layout.tsx` (serão sobrescritos no próximo passo)

Em Linux/macOS (dentro de `meu-app`):

```bash
rm -rf app/modal.tsx app/_layout.tsx app/+not-found.tsx "app/(tabs)"
```

## 4. Copiar o código do exercício

Copie as pastas **`app`**, **`context`** e **`data`** do exercício escolhido para dentro de `meu-app`.
As pastas `context` e `data` ficam na **raiz** do projeto, ao lado de `app`:

```
meu-app/
├── app/
│   ├── _layout.tsx
│   └── (tabs)/
│       ├── _layout.tsx
│       ├── index.tsx
│       ├── cadastro.tsx
│       └── resumo.tsx
├── context/
│   └── CrudContext.tsx
└── data/
    └── config.ts
```

Exemplo (Linux/macOS), estando dentro de `meu-app` e com o zip extraído em `~/atividade13`:

```bash
cp -r ~/atividade13/exercicio-1-doacao-de-livros/app/. app/
cp -r ~/atividade13/exercicio-1-doacao-de-livros/context .
cp -r ~/atividade13/exercicio-1-doacao-de-livros/data .
```

> Para os outros exercícios, troque o nome da pasta (`exercicio-2-bazar-de-antiguidades` ou `exercicio-3-reciclagem-de-embalagens`).

No Windows, basta copiar as três pastas pelo Explorador de Arquivos e mesclar com a pasta do projeto.

## 5. Executar

```bash
npx expo start
```

Para limpar o cache e executar novamente (recomendado depois de apagar/copiar arquivos):

```bash
npx expo start -c
```

Se aparecer `Need to install the following packages ... Ok to proceed? (y)`, digite **y**.

- Pressione **`w`** no terminal para abrir o app no navegador.
- No celular: abra o **Expo Go** e leia o QR Code exibido no terminal (celular e computador na mesma rede Wi-Fi).
- Depois de alterar os arquivos, atualize a aba do navegador.

## 6. Roteiro de teste

1. Na aba **Lista**, veja os registros de exemplo e use a busca.
2. Na aba **Cadastro**, preencha o formulário (campos com `*` são obrigatórios) e clique em **Cadastrar** → o registro aparece na lista (**Create**).
3. Na lista, clique em **Editar** → o formulário abre preenchido; altere e clique em **Salvar alterações** (**Update**).
4. Na lista, clique em **Excluir** e confirme com **Sim** (**Delete**).
5. Na aba **Resumo**, confira os totais e use **Restaurar dados de exemplo** ou **Apagar todos os registros**.

## 7. Problemas comuns

| Problema | Solução |
|----------|---------|
| Ícones não aparecem | Rode `npx expo install @expo/vector-icons` e reinicie com `npx expo start -c` |
| `Unable to resolve "../../context/CrudContext"` | A pasta `context` deve ficar na **raiz** do projeto (ao lado de `app`), não dentro de `app` |
| `Unable to resolve "../../data/config"` | A pasta `data` deve ficar na **raiz** do projeto (ao lado de `app`) |
| Aparece o template antigo ou erro de rota | Confirme que `modal.tsx`, `two.tsx`/`explore.tsx` foram excluídos e rode `npx expo start -c` |
| Celular não conecta | Verifique se estão na mesma rede Wi-Fi ou use `npx expo start --tunnel` |
