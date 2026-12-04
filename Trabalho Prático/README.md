# EcoLog: Ecossistema Mobile para Gestão de Resíduos e Donativos

`Sistemas de Informação`

`Trabalho Interdisciplinar: Aplicações para Sustentabilidade (TIS)`

`2.2026`

O **EcoLog** é um ecossistema mobile projetado para estruturar e aproximar os cidadãos de Nova Lima das redes locais de descarte consciente, doação e reciclagem. A solução busca solucionar o gargalo histórico da ausência de canais centralizados e georreferenciados no município, mapeando e integrando ecopontos, cooperativas de reciclagem, asilos, igrejas e brechós sociais parceiros, ao mesmo tempo em que fornece diretrizes práticas de triagem, embalagem e higienização de materiais.

Alinhado diretamente aos Objetivos de Desenvolvimento Sustentável (ODS) da Agenda 2030 da ONU (com destaque para ODS 3, 6, 9, 11, 12, 13 e 17), o aplicativo conta com catálogo interativo com filtros espaciais, agendamento de recolhimento de itens volumosos, cálculo automatizado de impacto ecológico (água preservada e CO₂ evitado) e recursos dedicados para que as instituições parceiras divulguem campanhas urgentes e organizem suas principais necessidades em tempo real. 

## Integrantes

- Enzo Costa Luiz Reis
- Giovanna Fabíola Vaz
- Kaio César dos Santos Vidigal
- Luiza Rodrigues Vertelo
- Mateus de Carvalho Freitas
- Paulo Henrique Xavier

## Orientador

- Cleia Marcia Gomes Amaral

## Instruções de utilização

### Pré-requisitos
Para executar o projeto localmente (tanto no **Windows** quanto no **macOS**), certifique-se de ter instalados em sua máquina:
- **Java JDK 17** (ou superior) e **Maven** (para o Back-end Spring Boot)
- **Node.js 18+** e **npm** (para o Front-end Expo / React Native)
- **PostgreSQL 14+** (banco de dados relacional)
- Aplicativo **Expo Go** no smartphone (opcional, para testes em dispositivo físico Android ou iOS)

### 1. Configuração do Banco de Dados (PostgreSQL)
1. Crie um banco de dados local no PostgreSQL (ex.: `ecolog_db`).
2. Configure as credenciais de acesso (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` e `SPRING_DATASOURCE_PASSWORD`) no arquivo `application.properties` (ou variáveis de ambiente) dentro de `código-fonte/backend/src/main/resources/`.

### 2. Executando o Back-end (API Spring Boot)
Abra o terminal na raiz do repositório, entre na pasta do back-end e inicie a aplicação conforme o seu sistema operacional:

- **Windows (PowerShell ou CMD):**
```powershell
cd código-fonte\backend
.\mvnw.cmd spring-boot:run
```

- **macOS / Linux (Terminal):**
```bash
cd código-fonte/backend
chmod +x mvnw
./mvnw spring-boot:run
```

> Por padrão, a API ficará disponível em `http://localhost:8080`.

### 3. Executando o Front-end (Aplicação Mobile & Web)
Em um novo terminal, acesse a pasta do front-end, instale as dependências e inicie o servidor Expo:

- **Windows (PowerShell ou CMD):**
```powershell
cd código-fonte\frontend
npm install
npx expo start
```

- **macOS / Linux (Terminal):**
```bash
cd código-fonte/frontend
npm install
npx expo start
```

Após iniciar o Expo:
- Pressione **`w`** no terminal para abrir a versão **Web** diretamente no navegador.
- Ou escaneie o **QR Code** exibido no terminal utilizando o aplicativo **Expo Go** (Android ou iOS).

### 4. Perfis de Acesso
O sistema possui dois fluxos principais de navegação:
- **Cidadão / Doador:** Cadastro e login para consultar ecopontos no mapa, acessar guias de preparo de resíduos, simular impacto ecológico, agendar descartes/doações e acompanhar métricas de CO₂ evitado, água preservada e pontos acumulados.
- **Gestor de Ponto / Instituição:** Painel administrativo (`/gestor`) para gerenciar pontos de coleta vinculados, aprovar, recusar ou sugerir novas datas para agendamentos e registrar a triagem e pesagem real dos resíduos recebidos.

# Documentação

<ol>
<li><a href="documentacao/1-Apresentação.md"> Apresentação </a></li>
<li><a href="documentacao/2-Requisitos.md"> Requisitos </a></li>
<li><a href="documentacao/3-Modelagem-Diagramas.md"> Modelagem e diagramas arquiteturais </a></li>
<li><a href="documentacao/4-Avaliação-Resultados.md"> Avaliação Crítica dos Resultados </a></li>
<li><a href="documentacao/5-Conclusão.md"> Conclusão </a></li>
<li><a href="documentacao/6-Referências.md"> Referências </a></li>
<li><a href="documentacao/7-Apêndices.md"> Apêndices </a></li>
</ol>

# Código

<li><a href="src/README.md"> Código Fonte</a></li>
