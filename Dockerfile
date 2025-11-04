FROM node:20-alpine

WORKDIR /usr/src/app

# Install build deps
COPY package.json package-lock.json* ./
RUN npm ci --production

# Copy app
COPY . ./

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "server/index.js"]
