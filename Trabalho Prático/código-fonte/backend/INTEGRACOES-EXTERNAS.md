# Mapas e Street View do EcoLog

## O que está implementado

- `GET /api/pontos`: lista coordenadas dos pontos públicos, ativos e homologados.
- `GET /api/pontos/:id/mapa`: retorna dados do ponto e links de mapa, rota e Street View.
- Abertura no Google Maps, em aplicativo ou navegador, sem chave de API.
- O mapa incorporado na tela do aplicativo ainda precisa de implementação no front-end.

A integração externa de emissões de transporte foi removida por decisão da equipe.
O cálculo de impacto da reciclagem, seus testes e o banco foram preservados.
Não há necessidade de conta Maplink para os recursos atuais.

## 1. Configurar a conexão com o banco

O back-end precisa do PostgreSQL/Supabase para encontrar os pontos e suas coordenadas.
Use as configurações do banco já utilizado pela equipe; não é necessário criar tabelas.
As variáveis esperadas pelo servidor Java, em `application.properties`, são:

| Variável | Conteúdo |
|---|---|
| `DB_HOST` | Host de conexão do PostgreSQL fornecido pela equipe/Supabase. |
| `DB_PORT` | Porta da conexão escolhida. |
| `DB_NAME` | Nome do banco. |
| `DB_USER` | Usuário PostgreSQL dessa conexão. |
| `DB_PASSWORD` | Senha PostgreSQL desse usuário. |

Peça ao responsável pelo Supabase a configuração correta de conexão. As chaves
`anon`/`service_role` não substituem essas variáveis: o Java usa PostgreSQL por JDBC.
Configure os valores apenas no ambiente local/servidor. Se optar por `.env`, crie-o
na pasta `código-fonte/backend`, pois os comandos abaixo iniciam o Java nessa pasta.
Não publique esse arquivo nem compartilhe suas credenciais no chat.
O `JWT_SECRET` continua necessário para login e rotas protegidas; as duas consultas
públicas de pontos/mapa não exigem login.

Nenhum arquivo `.env` foi criado, lido ou alterado nesta etapa.

## 2. Iniciar o back-end no Windows

No terminal PowerShell, a partir da raiz do repositório:

```powershell
cd '.\código-fonte\backend'
.\mvnw.cmd spring-boot:run
```

Instale um JDK 21 ou superior. O Maven Wrapper baixa as dependências na primeira
execução. Deixe o terminal aberto. A porta padrão é 3000; encerre outro processo
que estiver ocupando essa porta. Veja [o guia Java](README.md).

Abra `http://localhost:3000/`. A resposta esperada é:

```json
{ "mensagem": "API EcoLog funcionando!" }
```

Essa rota confirma o servidor HTTP; sozinha não comprova conexão com o banco.

## 3. Consultar um ponto real

Abra `http://localhost:3000/api/pontos`. Copie o `id` de um registro retornado e
substitua `ID` em `http://localhost:3000/api/pontos/ID/mapa`.
O ponto precisa estar ativo, homologado e ter coordenadas válidas.

A resposta tem este formato (os valores abaixo são apenas exemplos):

```json
{
  "ponto": {
    "id": 7,
    "nome": "Ponto exemplo",
    "endereco": "Rua exemplo",
    "latitude": -19.9,
    "longitude": -43.9
  },
  "links": {
    "mapa": "https://www.google.com/maps/search/?api=1&query=-19.9%2C-43.9",
    "rota": "https://www.google.com/maps/dir/?api=1&destination=-19.9%2C-43.9",
    "street_view": "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-19.9%2C-43.9"
  },
  "street_view": { "disponibilidade": "NAO_VERIFICADA" }
}
```

Copie um dos links e abra no navegador. O endpoint gera URLs; não baixa imagens
nem confirma cobertura de Street View. Um local pode não ter panorama disponível.
O link de rota deixa o Google solicitar a origem; o back-end não recebe a localização
atual do usuário nem calcula a distância percorrida.

## 4. Ligar ao aplicativo

O aplicativo consulta `GET /api/pontos/{id}/mapa` com o ID selecionado, verifica
o status HTTP e utiliza o JSON para abrir o link desejado. Os botões usam
`links.mapa`, `links.rota` e `links.street_view`. Erros de consulta devem gerar
uma mensagem para o usuário. Um exemplo de consumo com Java está em
[API-ROTAS-MAPAS.md](API-ROTAS-MAPAS.md).

No celular físico, `localhost` aponta para o próprio celular. Use como URL base
o endereço do computador na rede local, com a porta 3000; os dispositivos precisam
conseguir se comunicar. Permita o acesso na rede privada se o firewall bloquear.
As regras de HTTP/HTTPS e configuração da versão do aplicativo também precisam
ser verificadas pela equipe do front-end.

## Como interpretar problemas

| Resultado | O que verificar |
|---|---|
| Navegador não conecta | Servidor iniciado, porta 3000 disponível e endereço correto. |
| `/` funciona e `/api/pontos` retorna 500 | Configuração de conexão, acesso de rede e disponibilidade do banco. |
| `/api/pontos` retorna `[]` | Não há pontos que satisfaçam os filtros públicos; confirmar dados com a equipe. |
| Mapa retorna 400 | ID inválido; usar o número retornado na listagem. |
| Mapa retorna 404 | Ponto inexistente, inativo ou não homologado. |
| Mapa retorna 422 | Coordenadas ausentes ou inválidas no cadastro. |
| Google abre sem panorama | Pode não haver cobertura de Street View naquele local. |

Não altere dados compartilhados só para contornar uma falha de teste sem combinar
com a equipe. Testes reais do banco e do aplicativo continuam necessários.

## Organização e verificação

No Java, o fluxo passa por `PontosController` → `OperacaoService` → `ConsultaService`
→ `EcologRepository`. O cliente `integration/google/MapsUrlsClient` constrói as URLs.
DTO e Mapping preservam o JSON e os tipos retornados pelo PostgreSQL.

Execute `.\mvnw.cmd test` na pasta backend. Os testes de mapa simulam
as respostas do banco, verificam filtros públicos, coordenadas, links e erros.
Eles não acessam o Supabase nem garantem imagens para cada endereço.

Os links implementados não exigem conta Google Cloud, cartão ou chave.
Um mapa/panorama incorporado por SDK é outra implementação, com configuração e
condições próprias. Fonte: [documentação oficial Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started).
