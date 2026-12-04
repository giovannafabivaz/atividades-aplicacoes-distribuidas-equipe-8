# API de pontos, mapas, rotas e Street View

Este guia explica como o front-end consome os dados de localização do EcoLog.
O back-end consulta os pontos no PostgreSQL/PostGIS e gera links do Google Maps.
A rota de navegação é exibida e calculada pelo Google ao abrir o link; o EcoLog
não devolve distância, tempo de viagem ou o desenho do trajeto.

## Endpoints

| Método e caminho | Função | Autenticação |
|---|---|---|
| `GET /api/pontos` | Lista pontos ativos e homologados, com latitude e longitude. | Pública |
| `GET /api/pontos/:id/mapa` | Retorna um ponto público e seus links de localização. | Pública |
| `POST /api/pontos` | Mantém o cadastro existente de pontos, sujeitos à homologação. | Gestor homologado com JWT |

Na listagem, os filtros opcionais continuam disponíveis:

```text
GET /api/pontos?busca=centro&categoria=Papel
```

Use o `id` retornado na listagem para consultar o segundo endpoint. Não é
necessário cadastrar novamente os pontos nem executar a migração RF06.

## Exemplo de consulta

Com o servidor local iniciado:

```text
GET http://localhost:3000/api/pontos/7/mapa
```

Exemplo fictício de resposta `200`:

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

- `links.mapa`: abre o mapa na localização do ponto.
- `links.rota`: abre a opção de direções até o ponto. O Google determina ou pede a origem.
- `links.street_view`: solicita o panorama mais próximo das coordenadas.
- `NAO_VERIFICADA`: o back-end não consultou a existência de imagens. Pode não
  haver Street View naquele local, mesmo que o link seja válido.

Os links implementados usam Maps URLs e não exigem chave Google. A cobertura e
o comportamento de abertura são do Google. [Documentação oficial](https://developers.google.com/maps/documentation/urls/get-started).

## Como o aplicativo consome a API Java

A integração segue este fluxo, independentemente da tecnologia da tela:

1. Consultar `GET /api/pontos` para exibir os pontos e suas coordenadas.
2. Ao selecionar um ponto, consultar `GET /api/pontos/{id}/mapa`.
3. Conferir o status HTTP antes de utilizar os campos da resposta.
4. Abrir `links.mapa`, `links.rota` ou `links.street_view`, conforme a ação escolhida.
5. Tratar os erros de consulta e a possível ausência de panorama.

Exemplo de consulta com o cliente HTTP do Java 21, para execução manual com o
servidor local iniciado. O exemplo usa Jackson, já disponível no projeto:

```java
var request = java.net.http.HttpRequest.newBuilder(
    java.net.URI.create("http://localhost:3000/api/pontos/7/mapa"))
    .GET().build();
var response = java.net.http.HttpClient.newHttpClient().send(
    request, java.net.http.HttpResponse.BodyHandlers.ofString());
if (response.statusCode() != 200) {
    throw new IllegalStateException("Falha HTTP: " + response.statusCode());
}
var dados = new com.fasterxml.jackson.databind.ObjectMapper()
    .readTree(response.body());
String linkRota = dados.path("links").path("rota").asText();
```

Esse é um exemplo de consumo da API, não uma chamada adicionada ao servidor.

O front-end deve tratar falhas e mostrar uma mensagem ao usuário. Em celular
físico, a URL base deve apontar para o computador/servidor acessível pela rede;
`localhost` no celular aponta para o próprio aparelho.

**Abrir os links e incorporar um mapa são etapas diferentes.** Para mostrar
marcadores dentro da tela, o front-end ainda precisa de uma biblioteca de mapas
e deve usar as coordenadas de `/api/pontos`. Configurações de SDKs incorporados
dependem da solução escolhida e não são fornecidas por este endpoint.

## Erros do endpoint de mapa

| Status | Significado |
|---|---|
| `400` | ID inválido. |
| `404` | Ponto inexistente, inativo ou não homologado. |
| `422` | Coordenadas ausentes ou inválidas. |
| `500` | Falha interna ao consultar o ponto. |

Formato de erro: `{ "erro": "mensagem" }`.

## Organização e cuidados

Fluxo Java: `PontosController` → `OperacaoService` → `ConsultaService` →
`EcologRepository`. O cliente `integration/google/MapsUrlsClient` constrói
os links; DTO e Mapping preservam os dados públicos da resposta.

A conexão PostgreSQL é necessária, mas suas credenciais ficam no ambiente local
ou do servidor. **O `.env` está ignorado pelo Git e não faz parte da entrega.**
O cálculo de impacto da reciclagem do Enzo permanece separado e preservado;
a integração externa de emissões de transporte foi retirada.

Para iniciar e configurar o banco, veja [o passo a passo](INTEGRACOES-EXTERNAS.md).
Para testar o código, execute `.\mvnw.cmd test` na pasta backend.
Os testes de mapa simulam o banco; não comprovam cobertura de imagens do Google.
