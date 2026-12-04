# Etapa 1: Compilar a aplicação usando Maven e OpenJDK 17
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app

# Copia os arquivos de configuração do Maven e o código-fonte
COPY pom.xml .
COPY src ./src

# Compila o projeto gerando o arquivo .jar (ignora testes para o build ser rápido)
RUN mvn clean package -DskipTests

# Etapa 2: Imagem leve apenas para execução
FROM eclipse-temurin:17-jre
WORKDIR /app

# Copia o .jar gerado na etapa anterior
COPY --from=build /app/target/*.jar app.jar

# Expõe a porta padrão
EXPOSE 8080

# Inicia o servidor
ENTRYPOINT ["java", "-jar", "app.jar"]