FROM node:22-alpine
WORKDIR /app

# install server dependencies
COPY server/package*.json ./
RUN npm install --omit=dev

# copy the server code only
COPY server/ .

ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "server.js"]