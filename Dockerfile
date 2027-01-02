FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY src ./src
ENTRYPOINT ["node", "/app/bin/cli.js", "mcp"]
