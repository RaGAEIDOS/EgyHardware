FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
COPY src ./src
COPY tests ./tests

RUN npm install

CMD ["npx", "tsx", "src/index.ts"]
