FROM node:20-alpine
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src

ENV NODE_ENV=production
ENV PORT=5505
EXPOSE 5505

USER node
CMD ["node", "src/server.js"]
